import type { WhatsAppProvider } from "./provider";
import { MockWhatsAppProvider } from "./mock-provider";

let cached: WhatsAppProvider | null = null;

export async function getWhatsAppProvider(): Promise<WhatsAppProvider> {
  if (cached) return cached;
  const name = (process.env.WHATSAPP_PROVIDER || "mock").toLowerCase();
  if (name === "meta") {
    const { MetaWhatsAppProvider } = await import("./meta-provider");
    cached = new MetaWhatsAppProvider();
  } else {
    cached = new MockWhatsAppProvider();
  }
  return cached;
}

export type { WhatsAppProvider } from "./provider";
