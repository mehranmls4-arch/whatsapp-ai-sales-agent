import { describe, expect, it } from "vitest";
import { extractLeadSignals, mergeLeadState } from "../src/lib/agent/extraction";

describe("extractLeadSignals", () => {
  it("extracts category, size, and budget from a natural sentence", () => {
    const { patch, matchedSignals } = extractLeadSignals("I need a 3 seater sofa under 150k");
    expect(patch.product_category).toBe("sofa");
    expect(patch.preferred_size).toBe("3-seater");
    expect(patch.budget_max).toBe(150000);
    expect(matchedSignals).toContain("intent:purchase");
  });

  it("parses lac/lakh style budgets", () => {
    const { patch } = extractLeadSignals("budget is around 1.5 lac");
    expect(patch.budget_max).toBe(150000);
  });

  it("parses a plain numeric budget with comma separators", () => {
    const { patch } = extractLeadSignals("my budget is PKR 200,000");
    expect(patch.budget_max).toBe(200000);
  });

  it("detects an immediate timeline from urgency language", () => {
    const { patch } = extractLeadSignals("I need it ASAP");
    expect(patch.purchase_timeline).toBe("immediate");
  });

  it("detects a within-2-weeks timeline", () => {
    const { patch } = extractLeadSignals("within 2 weeks would be ideal");
    expect(patch.purchase_timeline).toBe("within_2_weeks");
  });

  it("detects known serviceable locations", () => {
    const { patch } = extractLeadSignals("I am based in Karachi");
    expect(patch.location).toBe("Karachi");
  });

  it("detects appointment intent phrases", () => {
    const { patch } = extractLeadSignals("Can someone call me tomorrow?");
    expect(patch.appointment_interest).toBe(true);
  });

  it("detects explicit human-request phrases", () => {
    const { patch } = extractLeadSignals("I want to talk to a real person");
    expect(patch.wants_human).toBe(true);
  });

  it("detects frustration language as a human-handoff signal", () => {
    const { patch } = extractLeadSignals("This is ridiculous, terrible service");
    expect(patch.wants_human).toBe(true);
  });

  it("returns an empty patch for a message with no extractable signals", () => {
    const { patch, matchedSignals } = extractLeadSignals("hello there");
    expect(Object.keys(patch)).toHaveLength(0);
    expect(matchedSignals).toHaveLength(0);
  });

  it("classifies a price question with no category as an inquiry", () => {
    const { patch } = extractLeadSignals("how much does it cost?");
    expect(patch.intent).toBe("inquiry");
  });
});

describe("mergeLeadState", () => {
  it("overwrites only the fields present in the patch", () => {
    const prior = { product_category: "sofa" as const, budget_max: 100000 };
    const merged = mergeLeadState(prior, { budget_max: 150000 });
    expect(merged.product_category).toBe("sofa");
    expect(merged.budget_max).toBe(150000);
  });

  it("never overwrites a known value with undefined", () => {
    const prior = { location: "Karachi" };
    const merged = mergeLeadState(prior, {});
    expect(merged.location).toBe("Karachi");
  });
});
