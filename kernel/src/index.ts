// The WorldOS reference kernel.
//
// `checkRecord` runs every guarantee that can be checked on one record alone.
// The rest are checked where the work happens: a directory checks 3 and 7 on
// its answers, a host checks 5 and 6 when a node moves or exports, and a
// ledger checks 9, 10 and 15 when a rule or count is appended.

import * as g from "./guarantees.ts";
import type { AnyRecord } from "./records.ts";

export * from "./records.ts";
export * from "./articles.ts";
export * from "./guarantees.ts";

export function checkRecord(record: AnyRecord, ctx: g.Context): g.Violation[] {
  const out: g.Violation[] = [...g.signed(record, ctx), ...g.noScore(record)];
  switch (record.type) {
    case "rule":
      break;
    case "count":
      out.push(...g.countsNeverName(record, ctx));
      break;
    default:
      out.push(...g.privateByDefault(record));
  }
  switch (record.type) {
    case "mandate":
      out.push(...g.noPermanentPower(record, ctx));
      break;
    case "ability":
      out.push(...g.noUrgencyPricing(record, undefined, ctx));
      break;
    case "flow":
      out.push(...g.twoSignatures(record, ctx), ...g.pricesShowParts(record, ctx), ...g.balanceNotProfit(record, ctx));
      break;
  }
  return out;
}
