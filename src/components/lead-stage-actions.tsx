"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function LeadStageActions({ leadId, currentStage }: { leadId: number; currentStage: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  if (currentStage === "won" || currentStage === "lost") return null;

  async function setStage(stage: "won" | "lost") {
    setPending(stage);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex gap-2">
      <Button variant="secondary" disabled={pending !== null} onClick={() => setStage("won")}>
        {pending === "won" ? "Marking…" : "Mark Won"}
      </Button>
      <Button variant="danger" disabled={pending !== null} onClick={() => setStage("lost")}>
        {pending === "lost" ? "Marking…" : "Mark Lost"}
      </Button>
    </div>
  );
}
