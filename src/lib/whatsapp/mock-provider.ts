import type { WhatsAppProvider, WhatsAppSendResult } from "./provider";

/**
 * No real network call. Outbound text is already persisted to the
 * `messages` table by the conversation orchestrator before this runs —
 * this class exists only so the orchestrator can call the exact same
 * `sendMessage` contract regardless of provider, which is what makes
 * the WhatsApp Cloud API swap-in a one-line env change later.
 */
export class MockWhatsAppProvider implements WhatsAppProvider {
  readonly name = "mock" as const;

  async sendMessage(toWhatsAppNumber: string, text: string): Promise<WhatsAppSendResult> {
    const id = `mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    console.log(`[MockWhatsAppProvider] -> ${toWhatsAppNumber}: ${text}`);
    return { id };
  }
}
