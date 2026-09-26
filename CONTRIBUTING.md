# Contributing

This started as a solo portfolio project, but it's structured like a normal
open-source repo so it's easy to extend or fork.

## Getting set up

See the "Installation" section of [README.md](./README.md) — it covers
Postgres setup, `.env`, migrations, and seeding.

## Workflow

1. Fork or branch from `main`.
2. Make your change.
3. Before opening a PR, run all four checks locally:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
4. If you touch the database schema, run `npm run db:generate` to create a
   migration and commit the generated SQL file under `drizzle/` alongside
   your schema change.
5. If you touch agent behavior (tools, scoring, extraction), add or update a
   test in `tests/` — most of this logic is designed to be pure-function
   testable without a live database.

## Code layout

- `src/lib/agent/` — orchestrator, tools, extraction, CRM stage machine
- `src/lib/ai/` — AI provider abstraction (mock + OpenAI-compatible)
- `src/lib/whatsapp/` — WhatsApp provider abstraction (mock + Meta Cloud API)
- `src/lib/catalog/` — product search & recommendation
- `src/lib/scoring/` — lead qualification scoring
- `src/lib/automation/` — rules engine + follow-up scheduler
- `src/db/schema.ts` — the entire database schema, one file
- `src/app/api/` — route handlers
- `src/app/admin/` — the CRM dashboard
- `src/app/demo/whatsapp/` — the public simulator

## Reporting issues

Open a GitHub issue with steps to reproduce. If it's about the AI agent's
behavior, include whether you were running `AI_PROVIDER=mock` or `openai` —
the two providers behave differently by design.
