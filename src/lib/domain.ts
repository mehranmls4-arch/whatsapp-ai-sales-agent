export type BusinessDomain = "auto_repair" | "furniture";

/**
 * Active domain for this deployment. Defaults to "auto_repair" for the
 * Demo Auto Care Houston campaign build; set BUSINESS_DOMAIN=furniture
 * to switch back to the original NovaHome furniture demo.
 */
export function getBusinessDomain(): BusinessDomain {
  const raw = (process.env.BUSINESS_DOMAIN ?? process.env.NEXT_PUBLIC_BUSINESS_DOMAIN ?? "auto_repair")
    .trim()
    .toLowerCase();
  return raw === "furniture" ? "furniture" : "auto_repair";
}

export function isAutoRepairDomain(): boolean {
  return getBusinessDomain() === "auto_repair";
}
