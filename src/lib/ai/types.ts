import type { LeadState } from "../validation/schemas";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ToolResultRecord {
  name: string;
  input: unknown;
  output: unknown;
}

export interface AiDecideParams {
  systemPrompt: string;
  history: ChatTurn[];
  latestMessage: string;
  leadState: LeadState;
  leadId: number;
  conversationId: number;
  toolNames: string[];
  toolResultsSoFar: ToolResultRecord[];
  iteration: number;
}

export interface AiToolCallRequest {
  name: string;
  input: unknown;
}

export interface AiDecision {
  toolCalls: AiToolCallRequest[];
  assistantText: string | null;
  extractedState?: Partial<LeadState>;
  rationale?: string;
}

export interface AiProvider {
  readonly name: "mock" | "openai";
  readonly model?: string;
  decide(params: AiDecideParams): Promise<AiDecision>;
}
