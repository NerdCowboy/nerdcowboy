# Memory bank

Persistent context for agents across sessions. Read all files at the start of a task; update `activeContext.md` and `progress.md` at the end of meaningful work.

| File                | Contents                                      | Changes              |
| ------------------- | --------------------------------------------- | -------------------- |
| `projectbrief.md`   | What the site is, who it's for, goals         | Rarely               |
| `techContext.md`    | Stack, tooling, environments, constraints     | When deps move       |
| `systemPatterns.md` | Architecture and recurring code patterns      | When patterns change |
| `activeContext.md`  | Current focus, open threads, recent decisions | Every session        |
| `progress.md`       | What's done, what's left, known issues        | Every session        |

Decisions with lasting consequences belong in `docs/adr/`, not here. Link to them instead of restating.
