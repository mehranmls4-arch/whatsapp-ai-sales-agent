import { db } from "@/db/client";
import { products } from "@/db/schema";
import Link from "next/link";
import { StagePill } from "@/components/ui/badge";
import { formatPriceOrRange, titleCase } from "@/lib/utils/format";
import { isAutoRepairDomain } from "@/lib/domain";
import { cn } from "@/lib/utils/cn";

export const dynamic = "force-dynamic";

const AUTO_CATEGORIES = ["all", "brakes", "oil_change", "diagnostics", "tires", "ac_heating", "maintenance"] as const;
const FURNITURE_CATEGORIES = ["all", "sofa", "bed", "dining_table", "wardrobe", "office_furniture"] as const;
const STOCK_STATUSES = ["all", "in_stock", "low_stock", "out_of_stock"] as const;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ category?: string; stock?: string; q?: string }> }) {
  const autoMode = isAutoRepairDomain();
  const CATEGORIES = autoMode ? AUTO_CATEGORIES : FURNITURE_CATEGORIES;
  const { category, stock, q } = await searchParams;
  let rows = await db.select().from(products).orderBy(products.category, products.price);

  if (category && category !== "all") rows = rows.filter((p) => p.category === category);
  if (stock && stock !== "all") rows = rows.filter((p) => p.stockStatus === stock);
  if (q) {
    const needle = q.toLowerCase();
    rows = rows.filter((p) => p.name.toLowerCase().includes(needle) || p.sku.toLowerCase().includes(needle) || p.description.toLowerCase().includes(needle));
  }

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">{autoMode ? "Service Catalog" : "Product Catalog"}</h1>
        <p className="mt-1 text-sm text-ink-soft">
          {autoMode
            ? "Estimate ranges only. The AI advisor can only quote ranges from this catalog and never gives binding quotes."
            : "The AI agent can only search and recommend what actually exists here. Nothing is invented at chat time."}
        </p>
      </div>

      <form className="flex flex-wrap items-center gap-3" method="get">
        {category && category !== "all" && <input type="hidden" name="category" value={category} />}
        {stock && stock !== "all" && <input type="hidden" name="stock" value={stock} />}
        <input type="text" name="q" defaultValue={q ?? ""} placeholder="Search name, SKU, or description…" className="rounded-md border border-border px-3 py-1.5 text-sm w-72" />
        <button type="submit" className="rounded-md bg-walnut text-white px-3.5 py-1.5 text-sm font-medium hover:bg-walnut/90">Search</button>
        {q && <Link href="/admin/products" className="text-sm text-ink-soft hover:underline">Clear</Link>}
      </form>

      <div className="flex flex-wrap gap-4">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <Link key={c} href={c === "all" ? "/admin/products" : `/admin/products?category=${c}`}
              className={cn("rounded-full px-3 py-1 text-xs capitalize", (category ?? "all") === c ? "bg-walnut text-white" : "bg-paper text-ink-soft hover:bg-brass-soft")}>
              {titleCase(c)}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STOCK_STATUSES.map((s) => (
            <Link key={s} href={s === "all" ? "/admin/products" : `/admin/products?stock=${s}`}
              className={cn("rounded-full px-3 py-1 text-xs capitalize", (stock ?? "all") === s ? "bg-walnut text-white" : "bg-paper text-ink-soft hover:bg-brass-soft")}>
              {titleCase(s)}
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-paper text-ink-soft text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">SKU</th>
              <th className="text-left px-4 py-2.5 font-medium">Name</th>
              <th className="text-left px-4 py-2.5 font-medium">Category</th>
              <th className="text-left px-4 py-2.5 font-medium">Price</th>
              <th className="text-left px-4 py-2.5 font-medium">Stock</th>
              <th className="text-left px-4 py-2.5 font-medium">Attributes</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-ink-soft">No products match this filter.</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-border hover:bg-paper/60">
                <td className="px-4 py-2.5 font-mono text-xs text-ink-soft">{p.sku}</td>
                <td className="px-4 py-2.5 font-medium">{p.name}</td>
                <td className="px-4 py-2.5 text-ink-soft">{titleCase(p.category)}</td>
                <td className="px-4 py-2.5 tabular-nums">{formatPriceOrRange(p.price, p.attributes)}</td>
                <td className="px-4 py-2.5"><StagePill value={p.stockStatus} /></td>
                <td className="px-4 py-2.5 text-xs text-ink-soft">
                  {Object.entries(p.attributes ?? {}).map(([k, v]) => `${k}: ${v}`).join(" · ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
