import { NextRequest, NextResponse } from "next/server";
import { WhatsAppWebhookEntrySchema } from "@/lib/validation/schemas";
import { handleIncomingMessage } from "@/lib/agent/orchestrator";
import { verifyMetaSignature } from "@/lib/whatsapp/meta-provider";

/**
 * GET handles Meta's webhook verification handshake:
 * https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verification-requests
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === "subscribe" && token && expectedToken && token === expectedToken) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

/**
 * POST receives inbound WhatsApp Cloud API webhook events. Only text
 * messages are handled end-to-end here; other event types (status
 * updates, media, etc.) are acknowledged but not processed further —
 * see docs for what's implemented vs future work.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();

  if (process.env.WHATSAPP_PROVIDER === "meta") {
    const signature = req.headers.get("x-hub-signature-256");
    const appSecret = process.env.WHATSAPP_APP_SECRET;
    if (!appSecret || !verifyMetaSignature(rawBody, signature, appSecret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = WhatsAppWebhookEntrySchema.safeParse(json);
  if (!parsed.success) {
    // Acknowledge with 200 so Meta doesn't retry a payload shape we don't handle,
    // but surface the validation issue for local debugging.
    return NextResponse.json({ ok: true, ignored: true, issues: parsed.error.issues }, { status: 200 });
  }

  const results = [];
  for (const entry of parsed.data.entry) {
    for (const change of entry.changes) {
      const value = change.value;
      const contactName = value.contacts?.[0]?.profile?.name;
      for (const msg of value.messages ?? []) {
        const result = await handleIncomingMessage({
          customerWhatsappNumber: `+${msg.from}`,
          customerName: contactName,
          text: msg.text.body,
        });
        results.push(result);
      }
    }
  }

  return NextResponse.json({ ok: true, processed: results.length });
}
