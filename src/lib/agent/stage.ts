import type { leads } from "../../db/schema";

export type LeadStage = (typeof leads.$inferSelect)["stage"];

const STAGE_ORDER: LeadStage[] = ["new", "contacted", "qualified", "proposal", "appointment", "won", "lost"];

export type StageEvent = "contacted" | "qualified" | "proposal_sent" | "appointment_booked";

const EVENT_TO_STAGE: Record<StageEvent, LeadStage> = {
  contacted: "contacted",
  qualified: "qualified",
  proposal_sent: "proposal",
  appointment_booked: "appointment",
};

export function advanceStage(current: LeadStage, event: StageEvent): LeadStage {
  if (current === "won" || current === "lost") return current;
  const proposed = EVENT_TO_STAGE[event];
  const currentRank = STAGE_ORDER.indexOf(current);
  const proposedRank = STAGE_ORDER.indexOf(proposed);
  return proposedRank > currentRank ? proposed : current;
}
