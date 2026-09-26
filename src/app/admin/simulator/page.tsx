import { WhatsAppSimulator } from "@/components/whatsapp-simulator";

export default function SimulatorPage() {
  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">WhatsApp Simulator</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Talk to the real agent — same orchestrator, same tools, same database as a live WhatsApp number, just without needing a WhatsApp Business account.
        </p>
      </div>
      <WhatsAppSimulator />
    </div>
  );
}
