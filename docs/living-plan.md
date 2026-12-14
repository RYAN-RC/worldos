# The living plan

A new way to work on a document together: collaborative, democratic, and able to change. Every rule, plan and constitution in WorldOS is written this way, starting with the documents in this repository.

## The idea

A plan is not a flat page. It is a **graph of pieces**: paragraphs and plan points, each depending on the pieces above it and leading to the outcomes below it. People don't just read it. They argue with each piece, and the plan changes when a majority says so.

- **Every paragraph can be commented on.** Threads hang off the piece they are about, not off the bottom of the page.
- **Every plan point can be debated,** with the arguments for and against laid out side by side.
- **Every logical part has like and dislike votes.** A quick reading of where the room stands, before and during the debate. It is not the decision.
- **The plan changes on a majority vote.** Anyone can propose new wording for a piece; the members decide.
- **A change flows downstream.** When a piece changes, every piece that depends on it is marked for review, the sim re-runs, and the plan's outcomes are remapped, so everyone sees what the change does further down before and after the vote.
- **Locked pieces hold.** Once a piece is locked, opening it again takes more than a majority. Bedrock pieces, such as the first articles, take the highest threshold.
- **The AI builds consensus through understanding.** It reads every comment, finds the needs and reasons under each position, and drafts wording that people on different sides can live with. It proposes and explains; the members decide.

## A piece

| Field | What it holds |
|---|---|
| Text | The paragraph or plan point, versioned in the ring's log |
| Depends on | The pieces upstream of it |
| Outcomes | What the sim forecasts this piece produces, by count |
| Lock | Open, settled or bedrock |
| Thread | Comments and arguments, each signed by its author |
| Reactions | Likes and dislikes on the piece and on each of its logical parts |
| Proposals | Alternative wordings waiting for a vote, including any the AI drafted |
| History | Every version, its vote and its sim, never edited (guarantee 10) |

In the kernel a piece is a **Rule** with `dependsOn` and `lock`. Comments and reactions are signed user-space records. Votes go through the `vote` call.

## A change, from start to finish

```mermaid
flowchart TB
  c["Comment, like, dislike: the debate on a piece"] --> p["Proposal: new wording for the piece"]
  ai["AI facilitator: maps the arguments, drafts consensus wording"] --> p
  p --> d["Downstream preview: every dependent piece marked, the sim remaps the outcomes"]
  d --> v{"Vote at the piece's threshold"}
  v -->|carried| e["Enacted: new version in the log, downstream pieces up for review"]
  v -->|not carried| c
  e --> r["Downstream pieces: re-affirmed, or proposed for change in their turn"]
  r --> c
```

1. **Debate.** People comment on the piece and react to its parts. The like/dislike readings show which parts are contested and which already have agreement.
2. **Propose.** Anyone writes new wording. The AI facilitator may add a consensus draft built from the thread.
3. **Preview downstream.** Before the vote, the plan shows every piece that depends on this one and the sim's remapped outcomes: what moves on the floor of needs and the ceiling, who gains and who loses.
4. **Vote.** The piece's lock decides the threshold (below).
5. **Enact and remap.** The new version goes into the log. Every downstream piece is marked "upstream changed" and its outcomes are re-simulated. Each one is either re-affirmed or comes up for change in its turn. The kernel refuses an enactment that leaves a dependent piece unmarked (guarantee 15).

## Locks and thresholds

| Lock | How a piece gets there | To open it for editing |
|---|---|---|
| **Open** | Anyone can write it | A majority of the votes cast |
| **Settled** | A majority vote locks it after its debate | A majority of all members, not just of those who voted |
| **Bedrock** | A supermajority locks it: the first articles, the kernel's guarantees, the thresholds themselves | A supermajority of all members, after a waiting period, with the sim attached |

- **Opening is a vote of its own.** Unlocking a bedrock piece takes the bedrock threshold. Once open, an edit passes by the ordinary vote, and locking it again as bedrock takes the bedrock threshold again.
- **The thresholds are bedrock.** Nobody can lower the bar for changing bedrock without clearing that bar first.
- **Rules are floors.** A ring can set higher thresholds for its own pieces, never lower than its parent's (guarantee 9).
- **No lock is permanent.** A lock is a high bar, never a wall (article 11).

The kernel enforces the thresholds: it refuses to enact a change to a settled or bedrock piece without the vote share its lock requires (guarantee 15). The numbers are an [open question](open-questions.md); the reference kernel's tests use 50% of votes cast, 50% of members and two thirds of members.

## The AI facilitator

The AI builds consensus through understanding, not persuasion.

**What it does:**
- Reads every comment on a piece and maps the arguments: each position, the reasons given, and the needs and values underneath.
- Finds **bridging wording**: statements that people who usually disagree both like, judged by the like/dislike readings across groups rather than by the loudest side.
- Drafts consensus versions of a piece, each labeled as AI-drafted and linked to the comments it draws from, offered as one option on the ballot.
- Explains in plain words what a change does downstream, from the sim's remapped outcomes.
- Answers anyone's question about the plan, in their language, by text or voice.

**What it never does:**
- It never votes, never decides and never enacts. A draft becomes text only by the members' vote.
- It never hides, deletes or reorders comments, and it shows minority positions in their own words.
- It never acts outside its Mandate, which the ring grants, limits, reviews and can revoke at any moment (article 11).

**How it is checked:**
- Every summary and draft is a signed record that links its sources and can be challenged in the thread.
- The ring counts, for each side of a debate, how many say their view was represented fairly. A facilitator that misrepresents a side loses its mandate.
- Its work is always marked as AI collaboration.

## Where it starts

The first living plan is this repository. Its documents are written in pieces with stable anchors, so that the first build of the living plan can open each article, guarantee and architecture section for comment, reactions and votes. Until that build exists, open a GitHub issue per piece, named by its file and heading.
