# NovaHome — WhatsApp AI Sales Agent

An AI sales agent that runs real WhatsApp sales conversations for **NovaHome**,
a fictional home-furniture retailer: it understands what a customer wants,
recommends real catalog products, qualifies the lead against a documented
scoring rubric, updates a built-in CRM, books appointments, and hands off to
a human when that's the right call.

**Live in this repo, no API keys required:** a fully deterministic mock AI
provider and a mock WhatsApp provider mean the whole system runs and is
demoable out of the box. Point `AI_PROVIDER` at OpenAI and `WHATSAPP_PROVIDER`
at Meta's Cloud API to go live with real credentials — the business logic
(tools, CRM, scoring) doesn't change either way.

> This is the second flagship project in a two-project AI engineering
> portfolio (the first is an AI Customer Support Agent). Where that project
> is about answering questions, this one is about **driving a sales
> conversation to a qualified, CRM-tracked outcome.**

---

## Table of contents

- [Overview](#overview)
- [Problem](#problem)
- [Solution](#solution)
- [Features](#features)
- [Architecture](#architecture)
- [AI Agent Flow](#ai-agent-flow)
- [WhatsApp Integration](#whatsapp-integration)
- [Lead Qualification](#lead-qualification)
- [Product Recommendation](#product-recommendation)
- [CRM](#crm)
- [Automation](#automation)
- [Demo Mode](#demo-mode)
- [Real WhatsApp Setup](#real-whatsapp-setup)
- [AI Provider Setup](#ai-provider-setup)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Testing](#testing)
- [Security](#security)
- [Limitations](#limitations)
- [Future Improvements](#future-improvements)
- [Project Structure](#project-structure)
- [Demo](#demo)
- [License](#license)

## Overview

```mermaid
flowchart LR
    A[WhatsApp customer] --> B[AI Sales Agent]
    B --> C[Real product catalog]
    B --> D[Lead scoring]
    B --> E[Built-in CRM]
    B --> F[Appointments]
    B --> G[Human handoff]
```

## Problem

Furniture buyers ask the same questions on WhatsApp all day — sizes, prices,
delivery timelines. A sales team either answers manually, one thread at a
time, or a generic chatbot gives vague replies and the lead goes cold.

## Solution

A WhatsApp-native AI sales agent that has a real, progressive conversation;
searches the actual product catalog instead of guessing; scores the lead
against a transparent, documented rubric; and escalates to a human at exactly
the moments that call for one.

## Features

- **AI Sales Agent** — progressive slot-filling (category → budget → size →
  location → timeline), one question at a time
- **7-tool agent**: `get_customer_profile`, `search_products`,
  `recommend_products`, `qualify_lead`, `update_crm`, `create_appointment`,
  `human_handoff`
- **Lead qualification** with a fully documented, weighted scoring formula
  (no black-box number)
- **Product search & recommendation** grounded in a real Postgres catalog —
  the AI can only discuss what a tool actually returned
- **Built-in CRM**: customers, leads, conversations, activity log, pipeline
  stages (New → Contacted → Qualified → Proposal → Appointment → Won/Lost)
- **Appointments** with status tracking (pending/confirmed/completed/cancelled)
- **Human handoff** with a logged reason, visible in the dashboard
- **Automation rules engine** (trigger → action, toggleable, auditable) plus
  a demo-mode "advance the clock" control for follow-ups
- **AI observability**: every agent turn and every tool call (input, output,
  latency, provider/model) is logged and viewable — no hidden chain-of-thought
- **Admin dashboard**: overview, leads (searchable/filterable), an inbox-style
  conversations view, product catalog, appointments, automation rules, and
  analytics
- **Public live demo** at `/demo/whatsapp` — no login needed
- **Mock mode for everything** — AI, WhatsApp, or both — so the whole system
  runs with zero external credentials
- **47 automated tests** covering scoring, extraction, ranking, and schema
  validation

## Architecture

```mermaid
flowchart TD
    C[Customer] --> W[WhatsApp Cloud API]
    W --> H[/api/webhooks/whatsapp]
    SIM[/demo/whatsapp simulator] --> SAPI[/api/simulator/send]
    H --> O[Conversation Orchestrator]
    SAPI --> O
    O --> AI[AI Sales Agent]
    AI --> Tools[7 Agent Tools]
    Tools --> DB[(PostgreSQL)]
    O --> WP[WhatsApp Provider]
    WP --> C
    DB --> Dash[Admin Dashboard]
```

Full diagrams (sequence flow, lead lifecycle, scoring table, provider
abstractions, data model) are in **[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)**.

## AI Agent Flow

1. Inbound message arrives (webhook or simulator) → orchestrator finds/creates
   the customer, conversation, and lead.
2. The AI provider's `decide()` is called with the conversation history and
   current lead state; it returns tool calls, a final reply, or both across
   up to 4 bounded iterations.
3. Each tool call is Zod-validated, executed against Postgres, and logged.
4. The final reply is persisted and sent through the active WhatsApp provider.

The **mock provider** (default, zero API keys) does this with plain regex
extraction and a rule-based decision tree — deterministic enough to unit
test. The **OpenAI provider** does the same job with real function calling
against any OpenAI-compatible endpoint (`OPENAI_BASE_URL`).

## WhatsApp Integration

`src/lib/whatsapp/` defines a `WhatsAppProvider` interface with two
implementations:

- **`MockWhatsAppProvider`** — no network call; logs and resolves. Used for
  local development and the public demo.
- **`MetaWhatsAppProvider`** — calls the real WhatsApp Cloud API
  (`POST /v20.0/{phone_number_id}/messages`) and verifies inbound webhook
  signatures with HMAC-SHA256 (`X-Hub-Signature-256`).

**Status: implemented, not live-tested.** The Meta adapter follows the
documented Cloud API contract exactly, but this build environment had no
WhatsApp Business account or outbound access to `graph.facebook.com` to test
against — see [Limitations](#limitations).

## Lead Qualification

Every point is traceable to a named, documented factor
(`src/lib/scoring/lead-score.ts`):

| Factor | Points |
|---|---|
| Clear product requirement | 20 |
| Budget specified | 10 |
| Budget realistic (catalog match exists) | 5 |
| Timeline: immediate / 1wk / 2wk / 1mo | 20 / 15 / 12 / 8 |
| Location serviceable | 10 |
| Appointment interest | 15 |
| Engagement (3+ messages) | 10 |

Max score 100. Bands: 0–19 cold, 20–44 warm, 45–69 hot, 70+ qualified. The
weights are a plain config object — change them without touching the
algorithm.

## Product Recommendation

`recommend_products` ranks real catalog rows by: in-stock status (+30),
within-budget fit (+30, scaled by value), and preferred-size match (+25). The
ranking is a pure, unit-tested function (`rankCandidates` in
`src/lib/catalog/recommend.ts`) — the LLM explains the results in natural
language but never alters the ordering or invents a product, price, or stock
status that wasn't actually returned.

## CRM

14-table Postgres schema (Drizzle ORM): `customers`, `conversations`,
`messages`, `leads`, `lead_activities`, `products`, `appointments`,
`automation_rules`, `follow_ups`, `handoffs`, `agent_runs`, `tool_calls`,
`notifications`, `users`. Pipeline stage only ever advances automatically —
**Won/Lost are always a human decision**, made from the lead detail page.

## Automation

A small, transparent rules engine (`src/lib/automation/engine.ts`) reads
`automation_rules` rows and applies documented actions:

| Trigger | Action |
|---|---|
| `lead_qualified` | notify_human |
| `high_value_lead` (score ≥ 85) | notify_human |
| `appointment_requested` | notify_human |
| `human_requested` | notify_human |
| `no_response` (60 min quiet) | schedule_follow_up |
| `product_inquiry` | update_stage |

For the demo, `/admin/automation` has a "simulate time passing" control that
fast-forwards the clock so follow-ups can be shown firing without waiting.

## Demo Mode

Default configuration (`AI_PROVIDER=mock`, `WHATSAPP_PROVIDER=mock`). Nothing
to configure — see [Installation](#installation).

## Real WhatsApp Setup

1. Create a Meta developer app with the WhatsApp product enabled, and a test
   or production WhatsApp Business number.
2. Set in `.env`:
   ```
   WHATSAPP_PROVIDER=meta
   WHATSAPP_ACCESS_TOKEN=<your access token>
   WHATSAPP_PHONE_NUMBER_ID=<your phone number id>
   WHATSAPP_APP_SECRET=<your app secret>
   WHATSAPP_VERIFY_TOKEN=<a token you choose>
   ```
3. In the Meta app dashboard, set the webhook URL to
   `https://<your-domain>/api/webhooks/whatsapp` and the verify token to the
   same `WHATSAPP_VERIFY_TOKEN` value.
4. Meta will call `GET /api/webhooks/whatsapp` to verify, then
   `POST /api/webhooks/whatsapp` for every inbound message.

This adapter has not been exercised against a live WhatsApp Business account
in this build — see [Limitations](#limitations).

## AI Provider Setup

```
AI_PROVIDER=openai
OPENAI_API_KEY=<your key>
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

`OPENAI_BASE_URL` means any OpenAI-compatible endpoint works (Azure OpenAI,
a local vLLM server, etc.) with no code changes. This path has been
type-checked and code-reviewed but not exercised against a live API key in
this build environment — see [Limitations](#limitations).

## Installation

Requires Node.js 20+ and a local PostgreSQL server.

```bash
git clone <your-fork-url> whatsapp-ai-sales-agent
cd whatsapp-ai-sales-agent
npm install

# 1. Create the database (adjust to your local Postgres setup)
createdb novahome

# 2. Configure environment
cp .env.example .env
# edit DATABASE_URL if needed — defaults assume postgres/postgres on localhost

# 3. Run migrations and seed demo data
npm run db:migrate
npm run db:seed

# 4. Run it
npm run dev
```

Then open:
- `http://localhost:3000` — landing page
- `http://localhost:3000/demo/whatsapp` — public live demo
- `http://localhost:3000/admin` — CRM dashboard (Basic Auth: see `.env`'s
  `ADMIN_USERNAME` / `ADMIN_PASSWORD`)

## Environment Variables

See [`.env.example`](./.env.example) for the full, current list with
inline comments. Summary:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `AI_PROVIDER` | `mock` or `openai` |
| `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_BASE_URL` | used when `AI_PROVIDER=openai` |
| `WHATSAPP_PROVIDER` | `mock` or `meta` |
| `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | used when `WHATSAPP_PROVIDER=meta` |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | HTTP Basic Auth for `/admin/*` |

## Database Setup

Schema lives entirely in `src/db/schema.ts` (Drizzle ORM). Common commands:

```bash
npm run db:generate   # generate a SQL migration from schema.ts changes
npm run db:migrate    # apply migrations to DATABASE_URL
npm run db:seed       # (re)seed 23 products, 6 automation rules, 5 demo leads
npm run db:studio     # open Drizzle Studio to browse data
```

**Why Drizzle instead of Prisma:** Prisma's CLI downloads a native query-engine
binary from `binaries.prisma.sh` on install; that domain was unreachable in
this build's sandboxed network, so migrations couldn't run. Drizzle talks to
Postgres through the plain `pg` driver with no native binary to fetch —
lighter, and it avoids that class of environment-dependent failure entirely.

## Testing

```bash
npm test          # run once
npm run test:watch
```

47 tests across 6 files, covering lead scoring, regex-based lead extraction,
product ranking, response templates, CRM stage transitions, and Zod schema
validation (including a realistic Meta webhook payload). All of this is
pure-function testable — no live database needed for the test suite itself.

## Security

Implemented:
- Environment variables for all secrets; nothing hard-coded
- `.env` git-ignored; `.env.example` has no real values
- Zod validation on every tool input and the inbound webhook payload
- HMAC-SHA256 webhook signature verification for the Meta provider
- HTTP Basic Auth (`src/proxy.ts`) in front of `/admin/*` and the internal
  CRM APIs (`/api/leads`, `/api/products`, `/api/appointments`,
  `/api/automation`, `/api/handoffs`, `/api/conversations`)
- Basic prompt-injection posture: the AI can only act through typed,
  Zod-validated tools against a fixed set of database operations — it has no
  way to execute arbitrary code or queries regardless of what a customer
  message contains

Deliberately **not** protected — by design, for portfolio purposes:
- `/`, `/demo/whatsapp`, and their supporting APIs (`/api/customers`,
  `/api/simulator/*`) are public so a recruiter or client can try the agent
  without a login. This is fictional NovaHome demo data only. A production
  deployment would put this behind its own auth or a separate demo dataset.

Not implemented (future work):
- Session-based auth / per-user roles (Basic Auth is single shared credential)
- Rate limiting on public endpoints
- Audit logging of admin actions beyond the existing lead-activity trail

## Limitations

- **WhatsApp Cloud API adapter is unverified against a live account** — no
  WhatsApp Business number or outbound network access to `graph.facebook.com`
  in this build environment. The code follows Meta's documented contract but
  should be tested against a real account before production use.
- **OpenAI provider is unverified against a live API key** — implemented and
  type-checked, not exercised end-to-end (no key available/used in this
  build). The mock provider is what's actually been run thousands of times.
- **Follow-up scheduling is a manual "tick", not a job queue** — the
  `/api/automation/run` endpoint (and the dashboard button) simulates time
  passing; a production deployment would use a real scheduler (cron, a queue
  worker) instead of an admin-triggered tick.
- **Admin auth is HTTP Basic Auth**, not a session/role system — fine for a
  demo or a small internal team, not for multi-admin production use.
- **The mock AI provider can repeat a product recommendation** on a turn that
  only adds new location/timeline info rather than only acknowledging it (the
  CRM data is still captured correctly — see `docs/DEMO.md` for detail).
- Appointment scheduling has no calendar integration — it stores a
  free-text preferred time, not a calendar slot.

## Future Improvements

- Real job queue for follow-ups and other delayed automation
- Session-based multi-admin authentication with roles
- Calendar integration for appointments (Google Calendar / Outlook)
- RAG over a larger, unstructured product catalog (current catalog is small
  enough that direct SQL filtering is the right tool for the job)
- Multi-language support for the agent (Urdu/Roman Urdu customers)
- Outbound campaign tooling (bulk follow-ups, segmented broadcasts)

## Project Structure

```
src/
  app/
    admin/            # CRM dashboard pages
    demo/whatsapp/     # public live demo
    api/               # route handlers (webhook, CRM, simulator)
  components/          # shared UI + dashboard components
  db/                  # Drizzle schema + client
  lib/
    agent/             # orchestrator, tools, extraction, stage machine
    ai/                # AI provider abstraction (mock + OpenAI)
    whatsapp/          # WhatsApp provider abstraction (mock + Meta)
    catalog/           # product search & recommendation
    scoring/           # lead qualification
    automation/        # rules engine + follow-up tick
    validation/        # Zod schemas
  proxy.ts             # HTTP Basic Auth (Next.js 16 middleware/proxy)
scripts/seed.ts         # demo data seeding
tests/                  # Vitest suite
docs/                   # architecture, demo script, portfolio notes
drizzle/                # generated SQL migrations
```

## Demo

See **[docs/DEMO.md](./docs/DEMO.md)** for a full 3-minute walkthrough script,
and **[docs/PORTFOLIO.md](./docs/PORTFOLIO.md)** for the portfolio-facing
summary of what this project demonstrates.

## License

MIT — see [LICENSE](./LICENSE).
