import { extractLeadSignals, mergeLeadState } from "../agent/extraction";
import { craftClarifyingQuestion, craftFinalReply } from "./response-templates";
import type { AiDecideParams, AiDecision, AiProvider, AiToolCallRequest } from "./types";

export class MockAiProvider implements AiProvider {
  readonly name = "mock" as const;
  readonly model = "rule-based-v1";

  async decide(params: AiDecideParams): Promise<AiDecision> {
    if (params.iteration === 0) return this.planTurn(params);
    return {
      toolCalls: [],
      assistantText: craftFinalReply(params.leadState, params.toolResultsSoFar),
      rationale: "Finalized reply using tool outputs and current lead state.",
    };
  }

  private planTurn(params: AiDecideParams): AiDecision {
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
