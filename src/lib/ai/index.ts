import type { AiProvider } from "./types";
import { MockAiProvider } from "./mock-provider";

let cachedProvider: AiProvider | null = null;

export async function getAiProvider(): Promise<AiProvider> {
  if (cachedProvider) return cachedProvider;
  const providerName = (process.env.AI_PROVIDER || "mock").toLowerCase();
  if (providerName === "openai") {
    const { OpenAiProvider } = await import("./openai-provider");
    cachedProvider = new OpenAiProvider();
  } else {
    cachedProvider = new MockAiProvider();
  }
  return cachedProvider;
}

export type { AiProvider, AiDecideParams, AiDecision } from "./types";
