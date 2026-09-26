import Link from "next/link";
import { ArrowRight, MessageSquareText, ClipboardCheck, Search, Database, Workflow, BarChart3, Play } from "lucide-react";

const FEATURES = [
  { icon: MessageSquareText, title: "AI Sales Agent", body: "Understands product interest, budget, size, location, and timeline — asking one question at a time, the way a real showroom rep would text back." },
  { icon: ClipboardCheck, title: "Lead Qualification", body: "Every lead score is built from documented, weighted factors you can see — never an opaque number." },
  { icon: Search, title: "Product Recommendations", body: "Ranks real catalog products by stock, budget fit, and size match. The AI explains — it never invents a price." },
  { icon: Database, title: "Built-in CRM", body: "Customers, leads, conversations, and activity history — a full pipeline from New to Won or Lost." },
  { icon: Workflow, title: "Automation", body: "Configurable rules turn events — a qualified lead, a quiet customer, a frustrated one — into notifications, follow-ups, and handoffs." },
  { icon: BarChart3, title: "Analytics", body: "Pipeline funnel, product interest, conversation volume, and follow-up performance in one dashboard." },
];

const STEPS = [
  { title: "Customer messages on WhatsApp", body: "\"I need a sofa for my living room.\"" },
  { title: "Agent asks, one question at a time", body: "Size, budget, location, timeline — filled in progressively, never as a checklist." },
  { title: "Agent searches the real catalog", body: "Recommendations are ranked by stock, budget fit, and size — grounded in the database, not guessed." },
  { title: "Lead is scored and logged to CRM", body: "A transparent score, a pipeline stage, and a full activity trail — visible to your sales team." },
  { title: "Appointment or human handoff", body: "The agent books a call or hands off to a person when the moment calls for it." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
          <span className="font-display text-lg font-semibold text-walnut">NovaHome</span>
          <nav className="flex items-center gap-6 text-sm">
            <a href="#how-it-works" className="text-ink-soft hover:text-ink">How it works</a>
            <a href="#architecture" className="text-ink-soft hover:text-ink hidden sm:inline">Architecture</a>
            <Link href="/admin" className="rounded-md bg-walnut text-white px-3.5 py-1.5 font-medium hover:bg-walnut/90">
              Open dashboard
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <h1 className="font-display text-4xl md:text-5xl leading-tight font-semibold">
            Turn WhatsApp conversations into qualified sales leads
          </h1>
          <p className="mt-5 text-lg text-ink-soft leading-relaxed max-w-md">
            An AI sales agent that understands customer needs, recommends products, qualifies leads, updates your CRM, and hands conversations to humans when needed.
          </p>
          <div className="mt-8 flex items-center gap-4">
            <Link href="/demo/whatsapp" className="inline-flex items-center gap-2 rounded-md bg-walnut text-white px-4 py-2.5 text-sm font-medium hover:bg-walnut/90">
              <Play size={16} /> Try Live Demo
            </Link>
            <a href="#architecture" className="inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
              View Architecture <ArrowRight size={14} />
            </a>
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="rounded-xl bg-[repeating-linear-gradient(45deg,#F7F5F1,#F7F5F1_10px,#F3EFE6_10px,#F3EFE6_20px)] p-4 space-y-2">
            <div className="flex justify-end"><div className="max-w-[80%] rounded-lg bg-sage-soft px-3 py-2 text-sm">I need a sofa for my living room.</div></div>
            <div className="flex justify-start"><div className="max-w-[80%] rounded-lg bg-white px-3 py-2 text-sm shadow-sm">Sure. What size are you looking for, and what&apos;s your approximate budget?</div></div>
            <div className="flex justify-end"><div className="max-w-[80%] rounded-lg bg-sage-soft px-3 py-2 text-sm">3-seater, around 150k.</div></div>
            <div className="flex justify-start"><div className="max-w-[85%] rounded-lg bg-white px-3 py-2 text-sm shadow-sm whitespace-pre-line">{"Got it. I found 2 options:\n1. Milano 3-Seater Fabric Sofa — PKR 145,000\n2. Palermo 3-Seater Sofa — PKR 79,000\n\nWould you like a showroom visit?"}</div></div>
          </div>
        </div>
      </section>

      {/* Problem / Solution */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-16 grid md:grid-cols-2 gap-10">
          <div>
            <h2 className="font-display text-2xl font-semibold mb-3">The problem</h2>
            <p className="text-ink-soft leading-relaxed">
              Furniture buyers ask questions on WhatsApp all day — sizes, prices, delivery timelines. Sales teams either answer manually, one thread at a time, or a generic chatbot gives vague replies and loses the lead entirely.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold mb-3">The solution</h2>
            <p className="text-ink-soft leading-relaxed">
              A WhatsApp-native AI sales agent that has a real conversation, searches the actual catalog, qualifies the lead against a transparent scoring rubric, and keeps a human in the loop exactly when it matters.
            </p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-2xl font-semibold mb-8">How it works</h2>
        <div className="space-y-5">
          {STEPS.map((step, i) => (
            <div key={step.title} className="flex gap-4">
              <div className="shrink-0 w-8 h-8 rounded-full bg-brass-soft text-walnut flex items-center justify-center text-sm font-medium">{i + 1}</div>
              <div>
                <div className="font-medium">{step.title}</div>
                <div className="text-sm text-ink-soft mt-0.5">{step.body}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature grid */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="font-display text-2xl font-semibold mb-8">What&apos;s inside</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <f.icon size={20} className="text-walnut mb-2" strokeWidth={1.75} />
                <div className="font-medium">{f.title}</div>
                <p className="text-sm text-ink-soft mt-1 leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture */}
      <section id="architecture" className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-2xl font-semibold mb-3">Architecture</h2>
        <p className="text-ink-soft mb-8 max-w-2xl">Customer messages flow through a webhook into a conversation manager, which runs the AI agent&apos;s tool-calling loop against the CRM and catalog.</p>
        <div className="rounded-xl border border-border bg-surface p-6 overflow-x-auto">
          <pre className="text-xs md:text-sm leading-relaxed font-mono text-ink-soft whitespace-pre">{`Customer (WhatsApp)
      │
      ▼
 Webhook (/api/webhooks/whatsapp)
      │
      ▼
 Conversation Manager (orchestrator)
      │
      ▼
 AI Sales Agent  ──┬─▶ Customer Profile Tool
                    ├─▶ Product Search Tool
                    ├─▶ Product Recommendation Tool
                    ├─▶ Lead Qualification Tool
                    ├─▶ Appointment Tool
                    ├─▶ CRM Tool
                    └─▶ Human Handoff Tool
      │
      ▼
 PostgreSQL (CRM + catalog + observability)
      │
      ▼
 WhatsApp response (Mock or Meta Cloud API)`}</pre>
        </div>
      </section>

      {/* Tech stack */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="font-display text-2xl font-semibold mb-6">Tech stack</h2>
          <div className="flex flex-wrap gap-2">
            {["Next.js 16", "TypeScript", "Tailwind CSS", "PostgreSQL", "Drizzle ORM", "Zod", "Vitest", "Recharts", "OpenAI-compatible provider", "WhatsApp Cloud API"].map((t) => (
              <span key={t} className="rounded-full border border-border px-3 py-1 text-sm text-ink-soft">{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className="font-display text-2xl font-semibold mb-3">See it work end to end</h2>
        <p className="text-ink-soft mb-6">No WhatsApp account or API key required — the simulator runs the real agent against the real database.</p>
        <Link href="/demo/whatsapp" className="inline-flex items-center gap-2 rounded-md bg-walnut text-white px-5 py-3 text-sm font-medium hover:bg-walnut/90">
          <Play size={16} /> Try Live Demo
        </Link>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-8 text-sm text-ink-soft flex items-center justify-between">
          <span>NovaHome is a fictional company built for this portfolio project.</span>
          <span>MIT Licensed</span>
        </div>
      </footer>
    </div>
  );
}
