import { and, eq, gte, lte, ilike, or } from "drizzle-orm";
import { db } from "../../db/client";
import { products } from "../../db/schema";
import type { SearchProductsInput } from "../validation/schemas";

export type ProductRow = typeof products.$inferSelect;

export async function searchProducts(input: SearchProductsInput): Promise<ProductRow[]> {
  const conditions = [];
  if (input.category) conditions.push(eq(products.category, input.category));
  if (typeof input.budget_max === "number") conditions.push(lte(products.price, input.budget_max));
  if (typeof input.budget_min === "number") conditions.push(gte(products.price, input.budget_min));
  if (input.keyword) {
    const kw = `%${input.keyword}%`;
    conditions.push(or(ilike(products.name, kw), ilike(products.description, kw)));
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const rows = await db.select().from(products).where(where).orderBy(products.price).limit(input.limit ?? 5);
  return rows;
}

export async function catalogHasProductUnderBudget(category: string | undefined, budgetMax: number): Promise<boolean> {
  const conditions = [lte(products.price, budgetMax)];
  if (category) conditions.push(eq(products.category, category));
  const rows = await db.select({ id: products.id }).from(products).where(and(...conditions)).limit(1);
  return rows.length > 0;
}
