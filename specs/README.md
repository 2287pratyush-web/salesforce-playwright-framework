# Test plans

Plans in plain English, one file per feature. The Playwright planner agent drafts them from the real page; a person reviews them before any code is written.

Each plan has a **Review** table: which scenarios become UI tests, which are checked another way, and why. Anything the agent only assumed is marked `NOT VERIFIED`.

| Plan | Tests made from it |
|---|---|
| [create-lead.md](create-lead.md) | `tests/logged-in/lead-create.spec.ts` (scenario 1.4) |
