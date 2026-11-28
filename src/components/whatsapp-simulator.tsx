"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Send, RotateCcw, Plus } from "lucide-react";

interface SimMessage {
  id: string;
  direction: "inbound" | "outbound";
  content: string;
  createdAt?: string;
  toolCalls?: { name: string; input: unknown; output: unknown }[];
}

interface CustomerOption {
  id: number;
  name: string | null;
  whatsappNumber: string;
  leadStage: string | null;
  leadScore: number | null;
}

const IS_AUTO_REPAIR = (process.env.NEXT_PUBLIC_BUSINESS_DOMAIN ?? "auto_repair").toLowerCase() !== "furniture";

function randomNumber() {
  if (IS_AUTO_REPAIR) {
    // Reserved fictional US 555-01xx range for safe demo recordings
    const suffix = String(Math.floor(10 + Math.random() * 89));
    return `+171355501${suffix}`;
  }
  return `+92300${Math.floor(1000000 + Math.random() * 8999999)}`;
}

export function WhatsAppSimulator() {
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [customerName, setCustomerName] = useState("Demo Customer");
  const [whatsappNumber, setWhatsappNumber] = useState(randomNumber());
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<SimMessage[]>([]);
  const [leadState, setLeadState] = useState<Record<string, unknown> | null>(null);
  const [leadMeta, setLeadMeta] = useState<{ leadId: number; stage?: string; score?: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/customers").then((r) => r.json()).then((d) => setCustomers(d.customers ?? [])).catch(() => {});
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  function applyLeadRow(lead: Record<string, unknown> | null) {
    if (!lead) {
      setLeadState(null);
      setLeadMeta(null);
      return;
    }
    setLeadState({
      intent: lead.intent, product_category: lead.productCategory, budget_max: lead.budgetMax,
      preferred_size: lead.preferredSize, location: lead.location, purchase_timeline: lead.purchaseTimeline,
      appointment_interest: lead.appointmentInterest,
    });
    setLeadMeta({ leadId: lead.id as number, stage: lead.stage as string, score: lead.score as number });
  }

  async function loadHistoryFor(number: string) {
    setLoadingHistory(true);
    try {
      const res = await fetch(`/api/simulator/history?whatsappNumber=${encodeURIComponent(number)}`);
      const data = await res.json();
      const toolCallsByMessage = new Map<number, { name: string; input: unknown; output: unknown }[]>();
      for (const run of data.agentRuns ?? []) {
        if (run.messageId) toolCallsByMessage.set(run.messageId, run.toolCalls.map((tc: { toolName: string; input: unknown; output: unknown }) => ({ name: tc.toolName, input: tc.input, output: tc.output })));
      }
      const restored: SimMessage[] = (data.messages ?? []).map((m: { id: number; direction: string; content: string; createdAt: string }) => ({
        id: `db-${m.id}`,
        direction: m.direction,
        content: m.content,
        createdAt: m.createdAt,
        toolCalls: toolCallsByMessage.get(m.id),
      }));
      setMessages(restored);
      applyLeadRow(data.lead);
    } finally {
      setLoadingHistory(false);
    }
  }

  async function refreshLeadState(leadId: number) {
    const res = await fetch(`/api/leads/${leadId}`, { headers: { "X-Simulator": "1" } }).catch(() => null);
    // Lead detail API sits behind admin auth; fall back to history endpoint (public) if unavailable.
    if (res && res.ok) {
      const data = await res.json();
      applyLeadRow(data.lead);
      return;
    }
    await loadHistoryFor(whatsappNumber);
  }

  function selectCustomer(number: string, name: string | null) {
    setWhatsappNumber(number);
    setCustomerName(name ?? "");
    setMessages([]);
    loadHistoryFor(number);
  }

  function startNewCustomer() {
    setWhatsappNumber(randomNumber());
    setCustomerName("Demo Customer");
    setMessages([]);
    setLeadState(null);
    setLeadMeta(null);
  }

  function clearChatView() {
    setMessages([]);
  }

  async function send() {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, direction: "inbound", content: text, createdAt: new Date().toISOString() }]);
    setSending(true);
    try {
      const res = await fetch("/api/simulator/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerWhatsappNumber: whatsappNumber, customerName, message: text }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `reply-${Date.now()}`,
            direction: "outbound",
            content: data.handedOff ? data.reply ?? "(a human agent is now handling this conversation)" : data.reply,
            createdAt: new Date().toISOString(),
            toolCalls: data.toolResults,
          },
        ]);
        await refreshLeadState(data.leadId);
        fetch("/api/customers").then((r) => r.json()).then((d) => setCustomers(d.customers ?? [])).catch(() => {});
      } else {
        setMessages((prev) => [...prev, { id: `err-${Date.now()}`, direction: "outbound", content: `Error: ${data.error ?? "request failed"}` }]);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-[260px_380px_1fr] gap-6">
      {/* Customer selector */}
      <div className="rounded-lg border border-border bg-surface p-3 h-fit lg:h-[640px] overflow-y-auto">
        <div className="flex items-center justify-between mb-2 px-1">
          <h3 className="text-sm font-medium">Customers</h3>
          <button onClick={startNewCustomer} className="text-walnut hover:text-walnut/80" title="Start a new customer">
            <Plus size={16} />
          </button>
        </div>
        <div className="space-y-1">
          {customers.length === 0 && <p className="text-xs text-ink-soft px-1">No customers yet — send a first message.</p>}
          {customers.map((c) => (
            <button
              key={c.id}
              onClick={() => selectCustomer(c.whatsappNumber, c.name)}
              className={`w-full text-left rounded-md px-2.5 py-2 text-sm transition-colors ${c.whatsappNumber === whatsappNumber ? "bg-brass-soft text-walnut" : "hover:bg-paper"}`}
            >
              <div className="font-medium truncate">{c.name || c.whatsappNumber}</div>
              <div className="text-xs text-ink-soft flex items-center gap-1.5">
                {c.leadStage && <span className="capitalize">{c.leadStage}</span>}
                {c.leadScore !== null && <span>· {c.leadScore}/100</span>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Phone-style chat panel */}
      <div className="rounded-2xl border border-border bg-surface overflow-hidden flex flex-col h-[640px]">
        <div className="bg-walnut text-white px-4 py-3 flex items-center justify-between">
          <div className="min-w-0">
            {IS_AUTO_REPAIR && (
              <div className="text-[11px] uppercase tracking-wide text-white/75 mb-0.5">Demo Auto Care · AI Service Advisor</div>
            )}
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name"
              className="bg-transparent font-medium text-sm placeholder:text-white/50 outline-none w-full"
            />
            <div className="text-xs text-white/70">{whatsappNumber}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={clearChatView} className="text-white/80 hover:text-white text-xs" title="Clear chat view">Clear</button>
            <button onClick={startNewCustomer} className="text-white/80 hover:text-white" title="New conversation">
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-[repeating-linear-gradient(45deg,#F7F5F1,#F7F5F1_10px,#F3EFE6_10px,#F3EFE6_20px)]">
          {loadingHistory && <p className="text-center text-xs text-ink-soft mt-8">Loading conversation…</p>}
          {!loadingHistory && messages.length === 0 && (
            <p className="text-center text-xs text-ink-soft mt-8">
              {IS_AUTO_REPAIR
                ? 'Send a message as the customer to start. Try "Hi, are you guys open tomorrow?".'
                : 'Send a message as the customer to start. Try "I need a sofa for my living room".'}
            </p>
          )}
          {messages.map((m) => (
            <div key={m.id} className={m.direction === "inbound" ? "flex justify-end" : "flex justify-start"}>
              <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap shadow-sm ${m.direction === "inbound" ? "bg-sage-soft" : "bg-white"}`}>
                {m.content}
                {m.createdAt && (
                  <div className="mt-1 text-[10px] text-ink-soft/70 text-right">
                    {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </div>
                )}
              </div>
            </div>
          ))}
          {sending && (
            <div className="flex justify-start">
              <div className="rounded-lg px-3 py-2 text-sm bg-white shadow-sm text-ink-soft italic">Agent is typing…</div>
            </div>
          )}
        </div>
        <div className="border-t border-border p-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Type a customer message…"
            className="flex-1 rounded-full border border-border px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-brass"
          />
          <Button onClick={send} disabled={sending} className="rounded-full !px-3">
            <Send size={16} />
          </Button>
        </div>
      </div>

      {/* Inspector panel */}
      <div className="space-y-4">
        {leadMeta ? (
          <div className="rounded-lg border border-border bg-surface p-4">
            <h3 className="font-medium mb-2 text-sm">Lead state</h3>
            <div className="flex items-center gap-3 mb-3 text-sm flex-wrap">
              <span className="text-ink-soft">Stage:</span> <span className="font-medium capitalize">{leadMeta.stage}</span>
              <span className="text-ink-soft">Score:</span> <span className="font-medium">{leadMeta.score}/100</span>
              <a href={`/admin/leads/${leadMeta.leadId}`} className="ml-auto text-xs text-walnut hover:underline">Open in CRM →</a>
            </div>
            <pre className="text-xs bg-paper rounded-md p-3 overflow-x-auto">{JSON.stringify(leadState, null, 2)}</pre>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface p-4">
            <h3 className="font-medium mb-1 text-sm">Lead state</h3>
            <p className="text-xs text-ink-soft">No lead yet — appears after the first message.</p>
          </div>
        )}

        <div className="rounded-lg border border-border bg-surface p-4 max-h-80 overflow-y-auto">
          <h3 className="font-medium mb-2 text-sm">Agent activity (tool calls)</h3>
          {messages.filter((m) => m.toolCalls && m.toolCalls.length > 0).length === 0 && (
            <p className="text-xs text-ink-soft">No tool calls yet — they will appear here as the agent uses them.</p>
          )}
          <div className="space-y-2">
            {messages.flatMap((m) =>
              (m.toolCalls ?? []).map((tc, i) => (
                <details key={`${m.id}-${i}`} className="rounded bg-paper px-2 py-1.5 text-xs">
                  <summary className="cursor-pointer font-mono">{tc.name}</summary>
                  <div className="mt-1.5">
                    <div className="text-ink-soft mb-0.5">Input</div>
                    <pre className="whitespace-pre-wrap break-all mb-1.5">{JSON.stringify(tc.input, null, 2)}</pre>
                    <div className="text-ink-soft mb-0.5">Result</div>
                    <pre className="whitespace-pre-wrap break-all">{JSON.stringify(tc.output, null, 2)}</pre>
                  </div>
                </details>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
