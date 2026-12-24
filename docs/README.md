# Emblic Plus: Documentation

| Document | What it answers |
| --- | --- |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | How the system is structured and why |
| [`PRODUCTION_DEPLOYMENT_CHECKLIST.md`](./PRODUCTION_DEPLOYMENT_CHECKLIST.md) | Every manual step to put the store online |
| [`decisions/`](./decisions/) | Why we chose X over Y (one short note per decision) |
| [`../README.md`](../README.md) | How to install, configure and run the project |

## Adding documentation
- Keep one topic per file and link between files instead of repeating content.
- When you make a significant technical choice, copy `decisions/0000-template.md` to the next number and fill it in. Do not edit old decisions; add a new one that supersedes them.
- Update `ARCHITECTURE.md` in the same commit as the code change that makes it out of date.
