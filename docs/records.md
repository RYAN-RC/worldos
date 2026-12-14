# The nine records

Seven belong to the nodes that wrote them and live in their own repositories. Rule and Count belong to a ring and live in its public log. Every record is signed (guarantee 1) and every record held by a node has a scope (guarantee 2).

The types in code: [`kernel/src/records.ts`](../kernel/src/records.ts).

## Identity

### Node
Anyone or anything that can need, give, hold or decide: a person, household, group, place, ecosystem, ring, machine fleet or the planet. Its id never changes when it moves hosts.

`id · kind · keys · host · guardians`

Places and ecosystems are nodes with guardians who answer for them (article 7). A machine fleet is a node with a keeper, a mandate and an off switch, never a member: it has no vote and no seat.

### Mandate
Every power in WorldOS: an agent acting for a person, a co-op running a directory, a seat on the report desk, the founders' keys. Limits, a purpose, an end date and brakes; whoever granted it can narrow or revoke it at once (article 11).

`grantor · grantee · may · limits · purpose · expires · brakes`

## Graph

### Link
A connection both nodes sign, with a type and what each side may see of the other. Either side can cut it. It belongs to the two people, never to a directory (article 14).

`a · b · type · grants · signatures`

### Attestation
A signed statement about another node: a flow went as agreed, a license is valid, I vouch for this person. Each is about one thing and has an end date. There is no overall score (article 12).

`issuer · subject · claim · evidence · expires`

## Exchange

### Need
What a node requires. It can have parts, so one need can ask for a ride, company and a ride home. It always has a scope and an expiry.

`for · parts · area · when · urgency · gives · scope · expires`

### Ability
What a node can do or lend, with its duty state: on, on call, or off. Duty lives in the kernel because "off duty means off" has to hold everywhere (article 2).

`kind · area · schedule · duty · terms · scope · credentials`

### Flow
A need and an ability, matched and agreed. Both sides sign it and both keep it. It carries the split of every dollar and an estimated footprint, so the doughnut can be counted.

`need · ability · from · to · terms · split · rate source · footprint · status · signatures`

## Commons

### Rule
A ring's rule, in words and in a form agents can check. It records its vote, its sim and the parent rule it sits on. A long plan is a Rule with stages, stop rules and reserves.

`ring · text · check · parent · depends on · lock · vote · sim · rollout · stages · stop rules · reserves · version · supersedes`

In a [living plan](living-plan.md) every piece is a Rule: `depends on` names the pieces upstream of it, and `lock` (open, settled or bedrock) sets the vote it takes to change it.

### Count
One number in a ring's ledger, such as rides served or care hours short this week. It never covers so few nodes that one could be picked out (article 4).

`ring · metric · period · value · covers · blur · source`

## One exchange, written out

A daughter posts a need for her mother under a mandate; a neighbor's ability answers it.

```json
{
  "type": "example.worldos.mandate",
  "grantor": "did:plc:mother",
  "grantee": "did:plc:daughter",
  "may": ["post_need", "sign_flow"],
  "limits": { "spend_per_week": "USD 40", "answer_scope": "links <= 2" },
  "purpose": "Arrange rides and company for appointments",
  "expires": "2027-12-14",
  "brakes": ["grantor can revoke at once", "spend cap"]
}
```

```json
{
  "type": "example.worldos.need",
  "author": "did:plc:daughter",
  "for": "did:plc:mother",
  "mandate": "m-7",
  "parts": [
    { "kind": "ride", "to": "@clinic", "at": "2027-01-14T13:30" },
    { "kind": "care.company", "hours": 2 },
    { "kind": "ride", "to": "@home", "at": "2027-01-14T16:00" }
  ],
  "urgency": "routine",
  "gives": ["time credits", "USD <= 40"],
  "scope": { "links": 2, "groups": ["care-co-op"] },
  "expires": "2027-01-14T12:00"
}
```

```json
{
  "type": "example.worldos.ability",
  "author": "did:plc:neighbor",
  "kind": "ride",
  "area": { "near": "Riverside", "km": 15 },
  "schedule": "Tue, Thu 12:00-18:00",
  "duty": "on",
  "terms": { "links <= 2": "free", "else": "ring rate" },
  "scope": { "links": 3 },
  "credentials": ["att:license", "att:insured"]
}
```

```json
{
  "type": "example.worldos.flow",
  "need": "need/3k2#part-1",
  "ability": "ability/9q1",
  "from": "did:plc:neighbor",
  "to": "did:plc:mother",
  "terms": "free",
  "footprint": { "co2_kg": 1.9 },
  "status": "done",
  "signatures": ["did:plc:neighbor", "did:plc:daughter via m-7"]
}
```

Places marked with `@` are shared only with matched helpers. `ride` and `care.company` are user-space kinds, defined by their domains, not by the kernel.
