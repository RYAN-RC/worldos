# System calls

Everything any app, agent or directory does goes through these calls. The kernel checks each one: a valid signature, a valid mandate, and the scope and duty rules.

| Group | Calls | What they cover |
|---|---|---|
| **Identity** | `create_node` · `rotate_keys` · `recover` · `move_host` · `grant_mandate` · `revoke_mandate` | Being a node, keeping your keys, getting them back through guardians, moving hosts, and letting an agent act for you |
| **Graph** | `link` · `unlink` · `attest` · `revoke` | Connections, and signed statements about each other |
| **Exchange** | `post_need` · `post_ability` · `set_duty` · `withdraw` · `query` · `offer` · `sign_flow` · `complete_flow` · `dispute_flow` | Needs going out, abilities on and off duty, the search envelope, and flows from offer to done |
| **Commons** | `propose_rule` · `attach_sim` · `vote` · `enact` · `append_count` · `report_harm` · `appeal` | Rules from proposal to rollout, counts into the ledger, harm reports and appeals |
| **Rights** | `export` · `erase` | Taking everything you wrote or co-signed with you, and erasing your copy. The other side of a flow keeps theirs. |

## The query envelope

The kernel defines what a query carries and what may answer it. How a directory searches and ranks is user space, but the ranking rule it uses is a public Rule.

- **A query carries:** a coarse need (kind, rough area, time window), the asker's scope, and a hop limit.
- **What may answer:** abilities that are on duty (or on call, for an emergency need) and whose scope includes the asker.
- **What never travels in a query:** exact places, the person's name, or anything outside the need's scope.

## Who may call what

| Caller | May |
|---|---|
| A node | Every call, for itself |
| An agent | Only the calls its Mandate's `may` lists, inside its limits, until it expires or is revoked |
| A host | Store and serve; switch a node's duty **off** when the phone goes quiet; never switch it on, never sign a flow |
| A directory | `query` answers by its public ranking rule; nothing else on anyone's behalf |
| A ring | The Commons calls, through members' votes and mandated stewards |
