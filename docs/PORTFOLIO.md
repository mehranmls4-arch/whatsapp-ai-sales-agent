# Portfolio Notes

### One-line description

An AI sales agent that runs real WhatsApp sales conversations for a fictional
furniture retailer — qualifying leads, recommending real catalog products,
and updating a built-in CRM — built to demonstrate applied AI-agent
engineering, not just a chatbot demo.

### 30-second explanation

NovaHome is a fictional furniture company. This project builds the backend a
real business would need to sell through WhatsApp with AI: a conversation
manager, an AI agent that calls seven distinct tools (search, recommend,
qualify, update CRM, book an appointment, hand off to a human), a documented
lead-scoring formula, and an admin dashboard to run the business from. It
works with zero API keys via a deterministic mock AI provider, and swaps to a
real OpenAI-compatible model with one environment variable.

### Technical explanation

- **Orchestration**: a single conversation-manager function
  (`handleIncomingMessage`) is called identically by the real WhatsApp
  webhook and the public demo simulator — no separate "fake" code path.
- **Tool-calling agent**: 7 tools with Zod-validated inputs, executed against
  a real PostgreSQL database via Drizzle ORM; the AI provider layer is an
  interface (`AiProvider.decide()`) implemented twice — a rule-based/regex
  mock provider (fully deterministic, used in tests) and a real OpenAI
  function-calling provider behind the same contract.
- **Observability**: every agent turn is logged to `agent_runs` and every
  tool invocation to `tool_calls` (input, output, latency, provider/model) —
  visible in the admin dashboard, with no hidden chain-of-thought exposed.
- **Deterministic business logic**: lead scoring and product ranking are
  plain, testable functions with named, documented weights — not another LLM
  call wearing a trench coat.
- **WhatsApp integration**: a provider interface with a Meta Cloud API
  implementation (webhook signature verification via HMAC-SHA256, the
  documented send-message request shape) and a mock implementation for local
  development.

### Business explanation

A furniture retailer's sales team spends hours a day answering the same
WhatsApp questions — sizes, prices, delivery timing — one thread at a time.
This agent handles that first conversation automatically: it asks the right
qualifying questions, shows only real, in-stock products at the customer's
actual budget, and logs a scored lead with full context before a human ever
gets involved — stepping aside immediately when a human is actually needed
(frustration, negotiation, an unusual request).

### Skills demonstrated

- AI agents & tool calling (OpenAI-compatible function calling, a 7-tool
  registry, a bounded multi-step tool loop)
- Structured outputs & schema validation (Zod end to end: lead state, tool
  inputs, webhook payloads)
- Conversational AI design (progressive slot-filling, one question at a time)
- Provider abstraction (swappable AI backend, swappable messaging backend)
- WhatsApp Business Cloud API architecture (webhook verification, HMAC
  signature checking, the Graph API send-message contract)
- Relational database design (14 tables, indexes, foreign keys, Drizzle ORM,
  migrations)
- Full-stack TypeScript (Next.js App Router, server components, API routes,
  middleware/proxy-based auth)
- Automation/rules-engine design (trigger → action, configurable, auditable)
- Testing (47 Vitest unit tests covering scoring, extraction, ranking,
  validation — all pure-function testable without a live database)
- Honest scoping: a documented mock mode, clearly labeled AI-generated
  content, and clearly stated limitations rather than overclaiming
  production-readiness.

This is not claimed as a finished commercial product — see the README
"Limitations" section for what a real deployment would still need
(persistent job scheduling instead of a manual "tick", session-based admin
auth instead of Basic Auth, rate limiting, and live testing against a real
WhatsApp Business account and a real OpenAI API key, neither of which was
available in the build environment).
