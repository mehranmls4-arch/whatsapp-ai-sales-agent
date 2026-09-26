# 3-Minute Demo Script

This walks through the exact flow verified against the live application (see
the Test Results section of the README for the actual command output).

**Setup:** app running (`npm run dev` or `npm start`) with `AI_PROVIDER=mock`
and `WHATSAPP_PROVIDER=mock` (the defaults) — no API keys or WhatsApp account
needed.

## 1. Open the live demo (0:00–0:15)

Go to `http://localhost:3000/demo/whatsapp` (or click **Try Live Demo** on the
landing page). No login required — this is the public portfolio surface.

## 2. Start the conversation (0:15–0:45)

Type as the customer:

> I need a 3 seater sofa.

The agent asks for budget and size in one line — it never dumps a checklist
of questions.

## 3. Give the remaining details (0:45–1:15)

> My budget is around 150k.

The agent immediately returns real, in-stock products from the catalog with
real SKUs and prices (Milano 3-Seater — PKR 145,000, Palermo 3-Seater — PKR
79,000, ...).

> I'm in Karachi and want it within two weeks.

Watch the **Lead state** panel on the right update live: `location: "Karachi"`,
`purchase_timeline: "within_2_weeks"`.

## 4. Open the lead in the CRM (1:15–1:45)

Click **Open in CRM →** in the inspector panel (or open
`/admin/leads/<id>` directly, credentials in README). Show:

- The lead score (should be 70+, labeled "qualified")
- The **Qualification factors** list — every point traces to a named reason
- The conversation transcript
- The **AI observability** panel — expand a `recommend_products` tool call to
  show the exact input and output the agent used (no hidden reasoning, just
  the tool call and its result)

## 5. Request an appointment (1:45–2:10)

Back in the simulator:

> Can someone call me tomorrow?

This creates a real row in `appointments`. Open `/admin/appointments` to show
it listed with status "pending", then click **Confirm** to advance it.

## 6. Trigger a human handoff (2:10–2:30)

> I want to speak to a human.

The agent stops replying as itself and hands off. Open `/admin/conversations`
— the conversation now shows status "handoff", and the **Agent activity** tab
shows the `human_handoff` tool call and its reason.

## 7. Show automation (2:30–2:50)

Open `/admin/automation`. Point out the documented rule that fired
(`Notify on qualified lead` → a notification), then click **Run automation
tick** with a fast-forward of 60+ minutes to demonstrate the no-response
follow-up firing without actually waiting.

## 8. Close on analytics (2:50–3:00)

Open `/admin/analytics` — pipeline funnel, product-category interest, and the
AI-vs-handoff counts, all computed from the same database the demo just wrote
to (clearly labeled as demo/seed data mixed with anything typed live).

---

### Known nuance worth mentioning if asked

The mock agent re-runs `recommend_products` on every turn once category and
budget are known, even for a turn that only adds location/timeline (it still
records those fields correctly — see the CRM update tool call — it just also
repeats the same product list rather than only acknowledging the new
details). This is a mock-provider simplification, not a CRM data bug; the
real `AI_PROVIDER=openai` path lets the model decide this more naturally.
