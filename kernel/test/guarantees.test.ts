import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as k from "../src/index.ts";
import type { Ability, Count, LogEntry, Mandate, NodeRecord, Rule } from "../src/records.ts";
import {
  ability, CARER, ctx, DAUGHTER, DIRECTORY, mandate, need, NEIGHBOR, paidFlow, ring, sig, usd,
} from "./fixtures.ts";

const guarantees = (vs: k.Violation[]) => vs.map((x) => x.guarantee);

describe("the whole record", () => {
  test("a fair paid flow passes every check", () => {
    assert.deepEqual(k.checkRecord(paidFlow(), ctx()), []);
  });
  test("the need, the ability and the mandate pass", () => {
    assert.deepEqual(k.checkRecord(need, ctx()), []);
    assert.deepEqual(k.checkRecord(ability, ctx()), []);
    assert.deepEqual(k.checkRecord(mandate, ctx()), []);
  });
  test("every violation names its article", () => {
    const [x] = k.checkRecord({ ...need, signatures: [] }, ctx());
    assert.equal(x.guarantee, 1);
    assert.equal(x.article, 10);
  });
});

describe("1. Signed or it didn't happen", () => {
  test("an unsigned record is refused", () => {
    assert.deepEqual(guarantees(k.signed({ ...need, signatures: [] }, ctx())), [1]);
  });
  test("a signature that doesn't verify is refused", () => {
    const forged = { ...need, signatures: [{ by: DAUGHTER, via: "m-7", sig: "forged" }] };
    assert.ok(k.signed(forged, ctx()).length > 0);
  });
  test("acting through an expired mandate is void", () => {
    const later = ctx({ now: new Date("2028-01-01T00:00:00Z") });
    assert.match(k.signed(need, later)[0].message, /void/);
  });
  test("acting outside the mandate is void", () => {
    const narrow: Mandate = { ...mandate, may: ["sign_flow"] };
    const c = ctx({ mandates: new Map([[narrow.id, narrow]]) });
    assert.match(k.signed(need, c)[0].message, /does not grant post_need/);
  });
  test("a revoked mandate is void at once", () => {
    const revoked: Mandate = { ...mandate, revokedAt: "2027-01-01T00:00:00Z" };
    assert.ok(k.signed(need, ctx({ mandates: new Map([[revoked.id, revoked]]) })).length > 0);
  });
});

describe("2. Private by default", () => {
  test("a private record must be sealed", () => {
    assert.deepEqual(guarantees(k.privateByDefault({ ...need, sealed: false })), [2]);
  });
  test("a public record need not be", () => {
    assert.deepEqual(k.privateByDefault({ ...ability, scope: { public: true }, sealed: false }), []);
  });
});

describe("3. Off means off", () => {
  const off: Ability = { ...ability, id: "ability/off", duty: "off" };
  const onCall: Ability = { ...ability, id: "ability/call", duty: "on_call" };
  test("an off-duty ability must never be returned", () => {
    assert.deepEqual(guarantees(k.offMeansOff(need, [ability, off])), [3]);
  });
  test("on call answers only emergencies", () => {
    assert.deepEqual(guarantees(k.offMeansOff(need, [onCall])), [3]);
    assert.deepEqual(k.offMeansOff({ ...need, urgency: "emergency" }, [onCall]), []);
  });
});

describe("4. Two signatures make a flow", () => {
  test("a done flow needs the worker's signature", () => {
    const f = paidFlow({ signatures: [sig(DAUGHTER, "m-7")] });
    assert.ok(guarantees(k.twoSignatures(f, ctx())).includes(4));
  });
  test("the person's side can sign through their mandate", () => {
    assert.deepEqual(k.twoSignatures(paidFlow(), ctx()), []);
  });
  test("an open flow needs no signatures yet", () => {
    assert.deepEqual(k.twoSignatures(paidFlow({ status: "open", signatures: [] }), ctx()), []);
  });
});

describe("5. Your id outlives your host", () => {
  const node: NodeRecord = {
    type: "node", id: "node/n", author: NEIGHBOR, createdAt: "2026-01-01T00:00:00Z", signatures: [sig(NEIGHBOR)],
    scope: { public: true }, did: NEIGHBOR, kind: "person", keys: ["k1"], host: "host-a.example",
    guardians: [], links: ["link/1", "link/2"],
  };
  test("moving keeps the id and the links", () => {
    assert.deepEqual(k.idOutlivesHost(node, { ...node, host: "host-b.example", keys: ["k2"] }), []);
  });
  test("a move that loses a link is refused", () => {
    assert.deepEqual(guarantees(k.idOutlivesHost(node, { ...node, host: "host-b.example", links: ["link/1"] })), [5]);
  });
});

describe("6. Export is complete", () => {
  test("a co-signed flow is part of your export", () => {
    const store = [need, ability, paidFlow()];
    assert.deepEqual(guarantees(k.exportComplete(CARER, store, [ability])), [6]);
    assert.deepEqual(k.exportComplete(CARER, store, k.exportFor(CARER, store)), []);
  });
});

describe("7. Withdrawal spreads", () => {
  test("dropped within the limit passes, late fails", () => {
    assert.deepEqual(k.withdrawalSpreads("2027-01-14T16:59:00Z", "2027-01-14T16:59:30Z", ctx()), []);
    assert.deepEqual(guarantees(k.withdrawalSpreads("2027-01-14T16:58:00Z", "2027-01-14T16:59:30Z", ctx())), [7]);
  });
  test("still listed past the limit fails", () => {
    assert.deepEqual(guarantees(k.withdrawalSpreads("2027-01-14T16:58:00Z", undefined, ctx())), [7]);
  });
});

describe("8. Counts never name", () => {
  const count: Count = {
    type: "count", id: "count/1", author: "did:plc:steward", createdAt: "2027-01-15T00:00:00Z",
    signatures: [sig("did:plc:steward")], ring: ring.ring, metric: "care hours short", period: "2027-W02",
    value: 3, covers: 3, source: "flows",
  };
  test("a count over too few nodes must be blurred or folded", () => {
    assert.deepEqual(guarantees(k.countsNeverName(count, ctx())), [8]);
    assert.deepEqual(k.countsNeverName({ ...count, blur: { kind: "folded" } }, ctx()), []);
  });
});

function rule(id: string, over: Partial<Rule> = {}): Rule {
  return {
    type: "rule", id, author: "did:plc:steward", createdAt: "2027-01-01T00:00:00Z", signatures: [sig("did:plc:steward")],
    ring: ring.ring, text: "Care pays at least the region's rate.", vote: { for: 120, against: 30, abstain: 5, closedAt: "2027-01-01T00:00:00Z" },
    sim: "sim/1", rollout: ["canary:north"], version: 1, ...over,
  };
}

describe("9. Rules are floors", () => {
  const region = rule("rule/region-care", { check: { metric: "care.company.cents_per_hour", op: ">=", value: 2200 } });
  test("a town may pay more than its region, never less", () => {
    assert.deepEqual(k.rulesAreFloors(rule("rule/town-care", { check: { metric: "care.company.cents_per_hour", op: ">=", value: 2400 } }), region), []);
    assert.deepEqual(guarantees(k.rulesAreFloors(rule("rule/town-care", { check: { metric: "care.company.cents_per_hour", op: ">=", value: 2000 } }), region)), [9]);
  });
});

describe("10. History is append-only", () => {
  function append(log: LogEntry[], record: LogEntry["record"]): LogEntry {
    const c = ctx();
    const prev = log.length ? log[log.length - 1].hash : "";
    return { seq: log.length, prev, hash: k.entryHash(prev, record, c), record };
  }
  function build(): LogEntry[] {
    const log: LogEntry[] = [];
    log.push(append(log, rule("rule/care-rate-1")));
    log.push(append(log, rule("rule/care-rate-2", { version: 2, supersedes: "rule/care-rate-1" })));
    return log;
  }
  test("a proper log verifies", () => {
    assert.deepEqual(k.verifyLog(build(), ctx()), []);
  });
  test("editing an old entry shows", () => {
    const log = build();
    log[0] = { ...log[0], record: rule("rule/care-rate-1", { text: "Quietly changed." }) };
    assert.ok(guarantees(k.verifyLog(log, ctx())).includes(10));
  });
  test("a rule changes by superseding, never by re-appending", () => {
    const log = build();
    assert.ok(k.appendOnly(log, append(log, rule("rule/care-rate-2", { version: 2 })), ctx()).length > 0);
  });
  test("superseding takes the next version", () => {
    const log = build();
    const bad = append(log, rule("rule/care-rate-9", { version: 9, supersedes: "rule/care-rate-2" }));
    assert.match(k.appendOnly(log, bad, ctx())[0].message, /makes it 3/);
  });
});

describe("11. No power is permanent", () => {
  test("a mandate that can't be revoked is refused", () => {
    assert.deepEqual(guarantees(k.noPermanentPower({ ...mandate, revocable: false }, ctx())), [11]);
  });
  test("a lease past the ring's longest term is refused", () => {
    assert.deepEqual(guarantees(k.noPermanentPower({ ...mandate, expires: "2036-12-14T00:00:00Z" }, ctx())), [11]);
  });
  test("one holder may not make, carry out and judge a rule", () => {
    const king: Mandate = { ...mandate, may: ["make_rule", "run_rule", "judge_rule"] };
    assert.match(k.noPermanentPower(king, ctx())[0].message, /make, carry out and judge/);
  });
  test("no brakes, no purpose: refused", () => {
    assert.equal(k.noPermanentPower({ ...mandate, brakes: [], purpose: " " }, ctx()).length, 2);
  });
});

describe("12. No score", () => {
  test("no record carries a score", () => {
    const scored = { ...ability, score: 4.8 } as unknown as Ability;
    assert.deepEqual(guarantees(k.noScore(scored)), [12]);
  });
  test("a directory may not rank by popularity or a whole history", () => {
    const r = rule("rule/rank", { ranking: { inputs: ["distance", "waited_longest", "popularity"] } });
    assert.deepEqual(guarantees(k.noScore(r)), [12]);
  });
});

describe("13. Every price shows its parts", () => {
  test("the parts must add up to what was paid", () => {
    assert.ok(guarantees(k.pricesShowParts(paidFlow({ paid: usd(5000) }), ctx())).includes(13));
  });
  test("a tip never counts toward pay", () => {
    const f = paidFlow({
      paid: usd(4850),
      split: [
        { kind: "worker", to: CARER, amount: usd(4300) },
        { kind: "tip", to: CARER, amount: usd(500) },
        { kind: "fee", amount: usd(50) },
      ],
    });
    assert.match(k.pricesShowParts(f, ctx())[0].message, /a tip never counts toward pay/);
  });
  test("a tip belongs to whoever earned it", () => {
    const f = paidFlow({
      paid: usd(5350),
      split: [
        { kind: "worker", to: CARER, amount: usd(4800) },
        { kind: "tip", to: DIRECTORY, amount: usd(500) },
        { kind: "fee", amount: usd(50) },
      ],
    });
    assert.ok(guarantees(k.pricesShowParts(f, ctx())).includes(13));
  });
  test("the same pay for the same work: the ring rate, exactly", () => {
    const underpaid = paidFlow({
      paid: usd(4050),
      split: [{ kind: "worker", to: CARER, amount: usd(4000) }, { kind: "fee", amount: usd(50) }],
    });
    assert.ok(guarantees(k.pricesShowParts(underpaid, ctx())).includes(13));
  });
});

describe("14. Balance, not profit", () => {
  test("the fee never moves with demand", () => {
    const surge = paidFlow({
      paid: usd(4950),
      split: [{ kind: "worker", to: CARER, amount: usd(4800) }, { kind: "fee", amount: usd(150) }],
    });
    assert.deepEqual(guarantees(k.balanceNotProfit(surge, ctx())), [14]);
  });
  test("a shortage raise goes entirely to the worker", () => {
    const short = paidFlow({
      paid: usd(5450),
      split: [
        { kind: "worker", to: CARER, amount: usd(4800) },
        { kind: "shortage_raise", to: CARER, amount: usd(600) },
        { kind: "fee", amount: usd(50) },
      ],
    });
    assert.deepEqual(k.checkRecord(short, ctx()), []);
    const skimmed = paidFlow({
      paid: usd(5450),
      split: [
        { kind: "worker", to: CARER, amount: usd(4800) },
        { kind: "shortage_raise", to: DIRECTORY, amount: usd(600) },
        { kind: "fee", amount: usd(50) },
      ],
    });
    assert.deepEqual(guarantees(k.balanceNotProfit(skimmed, ctx())), [14]);
  });
  test("a shortage raise needs a ring rule behind it", () => {
    const rideRaise = paidFlow({
      workKind: "ride", units: 10, rateSource: { kind: "ring_rate", rule: "rule/ride-rate-3" }, paid: usd(950),
      split: [
        { kind: "worker", to: CARER, amount: usd(600) },
        { kind: "shortage_raise", to: CARER, amount: usd(300) },
        { kind: "fee", amount: usd(50) },
      ],
    });
    assert.deepEqual(guarantees(k.balanceNotProfit(rideRaise, ctx())), [14]);
  });
  test("nobody pays more because they need it more", () => {
    const surcharge: Ability = {
      ...ability,
      id: "ability/surge",
      terms: {
        price: { kind: "posted", perUnit: usd(2400) },
        conditions: [{ when: { field: "urgency", op: "==", value: "emergency" }, price: { kind: "posted", perUnit: usd(4800) } }],
      },
    };
    assert.deepEqual(guarantees(k.noUrgencyPricing(surcharge, undefined, ctx())), [14]);
    const freeInEmergencies: Ability = {
      ...surcharge,
      terms: { price: surcharge.terms.price, conditions: [{ when: { field: "urgency", op: "==", value: "emergency" }, price: { kind: "free" } }] },
    };
    assert.deepEqual(k.noUrgencyPricing(freeInEmergencies, undefined, ctx()), []);
  });
  test("an emergency at the normal price passes", () => {
    assert.deepEqual(k.checkRecord(paidFlow({ urgency: "emergency" }), ctx()), []);
  });
  test("no published hourly rate sits below the living-wage floor", () => {
    const cheap = { ...ring, rates: { ...ring.rates, "care.company": { ...ring.rates["care.company"], perUnit: usd(1500) } } };
    assert.deepEqual(guarantees(k.ringRatesAboveFloor(cheap)), [14]);
  });
  test("a free favor carries no fee", () => {
    const favor = paidFlow({ paid: usd(0), split: [], rateSource: { kind: "free" } });
    assert.deepEqual(k.checkRecord(favor, ctx()), []);
  });
});

describe("15. Bedrock holds", () => {
  const votes = (yes: number, no: number, members?: number) => ({ for: yes, against: no, abstain: 0, members, closedAt: "2027-02-01T00:00:00Z" });
  const article = rule("rule/article-19", { lock: "bedrock" });
  const settled = rule("rule/care-rate-2", { lock: "settled" });
  const open = rule("rule/draft-1", { lock: "open" });

  test("an open piece changes by a majority of votes cast", () => {
    assert.deepEqual(k.bedrockHolds(rule("rule/draft-2", { vote: votes(51, 49) }), open, ctx()), []);
    assert.deepEqual(guarantees(k.bedrockHolds(rule("rule/draft-2", { vote: votes(49, 51) }), open, ctx())), [15]);
  });
  test("a settled piece needs a majority of all members, not just of those who voted", () => {
    assert.deepEqual(guarantees(k.bedrockHolds(rule("rule/care-rate-3", { vote: votes(300, 100, 1000) }), settled, ctx())), [15]);
    assert.deepEqual(k.bedrockHolds(rule("rule/care-rate-3", { vote: votes(501, 100, 1000) }), settled, ctx()), []);
  });
  test("bedrock takes two thirds of all members to unlock", () => {
    assert.match(k.bedrockHolds(rule("rule/article-19b", { vote: votes(600, 50, 1000) }), article, ctx())[0].message, /66\.7% of all members/);
    assert.deepEqual(k.bedrockHolds(rule("rule/article-19b", { vote: votes(667, 50, 1000) }), article, ctx()), []);
  });
  test("a vote on a locked piece must count all members", () => {
    assert.match(k.bedrockHolds(rule("rule/article-19b", { vote: votes(900, 0) }), article, ctx())[0].message, /must count all members/);
  });

  // A small plan: the fee rule feeds the rate rule, which feeds two outcomes.
  const fee = rule("plan/fee");
  const rate = rule("plan/rate", { dependsOn: ["plan/fee"] });
  const careHours = rule("plan/care-hours", { dependsOn: ["plan/rate"] });
  const budget = rule("plan/budget", { dependsOn: ["plan/rate", "plan/fee"] });
  const unrelated = rule("plan/parks");
  const plan = [fee, rate, careHours, budget, unrelated];

  test("a change reaches everything downstream, nearest first", () => {
    assert.deepEqual(k.downstreamOf("plan/fee", plan), ["plan/rate", "plan/budget", "plan/care-hours"]);
    assert.deepEqual(k.downstreamOf("plan/parks", plan), []);
  });
  test("enacting a change without marking a downstream piece is refused", () => {
    assert.deepEqual(guarantees(k.downstreamMarked("plan/fee", plan, ["plan/rate", "plan/budget"])), [15]);
    assert.deepEqual(k.downstreamMarked("plan/fee", plan, ["plan/rate", "plan/budget", "plan/care-hours"]), []);
  });
});
