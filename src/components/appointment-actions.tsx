"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

const NEXT_STATUS: Record<string, { label: string; status: string }[]> = {
  pending: [{ label: "Confirm", status: "confirmed" }, { label: "Cancel", status: "cancelled" }],
  confirmed: [{ label: "Mark Completed", status: "completed" }, { label: "Cancel", status: "cancelled" }],
};

export function AppointmentActions({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const options = NEXT_STATUS[status] ?? [];
  if (options.length === 0) return null;

  async function updateStatus(newStatus: string) {
    setPending(true);
    try {
      const res = await fetch(`/api/appointments/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <Button key={o.status} variant={o.status === "cancelled" ? "danger" : "secondary"} disabled={pending} onClick={() => updateStatus(o.status)}>
          {o.label}
        </Button>
      ))}
    </div>
  );
}
