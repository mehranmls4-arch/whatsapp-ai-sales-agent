import Link from "next/link";
import { WhatsAppSimulator } from "@/components/whatsapp-simulator";
import { ArrowLeft } from "lucide-react";

export const metadata = { title: "Live Demo — NovaHome WhatsApp AI Sales Agent" };

export default function PublicDemoPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft size={14} /> Back to site
          </Link>
          <span className="font-display text-lg font-semibold text-walnut">NovaHome — Live Demo</span>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold">Try the WhatsApp sales agent</h1>
          <p className="mt-1 text-sm text-ink-soft max-w-2xl">
            This runs the real agent, real product catalog, and real lead scoring against a live database — no WhatsApp account needed.
            Try: <span className="italic">&quot;I need a 3 seater sofa&quot;</span> → give a budget → give a city and timeline → then try{" "}
            <span className="italic">&quot;can someone call me?&quot;</span> or <span className="italic">&quot;I want to speak to a human&quot;</span>.
          </p>
        </div>
        <WhatsAppSimulator />
      </div>
    </div>
  );
}
