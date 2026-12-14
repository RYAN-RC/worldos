# Governance

How rules are made, how power is held, and how long plans finish or stop well. The kernel enforces the parts a machine can check (guarantees 9, 10 and 11); the rest is the commons' process, written down here so every ring starts from the same one.

## Rules

A Rule is a public record in a ring's log. It has words for people and a check for machines, and it always names the parent rule it sits on. Rules are written and changed as a [living plan](living-plan.md): commented on piece by piece, changed by vote, with each change flowing downstream.

### From proposal to rollout

1. **Propose.** Any member writes the rule: its text, its machine-checkable form where there is one, its parent, and an **intention card** (below).
2. **Simulate.** The sim runs the rule against the ledger's real counts and publishes its forecast: who gains, who loses, what moves on the two lines (the floor of needs and the ring's share of the ceiling).
3. **Comment.** A public period, long enough for the people the rule touches to read it.
4. **Vote.** One member, one vote. No tokens, no weighting by holdings. Thresholds are themselves Rules.
5. **Enact.** The rule is appended to the log, superseding the old version. Nothing is edited (guarantee 10).
6. **Roll out to canary rings first.** A few rings that volunteered take it before everyone.
7. **Review.** The counts after are compared with the sim's forecast. Forecasters are scored. A rule that misses its intention comes back as a proposal.

### Rules are floors

A ring can tighten its parent's numeric rules, never loosen them (guarantee 9): a town can pay more than its region's minimum rate, and keep counts blurred above a larger minimum, but never less. Anything the kernel can't compare that way goes to appeal.

### The intention card

Every rule and every long plan carries one:

- **Intent:** what it is for, in one sentence.
- **Measure:** the count that will show whether it worked.
- **Today's floor:** what it does for people below the floor now.
- **Horizons:** what it should do at 1, 10 and 100 years.
- **Forecasters:** who predicted what, to be scored later.
- **Power check:** which mandates it creates or widens, and their brakes.
- **Reversibility:** how hard it is to undo, and the plan for undoing it.
- **Future seat:** a voice for people not yet born, co-signing long plans.

## Power

Every power is a **Mandate**: a lease with a grantor, a grantee, what it may do, limits, a purpose, an end date and brakes.

- **Granted small, used in public, reviewed, then widened, renewed, narrowed, revoked or left to expire.** Revoking or narrowing is open at every stage.
- **Expires by default.** Nothing renews itself.
- **No make, run and judge in one hand.** The kernel refuses a mandate that would let the same holder make a rule, carry it out and judge disputes under it (guarantee 11).
- **Seats by lot.** Review bodies are drawn by verifiable lottery, from outside the body they review.
- **Share caps.** No directory, funder or machine owner holds more than a set share of a ring.
- **Founders and machines included.** The founders' keys are mandates like any other, and so is every AI agent's.

## Long plans: finish, or stop well

Power expires by default; plans continue by default. A long plan is a Rule with stages, stop rules and reserves.

**To finish:**
- Continuing is the default, and the next stage is always funded.
- Stopping takes the same supermajority as starting, and the future seat co-signs.
- Stewards hold staggered, revocable mandates: the people rotate, the plan stays.
- Forecasts come from reference classes of similar past plans, not from the plan's champions.

**To stop well:**
- Every stage is useful on its own.
- Stop rules are written on day one.
- Stopping happens only at checkpoints; a safety brake only pauses.
- The exit is planned and its reserve is funded. Mothballing is allowed.
- Every ending goes into the ledger.

## Prices

Article 19 sets the goal: balance, not profit. In the rule loop that means:

- The ring's **fee** is a Rule: flat, published, covering costs only, with any surplus returned to members (article 5). It does not move with demand.
- The ring's **rates** are Rules, at or above the ring's **living-wage floor**, the same for everyone who does that work (article 13). A worker may post their own price instead.
- A **shortage rule** may raise a rate when the ring's counts show too few people for a need. The whole raise goes to the worker's line, never the fee (guarantee 14).
- Nobody's price rises because their own need is urgent. Whoever can't pay is covered by the floor.

## Appeals and removal

Nobody is removed without a reason, an appeal and a public count (article 9). The report desk takes harm reports and appeals under mandates, seated by lot. Every removal and every appeal outcome is counted in the ledger without names.
