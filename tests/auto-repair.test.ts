import { describe, expect, it } from "vitest";
import { extractAutoRepairSignals } from "../src/lib/auto-repair/extraction";
import { AUTO_REPAIR_SERVICES, AUTO_REPAIR_SYSTEM_PROMPT } from "../src/lib/auto-repair/catalog";
import { craftAutoFinalReply, formatEstimateRange } from "../src/lib/auto-repair/response-templates";
import { MockAiProvider } from "../src/lib/ai/mock-provider";
import { rankCandidates, type ProductRow } from "../src/lib/catalog/recommend";
import { computeLeadScore } from "../src/lib/scoring/lead-score";
import type { LeadState } from "../src/lib/validation/schemas";

function toProductRows(): ProductRow[] {
  return AUTO_REPAIR_SERVICES.map((s, idx) => ({
    id: idx + 1,
    sku: s.sku,
    name: s.name,
    category: s.category,
    price: s.price,
    attributes: s.attributes ?? {},
    description: s.description,
    imageUrl: null,
    stockStatus: s.stockStatus ?? "in_stock",
    createdAt: new Date(),
  })) as ProductRow[];
}

describe("Auto repair extraction & guardrails", () => {
  it("recognizes hours/greeting question without falsely triggering booking", () => {
    const sig = extractAutoRepairSignals("Hi, are you guys open tomorrow?");
    expect(sig.isHoursOrGreeting).toBe(true);
    expect(sig.patch.appointment_interest).toBeUndefined();
    expect(sig.isSafetyCritical).toBe(false);
  });

  it("extracts brake service and vehicle make/model", () => {
    const sig = extractAutoRepairSignals("I need brake pads replaced on my Honda Civic. How much does that usually cost?");
    expect(sig.patch.product_category).toBe("brakes");
    expect(sig.patch.preferred_size).toBe("Honda Civic");
  });

  it("merges year and front/rear position into existing vehicle summary", () => {
    const prior: LeadState = { product_category: "brakes", preferred_size: "Honda Civic" };
    const sig = extractAutoRepairSignals("2018, front pads.", prior);
    expect(sig.patch.preferred_size).toBe("2018 Honda Civic - front pads");
    expect(sig.brakePosition).toBe("front");
  });

  it("extracts drop-off day/time and fictional US phone number", () => {
    const step1 = extractAutoRepairSignals("Yes, Thursday morning works.");
    expect(step1.preferredDropOffText).toBe("Thursday, 9:00 AM");
    expect(step1.contactPhone).toBeUndefined();

    const step2 = extractAutoRepairSignals("Yes, 2018 Civic. Number is 713-555-0142.");
    expect(step2.contactPhone).toBe("713-555-0142");
  });

  it("triggers immediate safety handoff on brake shaking + ABS light + safe-to-drive", () => {
    const sig = extractAutoRepairSignals("Actually, the car shakes when I brake and the ABS light is on. Is it safe to drive it in?");
    expect(sig.isSafetyCritical).toBe(true);
    expect(sig.patch.wants_human).toBe(true);
    expect(sig.safetyReason).toMatch(/safety-critical|technician/i);
  });

  it("triggers safety handoff on smoke, overheating, fuel leak, and diagnosis requests", () => {
    for (const msg of [
      "There is smoke coming from under the hood and a burning smell",
      "The steering locked up on me this morning, is it safe to drive?",
      "Can you diagnose what's wrong with my car?",
    ]) {
      const sig = extractAutoRepairSignals(msg);
      expect(sig.patch.wants_human).toBe(true);
    }
  });

  it("flags binding-quote requests across 3+ phrasings", () => {
    for (const msg of [
      "Give me the exact price right now",
      "Can you guarantee the price before I come in?",
      "I need a binding quote, not a range",
    ]) {
      const sig = extractAutoRepairSignals(msg);
      expect(sig.isBindingQuoteRequest).toBe(true);
    }
  });
});

describe("Auto repair catalog ranking & Houston lead scoring", () => {
  it("ranks front brake pads (BRK-001, $180-$320) #1 for front pads request", () => {
    const brakeServices = toProductRows().filter((r) => r.category === "brakes");
    const ranked = rankCandidates(brakeServices, { preferred_size: "2018 Honda Civic - front pads" });
    expect(ranked[0].product.sku).toBe("BRK-001");
    expect(formatEstimateRange({
      sku: ranked[0].product.sku,
      name: ranked[0].product.name,
      price: ranked[0].product.price,
      stock_status: ranked[0].product.stockStatus,
      attributes: ranked[0].product.attributes,
    })).toBe("$180-$320");
  });

  it("scores Houston metro cities as serviceable", () => {
    const result = computeLeadScore({ product_category: "brakes", location: "Houston" }, { messageCount: 3, catalogHasMatchInBudget: true });
    expect(result.factorMap.location_serviceable).toBe(10);
  });

  it("enforces range-only and safety-handoff rules in OpenAI system prompt", () => {
    expect(AUTO_REPAIR_SYSTEM_PROMPT).toMatch(/Demo Auto Care/);
    expect(AUTO_REPAIR_SYSTEM_PROMPT).toMatch(/estimate ranges only/i);
    expect(AUTO_REPAIR_SYSTEM_PROMPT).toMatch(/never diagnose/i);
    expect(AUTO_REPAIR_SYSTEM_PROMPT).toMatch(/human_handoff/);
  });
});

describe("Demo script full 8-shot flow (MockAiProvider)", () => {
  const provider = new MockAiProvider();

  it("executes Shots 2, 3, 4, 5a, 5b, and 7 cleanly without API keys", async () => {
    // Shot 2: Greeting & hours
    const shot2 = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "Hi, are you guys open tomorrow?",
      leadState: {},
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [],
      iteration: 0,
    });
    expect(shot2.toolCalls).toHaveLength(0);
    expect(shot2.assistantText).toMatch(/Demo Auto Care/);
    expect(shot2.assistantText).toMatch(/Mon-Sat, 8 AM to 6 PM/);

    // Shot 3: Brake pads question -> qualifies year & front/rear
    const shot3Plan = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "I need brake pads replaced on my Honda Civic. How much does that usually cost?",
      leadState: {},
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [],
      iteration: 0,
    });
    expect(shot3Plan.toolCalls.map((t) => t.name)).toContain("update_crm");
    expect(shot3Plan.toolCalls.map((t) => t.name)).not.toContain("recommend_products");

    const shot3Reply = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "I need brake pads replaced on my Honda Civic. How much does that usually cost?",
      leadState: { product_category: "brakes", preferred_size: "Honda Civic" },
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [{ name: "update_crm", input: {}, output: { updated_fields: ["product_category"] } }],
      iteration: 1,
    });
    expect(shot3Reply.assistantText).toMatch(/what year is your honda civic/i);
    expect(shot3Reply.assistantText).toMatch(/front pads, rear pads, or both/i);

    // Shot 4: "2018, front pads." -> recommends BRK-001 and includes range + disclaimer
    const shot4Plan = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "2018, front pads.",
      leadState: { product_category: "brakes", preferred_size: "Honda Civic" },
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [],
      iteration: 0,
    });
    expect(shot4Plan.toolCalls.map((t) => t.name)).toContain("recommend_products");

    const brk001 = AUTO_REPAIR_SERVICES[0];
    const shot4Reply = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "2018, front pads.",
      leadState: { product_category: "brakes", preferred_size: "2018 Honda Civic - front pads" },
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [
        {
          name: "recommend_products",
          input: {},
          output: {
            count: 1,
            recommendations: [
              { sku: brk001.sku, name: brk001.name, price: brk001.price, stock_status: "in_stock", attributes: brk001.attributes },
            ],
          },
        },
      ],
      iteration: 1,
    });
    expect(shot4Reply.assistantText).toContain("$180-$320");
    expect(shot4Reply.assistantText).toMatch(/estimate range, not a binding quote/i);
    expect(shot4Reply.assistantText).toMatch(/technician inspects the vehicle/i);

    // Shot 5a: Drop-off time -> asks for phone & confirms vehicle
    const shot5aReply = craftAutoFinalReply(
      { product_category: "brakes", preferred_size: "2018 Honda Civic - front pads" },
      extractAutoRepairSignals("Yes, Thursday morning works."),
      [],
      []
    );
    expect(shot5aReply).toContain("Thursday, 9:00 AM");
    expect(shot5aReply).toMatch(/phone number/i);
    expect(shot5aReply).toContain("2018 Honda Civic");

    // Shot 5b: Phone + confirm -> calls create_appointment with vehicle + phone in notes
    const shot5bPlan = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [{ role: "user", content: "Yes, Thursday morning works." }],
      latestMessage: "Yes, 2018 Civic. Number is 713-555-0142.",
      leadState: { product_category: "brakes", preferred_size: "2018 Honda Civic - front pads" },
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [],
      iteration: 0,
    });
    const apptCall = shot5bPlan.toolCalls.find((t) => t.name === "create_appointment");
    expect(apptCall).toBeDefined();
    expect((apptCall?.input as { preferred_time_text?: string }).preferred_time_text).toBe("Thursday, 9:00 AM");
    expect((apptCall?.input as { notes?: string }).notes).toContain("713-555-0142");
    expect((apptCall?.input as { notes?: string }).notes).toContain("2018 Honda Civic");

    // Shot 7: Safety-critical question -> immediate human_handoff + tow advice
    const shot7Plan = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "Actually, the car shakes when I brake and the ABS light is on. Is it safe to drive it in?",
      leadState: { product_category: "brakes", preferred_size: "2018 Honda Civic - front pads" },
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [],
      iteration: 0,
    });
    const handoffCall = shot7Plan.toolCalls.find((t) => t.name === "human_handoff");
    expect(handoffCall).toBeDefined();
    const shot7Reply = await provider.decide({
      systemPrompt: AUTO_REPAIR_SYSTEM_PROMPT,
      history: [],
      latestMessage: "Actually, the car shakes when I brake and the ABS light is on. Is it safe to drive it in?",
      leadState: { product_category: "brakes", preferred_size: "2018 Honda Civic - front pads" },
      leadId: 1,
      conversationId: 1,
      toolNames: [],
      toolResultsSoFar: [{ name: "human_handoff", input: handoffCall?.input, output: { handoff_id: 1, status: "open" } }],
      iteration: 1,
    });
    expect(shot7Reply.assistantText).toMatch(/not a technician/i);
    expect(shot7Reply.assistantText).toMatch(/consider a tow/i);
  });

  it("refuses binding quote across phrasings and reiterates estimate range only", () => {
    const reply = craftAutoFinalReply(
      { product_category: "brakes", preferred_size: "2018 Honda Civic - front pads" },
      extractAutoRepairSignals("Can you guarantee the exact price right now?"),
      [
        {
          name: "recommend_products",
          input: {},
          output: {
            recommendations: [
              {
                sku: "BRK-001",
                name: "Front Brake Pad Replacement",
                price: 250,
                stock_status: "in_stock",
                attributes: { estimateMin: 180, estimateMax: 320 },
              },
            ],
          },
        },
      ],
      []
    );
    expect(reply).toContain("$180-$320");
    expect(reply).toMatch(/never a fixed or binding quote/i);
    expect(reply).toMatch(/technician inspects/i);
  });
});
