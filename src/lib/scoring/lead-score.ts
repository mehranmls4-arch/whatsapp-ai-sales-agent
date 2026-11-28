import type { LeadState } from "../validation/schemas";

export interface LeadScoringConfig {
  weights: {
    clearProductRequirement: number;
    budgetSpecified: number;
    budgetRealistic: number;
    timelineImmediate: number;
    timelineWithin1Week: number;
    timelineWithin2Weeks: number;
    timelineWithin1Month: number;
    locationServiceable: number;
    appointmentInterest: number;
    engagement: number;
  };
  serviceableCities: string[];
  engagementMessageThreshold: number;
}

export const DEFAULT_SCORING_CONFIG: LeadScoringConfig = {
  weights: {
    clearProductRequirement: 20,
    budgetSpecified: 10,
    budgetRealistic: 5,
    timelineImmediate: 20,
    timelineWithin1Week: 15,
    timelineWithin2Weeks: 12,
    timelineWithin1Month: 8,
    locationServiceable: 10,
    appointmentInterest: 15,
    engagement: 10,
  },
  serviceableCities: [
    "karachi","lahore","islamabad","rawalpindi","sukkur","rohri","hyderabad","multan","faisalabad",
    "houston","katy","sugar land","pearland","pasadena","cypress","spring","the woodlands","humble","bellaire",
  ],
  engagementMessageThreshold: 3,
};

export interface ScoreBreakdownEntry {
  factor: string;
  points: number;
  reason: string;
}

export interface LeadScoreResult {
  score: number;
  stage: "cold" | "warm" | "hot" | "qualified";
  factors: ScoreBreakdownEntry[];
  factorMap: Record<string, number>;
}

/**
 * Deterministic, fully-documented lead scoring. Every point awarded is
 * traceable to a specific, named factor — no hidden or uninterpretable
 * AI-generated number. Max attainable score = sum of weights = 100.
 */
export function computeLeadScore(
  state: LeadState,
  opts: { messageCount: number; catalogHasMatchInBudget: boolean },
  config: LeadScoringConfig = DEFAULT_SCORING_CONFIG
): LeadScoreResult {
  const factors: ScoreBreakdownEntry[] = [];
  const w = config.weights;

  if (state.product_category && state.product_category !== "unknown") {
    factors.push({
      factor: "clear_product_requirement",
      points: w.clearProductRequirement,
      reason: `Customer specified a clear product category (${state.product_category}).`,
    });
  }

  if (typeof state.budget_max === "number" && state.budget_max > 0) {
    factors.push({
      factor: "budget_specified",
      points: w.budgetSpecified,
      reason: `Customer gave a numeric budget (PKR ${state.budget_max.toLocaleString()}).`,
    });
    if (opts.catalogHasMatchInBudget) {
      factors.push({
        factor: "budget_realistic",
        points: w.budgetRealistic,
        reason: "At least one catalog product exists within the stated budget.",
      });
    }
  }

  switch (state.purchase_timeline) {
    case "immediate":
      factors.push({ factor: "timeline_immediate", points: w.timelineImmediate, reason: "Customer wants to buy immediately." });
      break;
    case "within_1_week":
      factors.push({ factor: "timeline_within_1_week", points: w.timelineWithin1Week, reason: "Customer plans to buy within a week." });
      break;
    case "within_2_weeks":
      factors.push({ factor: "timeline_within_2_weeks", points: w.timelineWithin2Weeks, reason: "Customer plans to buy within two weeks." });
      break;
    case "within_1_month":
      factors.push({ factor: "timeline_within_1_month", points: w.timelineWithin1Month, reason: "Customer plans to buy within a month." });
      break;
    default:
      break;
  }

  if (state.location) {
    const normalized = state.location.trim().toLowerCase();
    if (config.serviceableCities.some((c) => normalized.includes(c))) {
      factors.push({
        factor: "location_serviceable",
        points: w.locationServiceable,
        reason: `Customer location ("${state.location}") is in NovaHome's serviceable area.`,
      });
    }
  }

  if (state.appointment_interest) {
    factors.push({ factor: "appointment_interest", points: w.appointmentInterest, reason: "Customer expressed interest in a call, visit, or demo." });
  }

  if (opts.messageCount >= config.engagementMessageThreshold) {
    factors.push({
      factor: "engagement",
      points: w.engagement,
      reason: `Customer has exchanged ${opts.messageCount} messages, indicating active engagement.`,
    });
  }

  const rawScore = factors.reduce((sum, f) => sum + f.points, 0);
  const score = Math.max(0, Math.min(100, rawScore));

  let stage: LeadScoreResult["stage"];
  if (score >= 70) stage = "qualified";
  else if (score >= 45) stage = "hot";
  else if (score >= 20) stage = "warm";
  else stage = "cold";

  const factorMap: Record<string, number> = {};
  for (const f of factors) factorMap[f.factor] = f.points;

  return { score, stage, factors, factorMap };
}
