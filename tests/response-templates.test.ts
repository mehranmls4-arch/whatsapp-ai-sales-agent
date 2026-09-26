import { describe, expect, it } from "vitest";
import { craftClarifyingQuestion, craftFinalReply, craftRecommendationText } from "../src/lib/ai/response-templates";

describe("craftClarifyingQuestion", () => {
  it("asks for the category first when nothing is known", () => {
    expect(craftClarifyingQuestion({})).toMatch(/what are you shopping for/i);
  });

  it("asks for budget once category is known", () => {
    expect(craftClarifyingQuestion({ product_category: "bed" })).toMatch(/budget/i);
  });

  it("asks for location once category and budget are known", () => {
    const q = craftClarifyingQuestion({ product_category: "bed", budget_max: 100000 });
    expect(q).toMatch(/city/i);
  });
});

describe("craftRecommendationText", () => {
  it("never invents a product when the list is empty", () => {
    const text = craftRecommendationText({ product_category: "sofa" }, []);
    expect(text).toMatch(/don't have an exact match/i);
  });

  it("lists only the products actually passed in, with their real prices", () => {
    const text = craftRecommendationText({ product_category: "sofa" }, [
      { name: "Milano 3-Seater", price: 145000, sku: "SOF-001", stock_status: "in_stock" },
    ]);
    expect(text).toContain("Milano 3-Seater");
    expect(text).toContain("145,000");
    expect(text).toContain("SOF-001");
  });

  it("flags out-of-stock items instead of hiding the fact", () => {
    const text = craftRecommendationText({ product_category: "sofa" }, [
      { name: "Toscana 4-Seater", price: 210000, sku: "SOF-006", stock_status: "out_of_stock" },
    ]);
    expect(text).toMatch(/out of stock/i);
  });
});

describe("craftFinalReply", () => {
  it("prioritizes a human handoff message over anything else", () => {
    const text = craftFinalReply({}, [{ name: "human_handoff", input: {}, output: { status: "open" } }]);
    expect(text).toMatch(/connecting you with one of our team members/i);
  });
});
