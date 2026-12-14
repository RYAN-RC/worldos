# Architecture

WorldOS is a protocol and a reference library, not a platform. This page is the map: what the pieces are, where each kind of data lives, how a need finds an ability, and how the rules that govern all of it are made and changed.

## 1. The one design call

**Data is decentralized; rules and counts are centralized and public.**

Today's platforms do the opposite. They keep everyone's data in the middle and keep their rules private: the pay formula, the ranking, the reasons for a deactivation. WorldOS flips both. What you need, what you can do, who you know and what you agreed live with you, on a host you choose and can leave. What the rules are, how they were voted, and what happened under them (the counts) are public, append-only and checkable by anyone.

## 2. Layers

```mermaid
flowchart TB
  subgraph US["User space (differs ring to ring)"]
    direction LR
    apps["Apps, sites, AI assistants (MCP), text and voice"]
    dirs["Directories and search"]
    sim["The sim"]
    desk["Report desk"]
    pay["Payment drivers"]
  end
  subgraph SC["System calls (about 30, five groups)"]
    direction LR
    id["Identity"] ~~~ gr["Graph"] ~~~ ex["Exchange"] ~~~ co["Commons"] ~~~ rt["Rights"]
  end
  subgraph K["Kernel"]
    direction LR
    held["Held by the nodes: Node, Mandate, Link, Attestation, Need, Ability, Flow"]
    common["Held in common: Rule, Count"]
    guar["Fifteen guarantees"]
  end
  subgraph B["Built on"]
    direction LR
    did["DIDs + passkeys"] ~~~ repo["Signed repositories (AT Protocol)"] ~~~ mls["MLS (RFC 9420)"] ~~~ log["Transparency log + witnesses"] ~~~ dp["Differential privacy for counts"]
  end
  US --> SC --> K --> B
```

| Layer | What it is | Who runs it |
|---|---|---|
| User space | Apps, assistants, directories, ranking, the sim, payment drivers, the report desk. Everything that can differ from one ring to the next. | Anyone. A directory or app is a node like any other, under a Mandate. |
| System calls | The only way anything touches the records. Each call is checked: a valid signature, a valid mandate, the scope and duty rules. | Every copy of the kernel. |
| Kernel | Nine record types and fifteen guarantees. The smallest set of things every node on the planet has to agree on. | A spec plus this reference library, running inside every app, host, directory and ledger. |
| Built on | Open standards for identity, signed data, group encryption and public logs. | Existing infrastructure. |

**The test for what goes in the kernel:** if two rings that disagreed about something could no longer work together, or if getting it wrong could break one of the first articles, it goes in the kernel. Everything else is user space. The kernel should change once in years; user space changes every month.

**Where the kernel is:** nowhere in particular. There is no kernel server to seize or switch off. Each component checks every record it receives against the kernel. Where the kernel needs teeth, the commons supplies them: a directory that breaks a guarantee is delisted, and the log's witnesses make any tampering show.

## 3. Where each record lives

| Record | Lives in | Readable by |
|---|---|---|
| Node, Mandate, Link, Attestation, Need, Ability, Flow | The author's own repository, on a host they chose and can leave | Only the scope the record names. Anything not public is end-to-end encrypted. |
| Rule, Count | The ring's transparency log: append-only, kept by three keepers in three different places, cosigned by witnesses | Everyone |

Two consequences:

- **Repos can be rewritten by whoever holds the key, logs can't.** So anything that must never change silently (rules, votes, counts, the commons' money, mandates for public office) goes in the log, never only in a repo.
- **Moving hosts keeps everything.** A node's id is a DID that never changes when it moves; its repository moves with it, and its links and history follow.

## 4. Rings

Commons nest: **person → household → neighborhood → town → region → nation → planet.** Each ring is itself a node with its own Rules and Counts.

- **Rules go down as floors.** A ring's numeric rule can never loosen its parent's (guarantee 9). A town can pay more than the region's minimum rate, never less.
- **Counts go up.** A neighborhood's counts roll into the town's, and so on. A count that would cover too few nodes to stay anonymous is blurred or folded into the ring above (guarantee 8).
- **Unmet need rises.** A need no ring can meet goes up a ring, and the gap is counted at each level (article 6).
- **Money for the floor comes down** where a ring can't reach it on its own.
- **The planet is a node.** Its abilities are what the biosphere renews and absorbs; its needs are the planetary boundaries. Every ring's ledger opens with two lines: the floor of needs and its share of the ceiling (article 8).

## 5. The life of a need

```mermaid
sequenceDiagram
  autonumber
  participant P as Person (or agent under a Mandate)
  participant H as Their host
  participant D as Directory
  participant W as Worker's host
  participant L as Ring's log
  P->>H: post_need (scoped, expires)
  H->>D: query (coarse need, scope, hop limit)
  D-->>H: on-duty abilities whose scope includes the asker
  H->>W: offer
  W-->>H: accepted (tap + passkey on the worker's phone)
  P->>H: sign_flow
  W->>H: sign_flow (both signatures: the flow is agreed)
  Note over P,W: The work happens. Money moves node to node, never through the directory.
  P->>H: complete_flow (receipt carries the split of every dollar)
  H->>L: append_count (no names, blurred below the minimum size)
```

What the kernel checks on the way:

- The query only reaches abilities that are on duty, or on call for an emergency (guarantee 3).
- The search ranks inside a public ranking Rule: good enough, then take turns (article 15). Directories hold no customers (article 14) and no score (guarantee 12).
- A flow is done only when both sides sign (guarantee 4).
- The receipt's parts add up to what was paid, the pay comes from the ring's published rate or the worker's posted price, and a tip never counts toward pay (guarantee 13).
- The fee is the ring's flat published fee whatever the demand, nobody's price goes up because their need is urgent, and a shortage raise lands entirely on the worker's line (guarantee 14).

**Search happens in rings:** my connections first, then friends of friends, then my groups and block, then the town and region. A search can compose several abilities into one answer (a ride there, an hour of company, a ride home). When nothing answers, the need rises a ring and the ledger counts the gap.

## 6. How the world is governed: the rule loop

Every rule, plan and constitution is a **living plan** ([docs/living-plan.md](docs/living-plan.md)): a graph of pieces where every paragraph can be commented on, every logical part gets like and dislike votes, any piece can be changed by majority vote, and a change flows downstream so the outcomes are remapped. An AI facilitator builds consensus through understanding: it maps the arguments and drafts wording people on different sides can accept, and never votes. Locked pieces take more than a majority to open again, and bedrock pieces the most (guarantee 15).

The code that governs is two things: **the guarantees**, which every copy of the kernel enforces on every record, and **Rules**, which each ring writes, votes and enacts in public.

```mermaid
flowchart LR
  prop["propose_rule: text + a machine-checkable form + the parent it sits on"] --> sim["attach_sim: run it against the ledger's real counts"]
  sim --> comment["Public comment period"]
  comment --> vote["vote: one member, one vote"]
  vote --> enact["enact: appended to the log, supersedes the old version"]
  enact --> canary["Rollout to canary rings first"]
  canary --> watch["Counts after, against the sim's forecast"]
  watch -->|kept| enact
  watch -->|missed| prop
```

- **Every rule is public and versioned.** A Rule record carries its text, its check, its parent, its vote, its sim, its rollout and its version. Nothing is edited, only superseded (guarantee 10).
- **Every power is a Mandate.** Running a directory, holding a seat on the report desk, holding the founders' keys, an AI agent acting for a person: each is a lease with limits, a purpose, an end date and brakes. It ends unless renewed, and whoever granted it can narrow or revoke it at any moment. No single mandate may make, carry out and judge the same rule (guarantee 11).
- **Long plans continue by default, people rotate.** A thirty-year plan is a Rule with stages, stop rules and reserves for the next stage and for stopping. Stewards hold staggered, revocable mandates; the plan is the ring's commitment. Stopping takes the same supermajority as starting and happens only at checkpoints.
- **Seats by lot.** Review bodies are drawn by verifiable lottery, from outside the body they review.

Details: [docs/governance.md](docs/governance.md).

## 7. Components

| Component | Job | Must keep |
|---|---|---|
| **Host** (data host) | Keeps a node's repository and answers for it while the phone is off. Runs a text and voice stand-in for people without a smartphone. | Guarantees 1, 2, 5, 6. Its only standing power is to switch a node's duty *off*, never on. |
| **Directory** | Indexes published abilities, answers queries by a public ranking rule. Never holds the money or the customer. | 3, 7, 12, 14. A share cap per ring, so no directory grows into a new Uber. |
| **Ledger** | The ring's transparency log of Rules and Counts. Three keepers under three different controllers; witnesses cosign that it only grows. | 8, 9, 10, 15. |
| **Sim** | Runs a proposed rule against the ledger's counts before the vote, remaps the outcomes downstream of every change, and is scored against what happened after. | Article 3. |
| **Living plan** | Shows every rule and plan as a graph of pieces, with comments, reactions, proposals and votes on each, and the downstream preview. | Guarantees 10, 15. |
| **AI facilitator** | Maps the arguments on each piece, finds bridging wording, drafts consensus versions, explains downstream effects. Never votes. | Article 11: a revocable mandate, its fairness counted. |
| **Report desk** | Takes harm reports and appeals; seats by lot under mandates. | Article 9. |
| **Agent** | Acts for a person within a Mandate: finds, offers, signs. | Guarantee 1, article 10. |
| **App** | Any front door: an app, a website, an AI assistant through MCP, SMS or a voice line. | Everything above, by calling the kernel. |

## 8. A node on a phone

The phone never takes incoming calls. It holds an outbound beacon to its host, and the beacon *is* the duty switch:

| State | Beacon | What the host does |
|---|---|---|
| On duty | Heartbeat every 30 to 60 seconds | Forwards offers to the phone |
| On call | None | Emergency push only |
| Off duty | None | Answers "off duty" for you |
| Gone quiet | Missed heartbeats | Sends a wake push, then turns duty off after about five minutes |

Searches never touch the phone: directories answer from published abilities. Nothing commits without a tap and a passkey on the phone. The phone holds the key, not the records; the recovery key stays with guardians.

## 9. Threats and the answers built in

| Threat | Answer |
|---|---|
| A directory becomes the new platform | It never holds customers, records or money (article 14), a share cap per ring, no lock-in (article 18), delisting by recorded vote |
| A rich-get-richer network | No popularity ranking: good enough, then take turns (15); open calls and lotteries for scarce things (16); no score (12) |
| Someone buys the rules | One member, one vote; no tokens; a cap on any one funder's share; every rule's sim and vote in public |
| Someone rewrites history | Rules, votes and counts only in the append-only log, kept by three keepers and cosigned by witnesses |
| A host forges records (it holds its users' signing keys) | Public-record items carry a second signature made off the host, and can't be deleted |
| A permanent power, including the founders' | Every power is an expiring, revocable Mandate (11); no make-run-judge in one hand |
| Surveillance through counts | Counts never cover fewer than a minimum number of nodes; differential privacy on top |
| Fake nodes | Identity by vouches that cost the voucher when they prove wrong, and a small cost to join with a waiver |

## 10. Built and not built

| Piece | State |
|---|---|
| Constitution (19 articles) | Drafted, in this repo |
| Record shapes, system calls, guarantees | Drafted, in this repo |
| Living plan (comments, reactions, votes, downstream remapping, AI facilitator) | Designed in [docs/living-plan.md](docs/living-plan.md); thresholds and downstream marking checked by the kernel; app not started |
| Reference kernel: record types and guarantee checks | Sketch with tests, [`kernel/`](kernel/). Signatures are behind an interface; no real cryptography yet |
| Lexicons (wire formats) | Not started. Namespace pending a domain the commons holds; examples use the reserved `worldos.example` |
| Host, directory, ledger, sim, report desk | Not started |
| Secret ballot, verifiable lot, confidential group data on the protocol | No good answer yet; see [open questions](docs/open-questions.md) |

**Namespace.** AT Protocol record types are named by reversed domain (NSIDs). WorldOS will take its namespace from a domain the commons holds, never one it doesn't. Until then, examples use `example.worldos.*`, from the `.example` top-level domain reserved for documentation.
