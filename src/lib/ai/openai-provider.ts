import OpenAI from "openai";
import type { AiDecideParams, AiDecision, AiProvider, AiToolCallRequest } from "./types";
import { OPENAI_TOOL_DEFINITIONS } from "./tool-schemas";

export class OpenAiProvider implements AiProvider {
  readonly name = "openai" as const;
  readonly model: string;
  private client: OpenAI;

  constructor() {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai");
    this.model = process.env.OPENAI_MODEL || "gpt-4o-mini";
    this.client = new OpenAI({ apiKey, baseURL: process.env.OPENAI_BASE_URL || undefined });
  }

  async decide(params: AiDecideParams): Promise<AiDecision> {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: params.systemPrompt },
    ];
    for (const turn of params.history) messages.push({ role: turn.role, content: turn.content });
    messages.push({ role: "user", content: params.latestMessage });

    params.toolResultsSoFar.forEach((result, i) => {
      const callId = `call_${i}`;
      messages.push({
        role: "assistant", content: null,
        tool_calls: [{ id: callId, type: "function", function: { name: result.name, arguments: JSON.stringify(result.input) } }],
      });
      messages.push({ role: "tool", tool_call_id: callId, content: JSON.stringify(result.output) });
    });

    const response = await this.client.chat.completions.create({
      model: this.model, messages, tools: OPENAI_TOOL_DEFINITIONS, tool_choice: "auto", temperature: 0.3,
    });

    const choice = response.choices[0];
    const toolCalls: AiToolCallRequest[] = (choice.message.tool_calls ?? []).map((tc) => {
      if (tc.type !== "function") return { name: "unknown", input: {} };
      let parsedInput: unknown = {};
      try { parsedInput = JSON.parse(tc.function.arguments || "{}"); } catch { parsedInput = {}; }
      return { name: tc.function.name, input: parsedInput };
    });

    return {
      toolCalls,
      assistantText: toolCalls.length === 0 ? choice.message.content ?? "" : null,
      rationale: `OpenAI (${this.model}) turn: ${toolCalls.length} tool call(s) requested.`,
    };
  }
}
