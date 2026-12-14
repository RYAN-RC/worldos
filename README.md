# WorldOS

An operating system for the planet: an open protocol for a society that runs on **needs and abilities**.

Every person, household, group, place and ecosystem is a node. A node publishes what it needs and what it can do, with each ability switched **on duty** or **off duty**. A need goes out, a search finds the abilities that can meet it inside the network, and the two sides sign what they agreed. The data stays with the people it belongs to. The rules and the counts are public.

There is no company in the middle and no server to seize. WorldOS is a set of records, a few dozen system calls and fifteen guarantees, written as a small library that every app, assistant, host, directory and ledger runs, the way every computer on the internet runs TCP/IP. Every copy checks every record it receives against the guarantees, and the guarantees come from a short constitution, the [first articles](CONSTITUTION.md).

> **Status: design sketch.** Nothing here runs a network yet. The documents describe the architecture; the reference kernel in [`kernel/`](kernel/) turns the guarantees into checks you can run and argue with.

## Read in this order

1. [CONSTITUTION.md](CONSTITUTION.md): the nineteen first articles every commons starts from.
2. [ARCHITECTURE.md](ARCHITECTURE.md): the layers, where data lives, the rings, the life of a need, and how rules change.
3. [docs/records.md](docs/records.md): the nine kinds of record.
4. [docs/system-calls.md](docs/system-calls.md): everything an app or agent can do, in five groups.
5. [docs/guarantees.md](docs/guarantees.md): the fifteen checks every copy of the kernel runs, each tied to an article.
6. [docs/living-plan.md](docs/living-plan.md): a new way to work on a document together. Every paragraph can be commented on, every plan point debated and changed by majority vote; a change flows downstream and remaps the outcomes; the AI builds consensus through understanding; bedrock pieces take a higher threshold to unlock.
7. [docs/governance.md](docs/governance.md): how a rule is proposed, simulated, voted, enacted and reviewed, and how power is leased.
8. [docs/open-questions.md](docs/open-questions.md): what is not decided yet.

## The reference kernel

[`kernel/`](kernel/) is TypeScript with no dependencies. It defines the records and implements each guarantee as a pure check that returns the violations it finds. The articles live in code too, and a test fails if a guarantee cites an article that doesn't exist or if this constitution and the code drift apart.

```sh
cd kernel
npm test        # Node 24+ runs the TypeScript directly
```

## The shape in one picture

```mermaid
flowchart TB
  subgraph US[User space: differs ring to ring]
    A[Apps and AI assistants] --- D[Directories and search]
    D --- S[The sim]
    S --- R[Report desk]
  end
  subgraph SC[System calls]
    I[Identity] --- G[Graph] --- X[Exchange] --- C[Commons] --- RT[Rights]
  end
  subgraph K[Kernel: records and guarantees]
    N[Held by the nodes: Node, Mandate, Link, Attestation, Need, Ability, Flow]
    P[Held in common, in public: Rule, Count]
  end
  subgraph B[Built on]
    B1[DIDs and passkeys] --- B2[Signed repositories] --- B3[MLS group encryption] --- B4[Transparency log]
  end
  US --> SC --> K --> B
```

## Contributing

This repository is the first [living plan](docs/living-plan.md). Until the living-plan app exists, open an issue per piece, named by its file and heading, for any article you would add, cut or rewrite, and for anywhere the design would break in your town. Proposals that change a guarantee should say which article they serve and add a test to the kernel.

## License

Code: [Apache-2.0](LICENSE). Documents: [CC BY 4.0](LICENSE-docs).

---

AI collaboration, marked as such: WorldOS and its design calls are RyMer's. These documents and the reference kernel were written up with Claude, an AI model. The public introduction is at [makecapitalismbehave.com/worldos](https://makecapitalismbehave.com/worldos).
