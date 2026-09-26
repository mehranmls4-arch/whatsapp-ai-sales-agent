"use client";

import { useEffect, useState } from "react";
import { StagePill } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils/format";
import Link from "next/link";

interface ConversationSummary {
  id: number; status: string; customerName: string | null; customerWhatsapp: string;
  lastMessage: string | null; lastMessageAt: string; leadId: number | null; leadStage: string | null; leadScore: number | null;
}

interface MessageRow { id: number; direction: string; sender: string; content: string; createdAt: string }
interface ToolCallRow { id: number; toolName: string; input: unknown; output: unknown }
interface AgentRunRow { id: number; userMessage: string; finalResponse: string; provider: string; model: string | null; latencyMs: number | null; createdAt: string; toolCalls: ToolCallRow[] }

export function ConversationsInbox({ initial }: { initial: ConversationSummary[] }) {
  const [conversations] = useState(initial);
  const [selectedId, setSelectedId] = useState<number | null>(initial[0]?.id ?? null);
  const [detail, setDetail] = useState<{ _id: number; messages: MessageRow[]; agentRuns: AgentRunRow[]; lead: Record<string, unknown> | null } | null>(null);
  const [tab, setTab] = useState<"transcript" | "activity">("transcript");
  const loading = selectedId !== null && detail?._id !== selectedId;

  useEffect(() => {
    if (selectedId === null) return;
    let cancelled = false;
    fetch(`/api/conversations/${selectedId}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) setDetail({ ...d, _id: selectedId });
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const selected = conversations.find((c) => c.id === selectedId);

  return (
    <div className="grid md:grid-cols-[320px_1fr] gap-4 h-[70vh] min-h-[520px]">
      <div className="rounded-lg border border-border bg-surface overflow-y-auto">
        {conversations.length === 0 && <p className="p-4 text-sm text-ink-soft">No conversations yet.</p>}
        {conversations.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedId(c.id)}
            className={`w-full text-left px-4 py-3 border-b border-border last:border-0 transition-colors ${selectedId === c.id ? "bg-brass-soft" : "hover:bg-paper"}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-sm truncate">{c.customerName ?? c.customerWhatsapp}</span>
              <StagePill value={c.status} />
            </div>
            <p className="text-xs text-ink-soft truncate mt-0.5">{c.lastMessage ?? "No messages yet"}</p>
            <div className="flex items-center justify-between mt-1">
              <span className="text-[11px] text-ink-soft">{formatRelativeTime(c.lastMessageAt)}</span>
              {c.leadStage && <span className="text-[11px] text-ink-soft capitalize">{c.leadStage} · {c.leadScore}</span>}
            </div>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-surface flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex items-center justify-center text-sm text-ink-soft">Select a conversation to view it.</div>
        ) : (
          <>
            <div className="border-b border-border px-4 py-3 flex items-center justify-between">
              <div>
                <div className="font-medium">{selected.customerName ?? selected.customerWhatsapp}</div>
                <div className="text-xs text-ink-soft">{selected.customerWhatsapp}</div>
              </div>
              <div className="flex items-center gap-3">
                {selected.leadId && <Link href={`/admin/leads/${selected.leadId}`} className="text-xs text-walnut hover:underline">Open lead →</Link>}
                <StagePill value={selected.status} />
              </div>
            </div>
            <div className="border-b border-border px-4 flex gap-4 text-sm">
              <button onClick={() => setTab("transcript")} className={`py-2 border-b-2 ${tab === "transcript" ? "border-walnut text-walnut font-medium" : "border-transparent text-ink-soft"}`}>Transcript</button>
              <button onClick={() => setTab("activity")} className={`py-2 border-b-2 ${tab === "activity" ? "border-walnut text-walnut font-medium" : "border-transparent text-ink-soft"}`}>Agent activity</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {loading && <p className="text-sm text-ink-soft">Loading…</p>}
              {!loading && tab === "transcript" && (
                <div className="space-y-2">
                  {(detail?.messages ?? []).map((m) => (
                    <div key={m.id} className={m.direction === "inbound" ? "flex justify-end" : "flex justify-start"}>
                      <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${m.direction === "inbound" ? "bg-sage-soft" : "bg-paper"}`}>
                        <div>{m.content}</div>
                        <div className="mt-1 text-[10px] uppercase tracking-wide text-ink-soft">{m.sender.replace(/_/g, " ")} · {formatRelativeTime(m.createdAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {!loading && tab === "activity" && (
                <div className="space-y-3">
                  {(detail?.agentRuns ?? []).length === 0 && <p className="text-sm text-ink-soft">No AI agent turns recorded for this conversation.</p>}
                  {(detail?.agentRuns ?? []).map((run) => (
                    <div key={run.id} className="rounded-md border border-border p-3 text-sm">
                      <div className="text-xs text-ink-soft mb-1.5">{formatRelativeTime(run.createdAt)} · {run.provider}{run.model ? ` (${run.model})` : ""}{run.latencyMs ? ` · ${run.latencyMs}ms` : ""}</div>
                      {run.toolCalls.length === 0 ? (
                        <p className="text-ink-soft text-xs">No tools called this turn — replied directly.</p>
                      ) : (
                        <ul className="space-y-1 text-xs">
                          {run.toolCalls.map((tc) => (
                            <li key={tc.id} className="font-mono">Tool: {tc.toolName}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
