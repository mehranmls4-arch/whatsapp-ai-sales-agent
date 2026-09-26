import crypto from "node:crypto";
import type { WhatsAppProvider, WhatsAppSendResult } from "./provider";

const GRAPH_API_VERSION = "v20.0";

/**
 * Real Meta WhatsApp Cloud API adapter. This talks to
 * graph.facebook.com and requires WHATSAPP_ACCESS_TOKEN and
 * WHATSAPP_PHONE_NUMBER_ID. It has not been exercised against a live
 * WhatsApp Business account in this build environment (no test
 * account / outbound network access here) — the request shape
 * follows Meta's documented Cloud API contract, but treat it as
 * unverified against a live account until you run it with real
 * credentials.
 */
export class MetaWhatsAppProvider implements WhatsAppProvider {
  readonly name = "meta" as const;
  private phoneNumberId: string;
  private accessToken: string;

  constructor() {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    if (!phoneNumberId || !accessToken) {
      throw new Error(
        "WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN are required when WHATSAPP_PROVIDER=meta"
      );
    }
    this.phoneNumberId = phoneNumberId;
    this.accessToken = accessToken;
  }

  async sendMessage(toWhatsAppNumber: string, text: string): Promise<WhatsAppSendResult> {
    const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${this.phoneNumberId}/messages`;
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: toWhatsAppNumber,
        type: "text",
        text: { body: text },
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`WhatsApp Cloud API send failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as { messages?: Array<{ id: string }> };
    return { id: data.messages?.[0]?.id ?? "unknown" };
  }
}

/** Verifies the X-Hub-Signature-256 header Meta sends on every webhook POST. */
export function verifyMetaSignature(rawBody: string, signatureHeader: string | null, appSecret: string): boolean {
  if (!signatureHeader) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
