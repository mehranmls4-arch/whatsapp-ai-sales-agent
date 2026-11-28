import { and, eq, lte } from "drizzle-orm";
import { db } from "../../db/client";
import { products } from "../../db/schema";
import type { ProductRow } from "./search";
export type { ProductRow } from "./search";
import type { RecommendProductsInput } from "../validation/schemas";

export interface RankedProduct {
  product: ProductRow;
  matchScore: number;
  matchReasons: string[];
}

/**
 * Pure ranking function, kept separate from the DB fetch above so it
 * can be unit-tested without a database connection.
 */
export function rankCandidates(
  candidates: ProductRow[],
  input: Pick<RecommendProductsInput, "budget_max" | "preferred_size">
): RankedProduct[] {
  const ranked: RankedProduct[] = candidates.map((product) => {
    let score = 0;
    const reasons: string[] = [];

    if (product.stockStatus === "in_stock") {
      score += 30;
      reasons.push("in stock");
    } else if (product.stockStatus === "low_stock") {
      score += 15;
      reasons.push("limited stock remaining");
    }

    if (typeof input.budget_max === "number") {
      if (product.price <= input.budget_max) {
        score += 30;
        const value = product.price / input.budget_max;
        score += Math.round(15 * Math.min(value, 0.95));
        reasons.push("within stated budget");
      } else {
        reasons.push("slightly above stated budget");
      }
    } else {
      score += 15;
    }

    if (input.preferred_size) {
      const attrSize = String(product.attributes?.size ?? "").toLowerCase();
      const attrPosition = String(product.attributes?.position ?? "").toLowerCase();
      const wanted = input.preferred_size.toLowerCase();
      if (attrSize && (attrSize.includes(wanted) || wanted.includes(attrSize))) {
        score += 25;
        reasons.push(`matches preferred size (${input.preferred_size})`);
      } else if (attrPosition) {
        const wantsBoth = wanted.includes("front & rear") || wanted.includes("both");
        const wantsFront = !wantsBoth && wanted.includes("front");
        const wantsRear = !wantsBoth && wanted.includes("rear");
        if (
          (wantsBoth && attrPosition === "both") ||
          (wantsFront && attrPosition === "front") ||
          (wantsRear && attrPosition === "rear")
        ) {
          score += 25;
          reasons.push(`matches service position (${attrPosition})`);
        }
      }
    }

    return { product, matchScore: score, matchReasons: reasons };
  });

  ranked.sort((a, b) => b.matchScore - a.matchScore);
  return ranked;
}

export async function recommendProducts(input: RecommendProductsInput): Promise<RankedProduct[]> {
  const conditions = [];
  if (input.category) conditions.push(eq(products.category, input.category));
  if (typeof input.budget_max === "number") conditions.push(lte(products.price, input.budget_max * 1.15));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const candidates = await db.select().from(products).where(where).limit(50);

  const ranked = rankCandidates(candidates, input);
  return ranked.slice(0, input.limit ?? 3);
}
