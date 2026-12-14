// The nine records (docs/records.md). Seven are held by the nodes that wrote
// them, in their own repositories; Rule and Count are held in common, in a
// ring's public, append-only log.

export type Did = string;
/** An ISO 8601 timestamp. */
export type Iso = string;

/** Money in integer minor units (cents), so every split adds up exactly. */
export interface Money {
  currency: string;
  cents: number;
}

/** Who may read a record. Anything not public is end-to-end encrypted. */
export interface Scope {
  public?: boolean;
  /** Readable this many links out from the author (1 = direct connections). */
  links?: number;
  groups?: string[];
}

/** A signature by a node, directly or through a mandate (`via`). */
export interface Signature {
  by: Did;
  via?: string;
  sig: string;
}

interface Base {
  id: string;
  author: Did;
  createdAt: Iso;
  signatures: Signature[];
}

/** Records held by a node carry a scope, and a sealed payload when not public. */
interface Held extends Base {
  scope: Scope;
  sealed?: boolean;
}

// ── Identity ────────────────────────────────────────────────────────────────

export type NodeKind =
  | "person" | "household" | "group" | "place" | "ecosystem" | "ring" | "fleet" | "planet";

export interface NodeRecord extends Held {
  type: "node";
  did: Did;
  kind: NodeKind;
  keys: string[];
  host: string;
  guardians: Did[];
  /** Ids of the Link records this node is part of. */
  links: string[];
}

/** Everything a mandate can grant. A ring can define more in user space. */
export type Power =
  | "post_need" | "post_ability" | "set_duty" | "withdraw" | "query" | "offer"
  | "sign_flow" | "complete_flow" | "dispute_flow" | "link" | "attest"
  | "append_count" | "make_rule" | "run_rule" | "judge_rule";

export interface Mandate extends Held {
  type: "mandate";
  grantor: Did;
  grantee: Did;
  may: Power[];
  limits: Record<string, string | number>;
  purpose: string;
  expires: Iso;
  brakes: string[];
  revocable: boolean;
  revokedAt?: Iso;
}

// ── Graph ───────────────────────────────────────────────────────────────────

export interface Link extends Held {
  type: "link";
  a: Did;
  b: Did;
  kind: string;
  /** What each side may see of the other. */
  grants: { a: string[]; b: string[] };
}

export interface Attestation extends Held {
  type: "attestation";
  issuer: Did;
  subject: Did;
  /** One thing, never a summary of a whole person. */
  claim: string;
  evidence?: string;
  expires: Iso;
}

// ── Exchange ────────────────────────────────────────────────────────────────

export type Urgency = "routine" | "soon" | "emergency";

export interface NeedPart {
  kind: string;
  [detail: string]: unknown;
}

export interface Need extends Held {
  type: "need";
  for: Did;
  mandate?: string;
  parts: NeedPart[];
  area: string;
  urgency: Urgency;
  gives: string[];
  expires: Iso;
  withdrawnAt?: Iso;
}

export type Duty = "on" | "on_call" | "off";

/** Where a price comes from: the ring's published rate, the worker's posted price, or free. */
export type PriceSource =
  | { kind: "ring_rate" }
  | { kind: "posted"; perUnit: Money }
  | { kind: "free" };

export interface PriceCondition {
  when: { field: "links" | "time" | "urgency"; op: "<=" | ">=" | "=="; value: string | number };
  price: PriceSource;
}

export interface Ability extends Held {
  type: "ability";
  kind: string;
  area: string;
  schedule: string;
  duty: Duty;
  terms: { price: PriceSource; conditions?: PriceCondition[] };
  credentials: string[];
}

/** One line of a receipt. Every dollar of a flow is on exactly one line. */
export type SplitLine =
  | { kind: "worker"; to: Did; amount: Money }
  | { kind: "shortage_raise"; to: Did; amount: Money }
  | { kind: "tip"; to: Did; amount: Money }
  | { kind: "fee"; amount: Money }
  | { kind: "materials"; to: Did; amount: Money }
  | { kind: "commons_share"; amount: Money };

export interface Flow extends Held {
  type: "flow";
  need: string;
  ability: string;
  /** The node doing the work. */
  from: Did;
  /** The node the work is for. */
  to: Did;
  workKind: string;
  units: number;
  urgency: Urgency;
  paid: Money;
  split: SplitLine[];
  rateSource:
    | { kind: "ring_rate"; rule: string }
    | { kind: "posted"; ability: string }
    | { kind: "free" };
  footprint?: Record<string, number>;
  status: "open" | "agreed" | "done" | "disputed";
}

// ── Commons ─────────────────────────────────────────────────────────────────

export type Lock = "open" | "settled" | "bedrock";

/** A numeric rule the kernel can compare against its parent's (guarantee 9). */
export interface NumericCheck {
  metric: string;
  op: ">=" | "<=";
  value: number;
}

export interface Rule extends Base {
  type: "rule";
  ring: Did;
  text: string;
  check?: NumericCheck;
  /** For a directory's ranking rule: the inputs it ranks by. */
  ranking?: { inputs: string[] };
  parent?: string;
  /** The living plan: the pieces upstream of this one. */
  dependsOn?: string[];
  /** The living plan: how hard this piece is to open again (guarantee 15). */
  lock?: Lock;
  /** `members` is everyone eligible to vote, for thresholds counted on all members. */
  vote: { for: number; against: number; abstain: number; members?: number; closedAt: Iso };
  sim: string;
  rollout: string[];
  version: number;
  supersedes?: string;
  stages?: { name: string; usefulOnItsOwn: boolean }[];
  stopRules?: string[];
  reserves?: Money;
}

export interface Count extends Base {
  type: "count";
  ring: Did;
  metric: string;
  period: string;
  value: number;
  /** How many nodes the number covers. */
  covers: number;
  blur?: { kind: "noise" | "rounded" | "folded"; epsilon?: number };
  source: string;
}

export type AnyRecord =
  | NodeRecord | Mandate | Link | Attestation | Need | Ability | Flow | Rule | Count;

/** Records that live in a node's own repository. */
export type HeldRecord = Exclude<AnyRecord, Rule | Count>;

/** One entry in a ring's transparency log: each entry commits to the one before. */
export interface LogEntry {
  seq: number;
  prev: string;
  hash: string;
  record: Rule | Count | Mandate;
}

/** A ring's published numbers, each one set by an enacted Rule. */
export interface RingParams {
  ring: Did;
  /** Article 5: flat, published, covers costs only. */
  flatFee: Money;
  /** Article 19: no published hourly rate may sit below this. */
  livingWageFloor: Money;
  /** The same pay for the same work (article 13), by kind of work. */
  rates: Record<string, { perUnit: Money; unit: string; rule: string; shortageRaise?: Money }>;
  /** Guarantee 8. */
  minCountSize: number;
  /** Guarantee 11. */
  maxMandateDays: number;
  /** Guarantee 7. */
  withdrawalSeconds: number;
  /**
   * Guarantee 15: the vote share it takes to change a piece, by its lock.
   * `open` counts votes cast; `settled` and `bedrock` count all members.
   */
  thresholds: Record<Lock, number>;
}
