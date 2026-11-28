import Link from "next/link";
import { WhatsAppSimulator } from "@/components/whatsapp-simulator";
import { isAutoRepairDomain } from "@/lib/domain";
import { SHOP_PROFILE } from "@/lib/auto-repair/catalog";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: isAutoRepairDomain()
    ? `Live Demo - ${SHOP_PROFILE.name} AI Service Advisor`
    : "Live Demo - NovaHome WhatsApp AI Sales Agent",
};

export default function PublicDemoPage() {
  const autoMode = isAutoRepairDomain();

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
            <ArrowLeft size={14} /> Back to site
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="font-display text-lg font-semibold text-walnut">
              {autoMode ? SHOP_PROFILE.name : "NovaHome"}
            </span>
            <span className="rounded-full bg-brass-soft px-2.5 py-0.5 text-xs font-medium text-walnut">
              Live demo environment
            </span>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-6 py-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold">
            {autoMode ? "Try the AI Service Advisor" : "Try the WhatsApp sales agent"}
          </h1>
          {autoMode ? (
            <p className="mt-1 text-sm text-ink-soft max-w-2xl">
              Live demo environment for {SHOP_PROFILE.name} ({SHOP_PROFILE.city}, {SHOP_PROFILE.hours}). Estimate ranges only, never binding quotes or diagnoses.
              Try: <span className="italic">&quot;Hi, are you guys open tomorrow?&quot;</span> -&gt;{" "}
              <span className="italic">&quot;I need brake pads replaced on my Honda Civic. How much does that usually cost?&quot;</span> -&gt;{" "}
              <span className="italic">&quot;2018, front pads.&quot;</span> -&gt;{" "}
              <span className="italic">&quot;Yes, Thursday morning works.&quot;</span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-soft max-w-2xl">
              This runs the real agent, real product catalog, and real lead scoring against a live database.
              Try: <span className="italic">&quot;I need a 3 seater sofa&quot;</span> -&gt; give a budget -&gt; give a city and timeline -&gt; then try{" "}
              <span className="italic">&quot;can someone call me?&quot;</span> or <span className="italic">&quot;I want to speak to a human&quot;</span>.
            </p>
          )}
        </div>
        <WhatsAppSimulator />
      </div>
    </div>
  );
}
