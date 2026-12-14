# Fifteen guarantees

The first articles, turned into checks that every copy of the kernel runs on every record it receives. Each one is a function in [`kernel/src/guarantees.ts`](../kernel/src/guarantees.ts) with tests in [`kernel/test/`](../kernel/test/).

| # | Guarantee | Article |
|---|---|---|
| 1 | **Signed or it didn't happen.** Every record is signed by its author, or by an agent under a named mandate. An action outside the mandate is void. | 10 |
| 2 | **Private by default.** Every record has a scope, and nothing is readable outside it. Records that aren't public are end-to-end encrypted. | 1 |
| 3 | **Off means off.** No directory returns an off-duty ability, and on-call abilities answer only emergency needs. | 2 |
| 4 | **Two signatures make a flow.** A flow is done only when both sides sign. Otherwise it is open or in dispute. | 13 |
| 5 | **Your id outlives your host.** Moving hosts keeps the id, the links and the history. | 1 |
| 6 | **Export is complete.** `export` returns every record you wrote or co-signed, in the open format. | 1 |
| 7 | **Withdrawal spreads.** When a need is withdrawn, an ability goes off duty or a link is cut, every directory drops it within a set time (60 seconds proposed), or the directory is delisted. | 2 |
| 8 | **Counts never name.** A count that covers fewer than a minimum number of nodes is blurred or folded into the ring above. | 4 |
| 9 | **Rules are floors.** A ring's numeric rule can never loosen its parent's. Anything the kernel can't check that way goes to appeal. | 8 |
| 10 | **History is append-only.** Rules, votes, counts and the commons' money are never edited, only superseded, in the transparency log. | 3 |
| 11 | **No power is permanent.** Every mandate has an end date, a purpose and brakes, and whoever granted it can narrow or revoke it at any moment. The kernel refuses a mandate that can't be revoked, or one that would let the same holder make, carry out and judge a rule. | 11 |
| 12 | **No score.** The kernel has no record for a score of a whole person. An Attestation is about one kind of work and has an end date, and a directory may not rank anyone by a number built from their whole history. | 12 |
| 13 | **Every price shows its parts.** A Flow carries its split. The kernel refuses one whose parts don't add up to what was paid, whose pay comes from anything but the ring's published rate or the worker's own posted price, or that counts a tip toward pay. | 13 |
| 14 | **Balance, not profit.** A Flow's fee line is the ring's flat published fee, whatever the demand. The kernel refuses a published rate below the ring's living-wage floor, and a price that goes up because one person's need is urgent. When a ring's rule raises a rate because its count shows too few people for a need, the whole raise lands on the worker's line. | 19 |
| 15 | **Bedrock holds.** A change to a settled or bedrock piece is enacted only with the vote share its lock requires, and enacting any change marks every piece downstream of it for review, so the plan's outcomes are remapped. See [the living plan](living-plan.md). | 3 |

## What the kernel can't check

Some articles can't be reduced to a check on one record: nature's seat (7), removal with appeal (9), open calls (16), what compounds is shared (17). The commons holds those: by appeal, by a public count, and by delisting a directory or host that breaks them. A guarantee is added only when a check on records can hold the line everywhere.
