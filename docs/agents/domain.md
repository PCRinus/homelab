# Domain Docs

How agents (and people) should use this repo's domain documentation before changing anything.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root: the project's vocabulary (Server, VPS, NAS, Stack, Reconcile, …).
- **`docs/adr/`**: read the ADRs that touch the area you're about to work in.

The repo has a single context, so there's no `GLOSSARY-MAP.md`. Service-specific how-tos stay next to their stack (`media-server/README.md`, `vps/README.md`, `cloudflare-tunnel/README.md`); longer plans live in `specs/`.

## File structure

```
/
├── GLOSSARY.md
├── AGENTS.md                  ← agent instructions (CLAUDE.md imports it)
├── docs/
│   ├── adr/
│   │   └── 0002-connect-server-through-usb-network-adapter.md
│   └── agents/
│       └── domain.md          ← this file
├── specs/                     ← implementation plans and runbooks
└── <stack>/README.md          ← per-stack setup and operations
```

## Use the glossary's vocabulary

When your output names a domain concept (a commit message, a PR title, a doc), use the term as `GLOSSARY.md` defines it, and don't drift to the synonyms it lists under _Avoid_. If you need a term that isn't there yet, add it in the same change: keep it to one or two sentences, saying what the thing *is*, with no implementation details.

## Writing ADRs

ADRs live in `docs/adr/` as `NNNN-slug.md`, numbered sequentially. Write one only when a decision is all three of:

1. **Hard to reverse, or easy to undo by mistake**: someone could "fix" it without knowing why it's there.
2. **Surprising without context**: a reader of the config would ask "why on earth is it like this?"
3. **The result of a real trade-off**: there were genuine alternatives.

Format: a `# Title` and one to three short paragraphs saying the context, the decision and why. Add `## Considered Options` and `## Consequences` only when they carry something worth remembering. When a decision changes, write a new ADR, list the old approach under its Considered Options, and delete the old one; git keeps the history.

## Flag ADR conflicts

If a change contradicts an existing ADR, say so explicitly instead of silently overriding it:

> _Contradicts ADR-0002 (Server on a USB network adapter), but worth reopening because the switch was the faulty part…_
