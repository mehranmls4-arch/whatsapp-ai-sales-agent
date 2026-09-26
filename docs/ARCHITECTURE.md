# Architecture

## System overview

```mermaid
flowchart TD
    C[Customer on WhatsApp] -->|message| W[WhatsApp Cloud API]
    W -->|webhook POST| H[/api/webhooks/whatsapp/]
    SIM[Simulator UI\n/demo/whatsapp, /admin/simulator] -->|direct call| SAPI[/api/simulator/send/]
    H --> O[Conversation Orchestrator]
    SAPI --> O
    O --> AI[AI Sales Agent\nmock or OpenAI-compatible]
    AI -->|tool calls| T1[get_customer_profile]
    AI -->|tool calls| T2[search_products]
    AI -->|tool calls| T3[recommend_products]
    AI -->|tool calls| T4[qualify_lead]
    AI -->|tool calls| T5[update_crm]
    AI -->|tool calls| T6[create_appointment]
    AI -->|tool calls| T7[human_handoff]
    T1 & T2 & T3 & T4 & T5 & T6 & T7 --> DB[(PostgreSQL)]
    O -->|reply text| WP[WhatsApp Provider\nMock or Meta Cloud API]
    WP -->|message| C
    DB --> DASH[Admin Dashboard\n/admin/*]
```

The webhook route and the simulator route both call the **same**
`handleIncomingMessage()` orchestrator function — the only difference is where
the inbound text comes from. This is deliberate: the simulator isn't a
separate fake code path, it exercises the exact production logic.

## Conversation orchestrator loop

```mermaid
sequenceDiagram
    participant U as Customer message
    participant O as Orchestrator
    participant AI as AI Provider
    participant Tool as Agent Tool
    participant DB as PostgreSQL

    U->>O: inbound text
    O->>DB: find/create customer, conversation, lead
    O->>DB: insert inbound message
    loop up to 4 iterations
        O->>AI: decide(history, leadState, toolResultsSoFar)
        alt provider requests tool calls
            AI-->>O: [{name, input}, ...]
            O->>Tool: execute(input, {leadId, conversationId, customerId})
            Tool->>DB: read/write CRM & catalog data
            Tool-->>O: output
            O->>O: append to toolResultsSoFar
        else provider is done
            AI-->>O: assistantText
        end
    end
    O->>DB: insert agent_runs + tool_calls (observability)
    O->>DB: insert outbound message
    O->>U: send reply (Mock or Meta WhatsApp provider)
```

The loop is capped at 4 iterations per turn so a misbehaving provider can
never hang a conversation. The mock provider resolves in exactly 2 iterations
(plan, then finalize); the OpenAI provider can use more if it chains several
tool calls.

## Lead lifecycle

```mermaid
stateDiagram-v2
    [*] --> New
    New --> Contacted: first AI reply
    Contacted --> Qualified: score >= 70
    Qualified --> Proposal: products recommended
    Proposal --> Appointment: appointment requested
    Appointment --> Won: admin marks Won
    Appointment --> Lost: admin marks Lost
    Qualified --> Won: admin marks Won
    Qualified --> Lost: admin marks Lost
```

Stage only ever advances automatically — `advanceStage()` in
`src/lib/agent/stage.ts` never moves a lead backward, and `Won`/`Lost` are
**only** ever set by a human via the admin dashboard (`PATCH /api/leads/:id`).
No automation rule can close a deal or declare one lost.

## Lead scoring

Every point is attributable to a named factor (see
`src/lib/scoring/lead-score.ts`):

| Factor | Points | Condition |
|---|---|---|
| Clear product requirement | 20 | category is known |
| Budget specified | 10 | numeric budget given |
| Budget realistic | 5 | a catalog product exists at/under that budget |
| Timeline: immediate | 20 | mutually exclusive with the other timeline rows |
| Timeline: within 1 week | 15 | |
| Timeline: within 2 weeks | 12 | |
| Timeline: within 1 month | 8 | |
| Location serviceable | 10 | city is in the serviceable list |
| Appointment interest | 15 | customer asked for a call/visit/demo |
| Engagement | 10 | 3+ messages exchanged |

Max score is 100. Score bands: 0–19 cold, 20–44 warm, 45–69 hot, 70+
qualified. The weights live in `DEFAULT_SCORING_CONFIG` and are a plain
object — no hidden model, no black-box number.

## AI provider abstraction

```mermaid
flowchart LR
    O[Orchestrator] --> IF["AiProvider interface\n.decide(params)"]
    IF --> Mock[MockAiProvider\nregex extraction + rule-based plan]
    IF --> OpenAI[OpenAiProvider\nreal chat.completions + tool calling]
    Mock -.default, no API key.-> O
    OpenAI -.AI_PROVIDER=openai.-> O
```

Both providers implement the same `decide()` contract
(`src/lib/ai/types.ts`): given the conversation so far and any tool results
already gathered this turn, return either more tool calls to run or a final
reply. The orchestrator, the tool registry, the database schema, and every
CRM/appointment/handoff side effect are **provider-agnostic** — swapping
`AI_PROVIDER` never changes what a tool call actually does, only who decides
to call it.

## WhatsApp provider abstraction

The same pattern applies to message delivery
(`src/lib/whatsapp/provider.ts`): `MockWhatsAppProvider` just logs and
resolves; `MetaWhatsAppProvider` calls the real WhatsApp Cloud API
(`POST https://graph.facebook.com/v20.0/{phone_number_id}/messages`) and
verifies inbound webhook signatures with `X-Hub-Signature-256`
(`verifyMetaSignature` in `meta-provider.ts`).

## Data model

14 tables — see `src/db/schema.ts` for the authoritative definitions:

`users`, `customers`, `conversations`, `messages`, `products`, `leads`,
`lead_activities`, `appointments`, `automation_rules`, `follow_ups`,
`handoffs`, `agent_runs`, `tool_calls`, `notifications`.

`agent_runs` and `tool_calls` exist purely for AI observability — every
inbound message that reaches the AI produces one `agent_runs` row (provider,
model, latency, final response) and zero or more `tool_calls` rows (tool
name, input, output), which is what the admin dashboard's "AI observability"
panels read from.
