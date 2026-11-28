export function formatPKR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return "—";
  return `PKR ${amount.toLocaleString()}`;
}

export function formatPriceOrRange(
  amount: number | null | undefined,
  attributes?: Record<string, string | number | boolean> | null
): string {
  const min = attributes?.estimateMin;
  const max = attributes?.estimateMax;
  if (typeof min === "number" && typeof max === "number") {
    return `$${min.toLocaleString()}-$${max.toLocaleString()} (est.)`;
  }
  if (attributes?.currency === "USD" && typeof amount === "number") {
    return `$${amount.toLocaleString()}`;
  }
  return formatPKR(amount);
}

export function formatRelativeTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

export function titleCase(s: string | null | undefined): string {
  if (!s) return "—";
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
