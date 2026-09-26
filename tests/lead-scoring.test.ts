import { describe, expect, it } from "vitest";
import { computeLeadScore, DEFAULT_SCORING_CONFIG } from "../src/lib/scoring/lead-score";
import type { LeadState } from "../src/lib/validation/schemas";

describe("computeLeadScore", () => {
  it("returns 0 for an empty state with no engagement", () => {
    const result = computeLeadScore({}, { messageCount: 1, catalogHasMatchInBudget: false });
    expect(result.score).toBe(0);
    expect(result.stage).toBe("cold");
    expect(result.factors).toHaveLength(0);
  });

  it("awards clear_product_requirement when category is known", () => {
    const state: LeadState = { product_category: "sofa" };
    const result = computeLeadScore(state, { messageCount: 1, catalogHasMatchInBudget: false });
    expect(result.factorMap.clear_product_requirement).toBe(20);
  });

  it("does not award budget_realistic when no catalog match exists", () => {
    const state: LeadState = { product_category: "sofa", budget_max: 5000 };
    const result = computeLeadScore(state, { messageCount: 1, catalogHasMatchInBudget: false });
    expect(result.factorMap.budget_specified).toBe(10);
    expect(result.factorMap.budget_realistic).toBeUndefined();
  });

  it("awards budget_realistic when a catalog match exists", () => {
    const state: LeadState = { product_category: "sofa", budget_max: 150000 };
    const result = computeLeadScore(state, { messageCount: 1, catalogHasMatchInBudget: true });
    expect(result.factorMap.budget_realistic).toBe(5);
  });

  it("only awards one timeline bucket, matching the most specific timeline", () => {
    const immediate = computeLeadScore({ purchase_timeline: "immediate" }, { messageCount: 1, catalogHasMatchInBudget: false });
    const month = computeLeadScore({ purchase_timeline: "within_1_month" }, { messageCount: 1, catalogHasMatchInBudget: false });
    expect(immediate.factorMap.timeline_immediate).toBe(20);
    expect(immediate.factorMap.timeline_within_1_month).toBeUndefined();
    expect(month.factorMap.timeline_within_1_month).toBe(8);
  });

  it("recognizes a serviceable city case-insensitively and as a substring", () => {
    const result = computeLeadScore({ location: "somewhere near Karachi" }, { messageCount: 1, catalogHasMatchInBudget: false });
    expect(result.factorMap.location_serviceable).toBe(10);
  });

  it("does not award location points for an unserviceable city", () => {
    const result = computeLeadScore({ location: "London" }, { messageCount: 1, catalogHasMatchInBudget: false });
    expect(result.factorMap.location_serviceable).toBeUndefined();
  });

  it("awards engagement only once the message-count threshold is met", () => {
    const below = computeLeadScore({}, { messageCount: 2, catalogHasMatchInBudget: false });
    const at = computeLeadScore({}, { messageCount: DEFAULT_SCORING_CONFIG.engagementMessageThreshold, catalogHasMatchInBudget: false });
    expect(below.factorMap.engagement).toBeUndefined();
    expect(at.factorMap.engagement).toBe(10);
  });

  it("clamps score to 100 and classifies as qualified at 70+", () => {
    const state: LeadState = {
      product_category: "sofa", budget_max: 150000, purchase_timeline: "immediate",
      location: "Karachi", appointment_interest: true,
    };
    const result = computeLeadScore(state, { messageCount: 10, catalogHasMatchInBudget: true });
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.stage).toBe("qualified");
  });

  it("sums exactly the documented factor points (no hidden adjustment)", () => {
    const state: LeadState = { product_category: "bed", location: "Lahore" };
    const result = computeLeadScore(state, { messageCount: 1, catalogHasMatchInBudget: false });
    const expectedSum = result.factors.reduce((s, f) => s + f.points, 0);
    expect(result.score).toBe(expectedSum);
  });
});
