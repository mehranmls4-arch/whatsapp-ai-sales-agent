import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { products } from "@/db/schema";

export async function GET() {
  const rows = await db.select().from(products).orderBy(products.category, products.price);
  return NextResponse.json({ products: rows });
}
