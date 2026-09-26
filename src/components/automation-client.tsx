"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type Rule = {
  id: number; name: string; trigger: string; action: string; enabled: boolean;
  config: Record<string, unknown>;
};

export function AutomationClient({ initialRules }: { initialRules: Rule[] }) {
  const router = useRouter();
  const [rules, setRules] = useState(initialRules);
  const [tickResult, setTickResult] = useState<string | null>(null);
  const [ticking, setTicking] = useState(false);
  const [minutesAhead, setMinutesAhead] = useState(60);

  async function toggle(id: number, enabled: boolean) {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled } : r)));
    await fetch("/api/automation", {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, enabled }),
    });
    router.refresh();
  }

  async function runTick() {
    setTicking(true);
    setTickResult(null);
    try {
      const res = await fetch("/api/automation/run", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ simulateMinutesAhead: minutesAhead }),
      });
      const data = await res.json();
      setTickResult(`Scheduled follow-ups for ${data.scheduledLeadIds.length} lead(s); sent ${data.sentFollowUpIds.length} due follow-up(s).`);
      router.refresh();
    } finally {
      setTicking(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-border bg-surface p-4">
        <h2 className="font-medium mb-1">Simulate time passing</h2>
        <p className="text-sm text-ink-soft mb-3">
          Follow-ups schedule for real, but you don&apos;t have to wait real minutes to see them fire — fast-forward the clock for this demo.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <label className="text-sm text-ink-soft flex items-center gap-2">
            Fast-forward
            <input
              type="number" value={minutesAhead} min={0}
              onChange={(e) => setMinutesAhead(Number(e.target.value))}
              className="w-20 rounded-md border border-border px-2 py-1 text-sm"
            />
            minutes
          </label>
          <Button onClick={runTick} disabled={ticking}>{ticking ? "Running…" : "Run automation tick"}</Button>
        </div>
        {tickResult && <p className="mt-3 text-sm text-sage">{tickResult}</p>}
      </div>

      <div className="rounded-lg border border-border bg-surface overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-paper text-ink-soft text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">Rule</th>
              <th className="text-left px-4 py-2.5 font-medium">Trigger</th>
              <th className="text-left px-4 py-2.5 font-medium">Action</th>
              <th className="text-left px-4 py-2.5 font-medium">Config</th>
              <th className="text-left px-4 py-2.5 font-medium">Enabled</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id} className="border-t border-border">
                <td className="px-4 py-2.5 font-medium">{rule.name}</td>
                <td className="px-4 py-2.5 text-ink-soft font-mono text-xs">{rule.trigger}</td>
                <td className="px-4 py-2.5 text-ink-soft font-mono text-xs">{rule.action}</td>
                <td className="px-4 py-2.5 text-ink-soft text-xs">{Object.keys(rule.config).length > 0 ? JSON.stringify(rule.config) : "—"}</td>
                <td className="px-4 py-2.5">
                  <button
                    onClick={() => toggle(rule.id, !rule.enabled)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${rule.enabled ? "bg-sage" : "bg-border"}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${rule.enabled ? "translate-x-4.5" : "translate-x-1"}`} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
