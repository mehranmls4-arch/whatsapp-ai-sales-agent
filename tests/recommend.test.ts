import { describe, expect, it } from "vitest";
import { rankCandidates, type ProductRow } from "../src/lib/catalog/recommend";

function makeProduct(overrides: Partial<ProductRow>): ProductRow {
  return {
    id: 1, sku: "TEST-001", name: "Test Product", category: "sofa", price: 100000,
    attributes: {}, description: "test", imageUrl: null, stockStatus: "in_stock",
    createdAt: new Date(),
    ...overrides,
  } as ProductRow;
}

describe("rankCandidates", () => {
  it("ranks an in-stock, within-budget product above an out-of-stock one", () => {
    const inStock = makeProduct({ id: 1, price: 90000, stockStatus: "in_stock" });
    const outOfStock = makeProduct({ id: 2, price: 90000, stockStatus: "out_of_stock" });
    const ranked = rankCandidates([outOfStock, inStock], { budget_max: 100000 });
    expect(ranked[0].product.id).toBe(1);
  });

  it("ranks a product over budget below one within budget", () => {
    const withinBudget = makeProduct({ id: 1, price: 95000 });
    const overBudget = makeProduct({ id: 2, price: 130000 });
    const ranked = rankCandidates([overBudget, withinBudget], { budget_max: 100000 });
    expect(ranked[0].product.id).toBe(1);
    expect(ranked[0].matchReasons).toContain("within stated budget");
    expect(ranked[1].matchReasons).toContain("slightly above stated budget");
  });

  it("boosts a product whose size attribute matches the preferred size", () => {
    const matchingSize = makeProduct({ id: 1, price: 90000, attributes: { size: "3-seater" } });
    const wrongSize = makeProduct({ id: 2, price: 90000, attributes: { size: "2-seater" } });
    const ranked = rankCandidates([wrongSize, matchingSize], { budget_max: 100000, preferred_size: "3-seater" });
    expect(ranked[0].product.id).toBe(1);
  });

  it("never fabricates a reason not backed by actual product data", () => {
    const product = makeProduct({ price: 90000, stockStatus: "low_stock" });
    const ranked = rankCandidates([product], { budget_max: 100000 });
    expect(ranked[0].matchReasons).toContain("limited stock remaining");
    expect(ranked[0].matchReasons).not.toContain("in stock");
  });
});
