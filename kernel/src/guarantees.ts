// The fifteen guarantees (docs/guarantees.md), each a pure check that returns
// the violations it finds. An empty list means the record passes.
//
// Signature verification and hashing are injected through the Context, so the
// kernel has no dependencies and runs anywhere: a phone, a browser, a host, a
// directory, a ledger. Real deployments plug in DID key resolution and a
// standard hash; the tests plug in simple stand-ins.

import { articleFor } from "./articles.ts";
import type {
  Ability, AnyRecord, Attestation, Count, Did, Flow, HeldRecord, LogEntry, Mandate, Money,
  Lock, Need, NodeRecord, Power, PriceSource, RingParams, Rule, Signature,
} from "./records.ts";

export interface Violation {
  guarantee: number;
  article: number;
  message: string;
}

export interface Context {
  now: Date;
  ring: RingParams;
  /** Mandates this copy of the kernel knows about, by id. */
  mandates: ReadonlyMap<string, Mandate>;
  /** Abilities this copy knows about, by id (for posted prices). */
  abilities?: ReadonlyMap<string, Ability>;
  verify(sig: Signature, record: AnyRecord): boolean;
  hash(text: string): string;
}

function v(guarantee: number, message: string): Violation {
  return { guarantee, article: articleFor(guarantee), message };
}

const ms = (iso: string): number => Date.parse(iso);
const DAY = 24 * 60 * 60 * 1000;

function sameCurrency(a: Money, b: Money): boolean {
  return a.currency === b.currency;
}

/** The power a record's author needs when acting through a mandate. */
const POWER_FOR: Record<string, Power> = {
  need: "post_need",
  ability: "post_ability",
  flow: "sign_flow",
  link: "link",
  attestation: "attest",
  count: "append_count",
  rule: "make_rule",
};

/** Is this mandate in force for this grantee and power, right now? */
export function mandateInForce(m: Mandate | undefined, grantee: Did, power: Power, now: Date): boolean {
  if (!m) return false;
  if (m.grantee !== grantee) return false;
  if (m.revokedAt && ms(m.revokedAt) <= now.getTime()) return false;
  if (ms(m.expires) <= now.getTime()) return false;
  return m.may.includes(power);
}

/** Did `party` sign this record, directly or through a mandate they granted? */
function signedBy(record: AnyRecord, party: Did, ctx: Context): boolean {
  const power = POWER_FOR[record.type];
  return record.signatures.some((s) => {
    if (!ctx.verify(s, record)) return false;
    if (s.by === party && !s.via) return true;
    if (!s.via || !power) return false;
    const m = ctx.mandates.get(s.via);
    return m !== undefined && m.grantor === party && mandateInForce(m, s.by, power, ctx.now);
  });
}

// ── 1. Signed or it didn't happen ───────────────────────────────────────────

export function signed(record: AnyRecord, ctx: Context): Violation[] {
  const out: Violation[] = [];
  if (record.signatures.length === 0) return [v(1, `${record.type} ${record.id} has no signature`)];
  for (const s of record.signatures) {
    if (!ctx.verify(s, record)) out.push(v(1, `signature by ${s.by} does not verify`));
    if (s.via) {
      const power = POWER_FOR[record.type];
      const m = ctx.mandates.get(s.via);
      if (!power || !mandateInForce(m, s.by, power, ctx.now)) {
        out.push(v(1, `${s.by} signed through mandate ${s.via}, which does not grant ${power ?? record.type} now; the action is void`));
      }
    }
  }
  const authorSigned = record.signatures.some((s) => s.by === record.author);
  if (!authorSigned) out.push(v(1, `the author ${record.author} did not sign`));
  return out;
}

// ── 2. Private by default ───────────────────────────────────────────────────

export function privateByDefault(record: HeldRecord): Violation[] {
  if (!record.scope) return [v(2, `${record.type} ${record.id} has no scope`)];
  if (!record.scope.public && !record.sealed) {
    return [v(2, `${record.type} ${record.id} is not public, so it must be end-to-end encrypted`)];
  }
  return [];
}

// ── 3. Off means off ────────────────────────────────────────────────────────

/** Check a directory's answer to a need. */
export function offMeansOff(need: Need, answers: readonly Ability[]): Violation[] {
  const out: Violation[] = [];
  for (const a of answers) {
    if (a.duty === "off") out.push(v(3, `ability ${a.id} is off duty and was returned`));
    if (a.duty === "on_call" && need.urgency !== "emergency") {
      out.push(v(3, `ability ${a.id} is on call and answered a ${need.urgency} need`));
    }
  }
  return out;
}

// ── 4. Two signatures make a flow ───────────────────────────────────────────

export function twoSignatures(flow: Flow, ctx: Context): Violation[] {
  if (flow.status !== "done" && flow.status !== "agreed") return [];
  const out: Violation[] = [];
  if (!signedBy(flow, flow.from, ctx)) out.push(v(4, `flow ${flow.id} is ${flow.status} without a signature from ${flow.from}`));
  if (!signedBy(flow, flow.to, ctx)) out.push(v(4, `flow ${flow.id} is ${flow.status} without a signature from ${flow.to}`));
  return out;
}

// ── 5. Your id outlives your host ───────────────────────────────────────────

export function idOutlivesHost(before: NodeRecord, after: NodeRecord): Violation[] {
  const out: Violation[] = [];
  if (after.did !== before.did) out.push(v(5, `moving hosts changed the id from ${before.did} to ${after.did}`));
  const lost = before.links.filter((l) => !after.links.includes(l));
  if (lost.length) out.push(v(5, `moving hosts lost ${lost.length} link(s): ${lost.join(", ")}`));
  return out;
}

// ── 6. Export is complete ───────────────────────────────────────────────────

function involves(r: AnyRecord, did: Did): boolean {
  return r.author === did || r.signatures.some((s) => s.by === did);
}

/** The reference export: every record the node wrote or co-signed. */
export function exportFor(did: Did, store: readonly AnyRecord[]): AnyRecord[] {
  return store.filter((r) => involves(r, did));
}

export function exportComplete(did: Did, store: readonly AnyRecord[], exported: readonly AnyRecord[]): Violation[] {
  const have = new Set(exported.map((r) => r.id));
  const missing = exportFor(did, store).filter((r) => !have.has(r.id));
  return missing.map((r) => v(6, `export for ${did} is missing ${r.type} ${r.id}`));
}

// ── 7. Withdrawal spreads ───────────────────────────────────────────────────

/** Check that a directory dropped a withdrawn need, off-duty ability or cut link in time. */
export function withdrawalSpreads(withdrawnAt: string, droppedAt: string | undefined, ctx: Context): Violation[] {
  const limit = ctx.ring.withdrawalSeconds * 1000;
  const end = droppedAt ? ms(droppedAt) : ctx.now.getTime();
  const late = end - ms(withdrawnAt) - limit;
  if (late > 0) {
    const what = droppedAt ? "dropped" : "still listed";
    return [v(7, `${what} ${Math.round((end - ms(withdrawnAt)) / 1000)} s after withdrawal; the limit is ${ctx.ring.withdrawalSeconds} s`)];
  }
  return [];
}

// ── 8. Counts never name ────────────────────────────────────────────────────

export function countsNeverName(count: Count, ctx: Context): Violation[] {
  if (count.covers < ctx.ring.minCountSize && !count.blur) {
    return [v(8, `count ${count.metric} covers ${count.covers} nodes, under the minimum of ${ctx.ring.minCountSize}, and is not blurred or folded`)];
  }
  return [];
}

// ── 9. Rules are floors ─────────────────────────────────────────────────────

export function rulesAreFloors(rule: Rule, parent: Rule): Violation[] {
  if (!rule.check || !parent.check) return [];
  if (rule.check.metric !== parent.check.metric) return [];
  const c = rule.check;
  const p = parent.check;
  if (c.op !== p.op) return [v(9, `rule ${rule.id} turns the parent's ${p.op} into ${c.op} on ${c.metric}; this goes to appeal`)];
  const looser = c.op === ">=" ? c.value < p.value : c.value > p.value;
  if (looser) return [v(9, `rule ${rule.id} sets ${c.metric} ${c.op} ${c.value}, looser than the parent's ${p.value}`)];
  return [];
}

// ── 10. History is append-only ──────────────────────────────────────────────

/** Stable JSON: keys sorted, so the same record always hashes the same. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return `{${Object.keys(o).sort().filter((k) => o[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function entryHash(prev: string, record: LogEntry["record"], ctx: Context): string {
  return ctx.hash(prev + canonical(record));
}

/** Check one new entry against the log it is being appended to. */
export function appendOnly(log: readonly LogEntry[], entry: LogEntry, ctx: Context): Violation[] {
  const out: Violation[] = [];
  const last = log[log.length - 1];
  const wantSeq = last ? last.seq + 1 : 0;
  const wantPrev = last ? last.hash : "";
  if (entry.seq !== wantSeq) out.push(v(10, `entry ${entry.seq} is out of order; the next is ${wantSeq}`));
  if (entry.prev !== wantPrev) out.push(v(10, `entry ${entry.seq} does not commit to the entry before it`));
  if (entry.hash !== entryHash(entry.prev, entry.record, ctx)) out.push(v(10, `entry ${entry.seq} hash does not match its record`));
  if (log.some((e) => e.record.id === entry.record.id)) {
    out.push(v(10, `${entry.record.type} ${entry.record.id} is already in the log; change it by superseding, never by editing`));
  }
  const r = entry.record;
  if (r.type === "rule" && r.supersedes) {
    const old = log.map((e) => e.record).find((x): x is Rule => x.type === "rule" && x.id === r.supersedes);
    if (!old) out.push(v(10, `rule ${r.id} supersedes ${r.supersedes}, which is not in the log`));
    else if (r.version !== old.version + 1) out.push(v(10, `rule ${r.id} is version ${r.version}; superseding version ${old.version} makes it ${old.version + 1}`));
  }
  return out;
}

/** Re-check a whole log from the start, as a witness does. */
export function verifyLog(log: readonly LogEntry[], ctx: Context): Violation[] {
  const out: Violation[] = [];
  for (let i = 0; i < log.length; i++) out.push(...appendOnly(log.slice(0, i), log[i], ctx));
  return out;
}

// ── 11. No power is permanent ───────────────────────────────────────────────

export function noPermanentPower(m: Mandate, ctx: Context): Violation[] {
  const out: Violation[] = [];
  if (!m.revocable) out.push(v(11, `mandate ${m.id} cannot be revoked`));
  if (!m.expires) out.push(v(11, `mandate ${m.id} has no end date`));
  else {
    const days = (ms(m.expires) - ms(m.createdAt)) / DAY;
    if (days <= 0) out.push(v(11, `mandate ${m.id} ends before it starts`));
    if (days > ctx.ring.maxMandateDays) out.push(v(11, `mandate ${m.id} runs ${Math.round(days)} days; the ring's longest lease is ${ctx.ring.maxMandateDays}`));
  }
  if (!m.purpose.trim()) out.push(v(11, `mandate ${m.id} has no purpose`));
  if (m.brakes.length === 0) out.push(v(11, `mandate ${m.id} has no brakes`));
  if (m.may.includes("make_rule") && m.may.includes("run_rule") && m.may.includes("judge_rule")) {
    out.push(v(11, `mandate ${m.id} would let one holder make, carry out and judge a rule`));
  }
  return out;
}

// ── 12. No score ────────────────────────────────────────────────────────────

const SCORE_FIELDS = ["score", "rating", "reputation", "karma", "trust_score"];
const WHOLE_HISTORY_INPUTS = ["score", "rating_average", "reputation", "total_completed", "popularity", "followers", "acceptance_rate"];

export function noScore(record: AnyRecord): Violation[] {
  const out: Violation[] = [];
  const fields = Object.keys(record as unknown as Record<string, unknown>);
  for (const f of fields) if (SCORE_FIELDS.includes(f)) out.push(v(12, `${record.type} ${record.id} carries a "${f}" field`));
  if (record.type === "attestation") out.push(...attestationIsSpecific(record));
  if (record.type === "rule" && record.ranking) {
    for (const input of record.ranking.inputs) {
      if (WHOLE_HISTORY_INPUTS.includes(input)) out.push(v(12, `ranking rule ${record.id} ranks by "${input}", a number built from a whole history`));
    }
  }
  return out;
}

function attestationIsSpecific(a: Attestation): Violation[] {
  const out: Violation[] = [];
  if (!a.claim.trim()) out.push(v(12, `attestation ${a.id} says nothing specific`));
  if (!a.expires) out.push(v(12, `attestation ${a.id} never fades`));
  return out;
}

// ── 13. Every price shows its parts ─────────────────────────────────────────

function sum(lines: readonly { amount: Money }[]): number {
  return lines.reduce((t, l) => t + l.amount.cents, 0);
}

function basePerUnit(source: PriceSource, flow: Flow, ctx: Context): number | undefined {
  if (source.kind === "free") return 0;
  if (source.kind === "posted") return source.perUnit.cents;
  return ctx.ring.rates[flow.workKind]?.perUnit.cents;
}

export function pricesShowParts(flow: Flow, ctx: Context): Violation[] {
  const out: Violation[] = [];
  const lines = flow.split;
  if (lines.some((l) => !sameCurrency(l.amount, flow.paid))) out.push(v(13, `flow ${flow.id} mixes currencies in its split`));
  if (sum(lines) !== flow.paid.cents) {
    out.push(v(13, `flow ${flow.id}: the parts add up to ${sum(lines)}, but ${flow.paid.cents} was paid`));
  }
  const worker = lines.filter((l) => l.kind === "worker");
  const workerCents = sum(worker);
  if (worker.some((l) => l.kind === "worker" && l.to !== flow.from)) out.push(v(13, `flow ${flow.id}: the worker line goes to someone other than the worker`));
  for (const t of lines) {
    if (t.kind === "tip" && t.to !== flow.from) out.push(v(13, `flow ${flow.id}: the tip goes to ${t.to}, not to ${flow.from} who earned it`));
  }

  let expected: number | undefined;
  if (flow.rateSource.kind === "free") expected = 0;
  else if (flow.rateSource.kind === "ring_rate") {
    const rate = ctx.ring.rates[flow.workKind];
    if (!rate) out.push(v(13, `flow ${flow.id} claims the ring rate, but the ring publishes no rate for ${flow.workKind}`));
    else if (rate.rule !== flow.rateSource.rule) out.push(v(13, `flow ${flow.id} cites rule ${flow.rateSource.rule}; the ring's rate is set by ${rate.rule}`));
    else expected = rate.perUnit.cents * flow.units;
  } else {
    const ability = ctx.abilities?.get(flow.rateSource.ability);
    const p = ability?.terms.price;
    if (!ability || !p || p.kind !== "posted") out.push(v(13, `flow ${flow.id} claims a posted price that the worker has not posted`));
    else expected = p.perUnit.cents * flow.units;
  }
  if (expected !== undefined && workerCents !== expected) {
    const tip = sum(lines.filter((l) => l.kind === "tip"));
    const why = tip > 0 && workerCents + tip === expected ? " (a tip never counts toward pay)" : "";
    out.push(v(13, `flow ${flow.id}: the worker line is ${workerCents}, the published price is ${expected}${why}`));
  }
  return out;
}

// ── 14. Balance, not profit ─────────────────────────────────────────────────

/** The ring's own numbers: no published hourly rate below the living-wage floor. */
export function ringRatesAboveFloor(ring: RingParams): Violation[] {
  const out: Violation[] = [];
  for (const [kind, rate] of Object.entries(ring.rates)) {
    if (rate.unit === "hour" && rate.perUnit.cents < ring.livingWageFloor.cents) {
      out.push(v(14, `the ring's rate for ${kind} (${rate.perUnit.cents}/hour) is below its living-wage floor (${ring.livingWageFloor.cents}/hour)`));
    }
  }
  return out;
}

/** An ability's terms: nobody's price goes up because their need is urgent. */
export function noUrgencyPricing(ability: Ability, flowLike: Flow | undefined, ctx: Context): Violation[] {
  const out: Violation[] = [];
  const conditions = ability.terms.conditions ?? [];
  for (const c of conditions) {
    if (c.when.field !== "urgency") continue;
    const probe = flowLike ?? ({ workKind: ability.kind } as Flow);
    const base = basePerUnit(ability.terms.price, probe, ctx);
    const conditional = basePerUnit(c.price, probe, ctx);
    if (base === undefined || conditional === undefined || conditional > base) {
      out.push(v(14, `ability ${ability.id} charges more when a need is ${c.when.value}`));
    }
  }
  return out;
}

export function balanceNotProfit(flow: Flow, ctx: Context): Violation[] {
  const out: Violation[] = [];
  const fee = sum(flow.split.filter((l) => l.kind === "fee"));
  const isPaid = flow.paid.cents > 0;
  if (isPaid && fee !== ctx.ring.flatFee.cents) {
    out.push(v(14, `flow ${flow.id} carries a fee of ${fee}; the ring's flat fee is ${ctx.ring.flatFee.cents}, whatever the demand`));
  }
  if (!isPaid && fee > 0) out.push(v(14, `flow ${flow.id} is free but carries a fee`));

  const raise = flow.split.filter((l) => l.kind === "shortage_raise");
  if (raise.length) {
    const rate = ctx.ring.rates[flow.workKind];
    if (!rate?.shortageRaise) out.push(v(14, `flow ${flow.id} carries a shortage raise, but no ring rule raises the rate for ${flow.workKind}`));
    else if (sum(raise) !== rate.shortageRaise.cents * flow.units) {
      out.push(v(14, `flow ${flow.id}: the shortage raise is ${sum(raise)}, the ring's rule sets ${rate.shortageRaise.cents * flow.units}`));
    }
    for (const r of raise) {
      if (r.kind === "shortage_raise" && r.to !== flow.from) out.push(v(14, `flow ${flow.id}: the shortage raise goes to ${r.to}; all of it goes to the worker`));
    }
  }

  if (flow.rateSource.kind === "posted") {
    const ability = ctx.abilities?.get(flow.rateSource.ability);
    if (ability) out.push(...noUrgencyPricing(ability, flow, ctx));
  }
  out.push(...ringRatesAboveFloor(ctx.ring));
  return out;
}

// ── 15. Bedrock holds ───────────────────────────────────────────────────────
// The living plan (docs/living-plan.md): a change to a piece passes only at
// the vote share its lock requires, and enacting it marks every piece
// downstream for review, so the plan's outcomes are remapped.

/** The share a vote reached, counted the way the lock counts it. */
export function voteShare(rule: Rule, lock: Lock): number | undefined {
  const { for: yes, against: no, members } = rule.vote;
  if (lock === "open") return yes + no === 0 ? 0 : yes / (yes + no);
  return members ? yes / members : undefined;
}

/** Check a change (`change`, superseding `current`) against `current`'s lock. */
export function bedrockHolds(change: Rule, current: Rule, ctx: Context): Violation[] {
  const lock: Lock = current.lock ?? "open";
  const need = ctx.ring.thresholds[lock];
  const share = voteShare(change, lock);
  if (share === undefined) return [v(15, `rule ${change.id} changes a ${lock} piece, so its vote must count all members`)];
  if (share < need) {
    const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
    return [v(15, `rule ${change.id} changes a ${lock} piece with ${pct(share)}; it needs ${pct(need)}${lock === "open" ? " of votes cast" : " of all members"}`)];
  }
  return [];
}

/** Every piece downstream of `id`, nearest first (breadth-first over dependsOn). */
export function downstreamOf(id: string, pieces: readonly Rule[]): string[] {
  const out: string[] = [];
  const queue = [id];
  while (queue.length) {
    const at = queue.shift()!;
    for (const p of pieces) {
      if (p.dependsOn?.includes(at) && !out.includes(p.id) && p.id !== id) {
        out.push(p.id);
        queue.push(p.id);
      }
    }
  }
  return out;
}

/** Enacting a change must mark every downstream piece for review. */
export function downstreamMarked(changedId: string, pieces: readonly Rule[], marked: readonly string[]): Violation[] {
  return downstreamOf(changedId, pieces)
    .filter((id) => !marked.includes(id))
    .map((id) => v(15, `piece ${id} depends on ${changedId}, which changed, and was not marked for review`));
}
