// Shared test fixtures: one ring, one mandate, one ability, one paid flow.
// Signatures are stand-ins ("sig:<did>"); real ones come from DID keys.

import { createHash } from "node:crypto";
import type { Context } from "../src/guarantees.ts";
import type { Ability, Flow, Mandate, Money, Need, RingParams, Signature } from "../src/records.ts";

export const usd = (cents: number): Money => ({ currency: "USD", cents });
export const sig = (by: string, via?: string): Signature => (via ? { by, via, sig: `sig:${by}` } : { by, sig: `sig:${by}` });

export const MOTHER = "did:plc:mother";
export const DAUGHTER = "did:plc:daughter";
export const NEIGHBOR = "did:plc:neighbor";
export const CARER = "did:plc:carer";
export const DIRECTORY = "did:plc:directory";

export const ring: RingParams = {
  ring: "did:plc:riverside",
  flatFee: usd(50),
  livingWageFloor: usd(2200),
  rates: {
    ride: { perUnit: usd(60), unit: "km", rule: "rule/ride-rate-3" },
    "care.company": { perUnit: usd(2400), unit: "hour", rule: "rule/care-rate-2", shortageRaise: usd(300) },
  },
  minCountSize: 10,
  maxMandateDays: 366,
  withdrawalSeconds: 60,
  thresholds: { open: 0.5, settled: 0.5, bedrock: 2 / 3 },
};

export const mandate: Mandate = {
  type: "mandate",
  id: "m-7",
  author: MOTHER,
  createdAt: "2026-12-14T00:00:00Z",
  signatures: [sig(MOTHER)],
  scope: { links: 1 },
  sealed: true,
  grantor: MOTHER,
  grantee: DAUGHTER,
  may: ["post_need", "sign_flow"],
  limits: { spend_per_week: "USD 40" },
  purpose: "Arrange rides and company for appointments",
  expires: "2027-12-14T00:00:00Z",
  brakes: ["grantor can revoke at once", "spend cap"],
  revocable: true,
};

export const need: Need = {
  type: "need",
  id: "need/3k2",
  author: DAUGHTER,
  createdAt: "2027-01-10T09:00:00Z",
  signatures: [sig(DAUGHTER, "m-7")],
  scope: { links: 2, groups: ["care-co-op"] },
  sealed: true,
  for: MOTHER,
  mandate: "m-7",
  parts: [{ kind: "care.company", hours: 2 }],
  area: "Riverside",
  urgency: "routine",
  gives: ["USD <= 60"],
  expires: "2027-01-14T12:00:00Z",
};

export const ability: Ability = {
  type: "ability",
  id: "ability/9q1",
  author: CARER,
  createdAt: "2027-01-01T00:00:00Z",
  signatures: [sig(CARER)],
  scope: { links: 3 },
  sealed: true,
  kind: "care.company",
  area: "Riverside",
  schedule: "Tue, Thu 12:00-18:00",
  duty: "on",
  terms: { price: { kind: "ring_rate" } },
  credentials: ["att:first-aid"],
};

/** Two hours of company at the ring rate: 4800 to the carer, 50 flat fee. */
export function paidFlow(over: Partial<Flow> = {}): Flow {
  return {
    type: "flow",
    id: "flow/1",
    author: CARER,
    createdAt: "2027-01-14T16:00:00Z",
    signatures: [sig(CARER), sig(DAUGHTER, "m-7")],
    scope: { links: 1 },
    sealed: true,
    need: "need/3k2",
    ability: "ability/9q1",
    from: CARER,
    to: MOTHER,
    workKind: "care.company",
    units: 2,
    urgency: "routine",
    paid: usd(4850),
    split: [
      { kind: "worker", to: CARER, amount: usd(4800) },
      { kind: "fee", amount: usd(50) },
    ],
    rateSource: { kind: "ring_rate", rule: "rule/care-rate-2" },
    status: "done",
    ...over,
  };
}

export function ctx(over: Partial<Context> = {}): Context {
  return {
    now: new Date("2027-01-14T17:00:00Z"),
    ring,
    mandates: new Map([[mandate.id, mandate]]),
    abilities: new Map([[ability.id, ability]]),
    verify: (s) => s.sig === `sig:${s.by}`,
    hash: (text) => createHash("sha256").update(text).digest("hex"),
    ...over,
  };
}
