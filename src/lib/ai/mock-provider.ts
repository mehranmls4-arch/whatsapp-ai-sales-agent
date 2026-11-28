import { extractLeadSignals, mergeLeadState } from "../agent/extraction";
import { extractAutoRepairSignals } from "../auto-repair/extraction";
import { craftAutoFinalReply, findPriorDropOffTime } from "../auto-repair/response-templates";
import { isAutoRepairDomain } from "../domain";
import { craftClarifyingQuestion, craftFinalReply } from "./response-templates";
import type { AiDecideParams, AiDecision, AiProvider, AiToolCallRequest } from "./types";

export class MockAiProvider implements AiProvider {
  readonly name = "mock" as const;
  readonly model = "rule-based-v1";

  async decide(params: AiDecideParams): Promise<AiDecision> {
    if (isAutoRepairDomain()) {
      return this.decideAutoRepair(params);
    }
    if (params.iteration === 0) return this.planFurnitureTurn(params);
    return {
      toolCalls: [],
      assistantText: craftFinalReply(params.leadState, params.toolResultsSoFar),
      rationale: "Finalized reply using tool outputs and current lead state.",
    };
  }

  private decideAutoRepair(params: AiDecideParams): AiDecision {
    const signals = extractAutoRepairSignals(params.latestMessage, params.leadState);
    const merged = mergeLeadState(params.leadState, signals.patch);

    if (params.iteration > 0) {
      return {
        toolCalls: [],
        assistantText: craftAutoFinalReply(merged, signals, params.toolResultsSoFar, params.history),
        rationale: "Finalized auto repair advisor reply using tool outputs and current lead state.",
      };
    }

    const toolCalls: AiToolCallRequest[] = [];

    if (Object.keys(signals.patch).length > 0) {
      toolCalls.push({ name: "update_crm", input: { lead_id: params.leadId, patch: signals.patch } });
    }

    if (signals.patch.wants_human) {
      toolCalls.push({
        name: "human_handoff",
        input: {
          lead_id: params.leadId,
          conversation_id: params.conversationId,
          reason: signals.safetyReason ?? "Customer explicitly asked for a human or showed frustration.",
        },
      });
    } else if (signals.contactPhone) {
      const dropOffTime = signals.preferredDropOffText ?? findPriorDropOffTime(params.history) ?? "Next available drop-off";
      const vehicleLabel = merged.preferred_size ?? "Vehicle details in transcript";
      const serviceLabel = merged.product_category ?? "general";
      toolCalls.push({
        name: "create_appointment",
        input: {
          lead_id: params.leadId,
          preferred_time_text: dropOffTime,
          notes: `Vehicle: ${vehicleLabel} | Service: ${serviceLabel} | Contact: ${signals.contactPhone}`,
        },
      });
    } else if (!signals.preferredDropOffText && merged.product_category && merged.product_category !== "unknown") {
      const hasYear = Boolean(merged.preferred_size && /\b(199\d|20[0-2]\d)\b/.test(merged.preferred_size));
      const hasPosition = Boolean(merged.preferred_size && /\b(front|rear|both)\b/i.test(merged.preferred_size));
      const readyForEstimate = merged.product_category === "brakes" ? hasYear && hasPosition : hasYear;
      if (readyForEstimate || signals.isBindingQuoteRequest) {
        toolCalls.push({
          name: "recommend_products",
          input: {
            category: merged.product_category,
            preferred_size: merged.preferred_size,
            limit: 3,
          },
        });
      }
    }

    if (merged.product_category || merged.intent) {
      toolCalls.push({ name: "qualify_lead", input: {} });
    }

    if (toolCalls.length === 0) {
      return {
        toolCalls: [],
        assistantText: craftAutoFinalReply(merged, signals, [], params.history),
        extractedState: signals.patch,
        rationale: `Auto repair turn without DB tools: ${signals.matchedSignals.join(", ") || "greeting/clarify"}.`,
      };
    }

    return {
      toolCalls,
      assistantText: null,
      extractedState: signals.patch,
      rationale: `Auto repair signals detected: ${signals.matchedSignals.join(", ") || "none"}.`,
    };
  }

  private planFurnitureTurn(params: AiDecideParams): AiDecision {
    const { patch, matchedSignals } = extractLeadSignals(params.latestMessage);
    const merged = mergeLeadState(params.leadState, patch);
    const toolCalls: AiToolCallRequest[] = [];

    if (Object.keys(patch).length > 0) {
      toolCalls.push({ name: "update_crm", input: { lead_id: params.leadId, patch } });
    }

    if (patch.wants_human) {
      toolCalls.push({
        name: "human_handoff",
        input: { lead_id: params.leadId, conversation_id: params.conversationId, reason: "Customer explicitly asked for a human or showed frustration." },
      });
    } else if (patch.appointment_interest) {
      toolCalls.push({ name: "create_appointment", input: { lead_id: params.leadId, notes: params.latestMessage } });
    } else if (merged.product_category && merged.budget_max) {
      toolCalls.push({
        name: "recommend_products",
        input: { category: merged.product_category, budget_max: merged.budget_max, preferred_size: merged.preferred_size, limit: 3 },
      });
    }

    if (merged.product_category || merged.intent) {
      toolCalls.push({ name: "qualify_lead", input: {} });
    }

    if (toolCalls.length === 0) {
      return {
        toolCalls: [],
        assistantText: craftClarifyingQuestion(merged),
        extractedState: patch,
        rationale: "No new structured signals detected in this message; asked a clarifying question.",
      };
    }

    return {
      toolCalls,
      assistantText: null,
      extractedState: patch,
      rationale: `Detected signals: ${matchedSignals.join(", ") || "none"}.`,
    };
  }
}
