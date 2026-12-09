import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { convertToBase, packagingShortage, requiredBase, usageDemand } from "../src/modules/packaging/packaging.logic";

describe("inventory usage", () => {
  it("keeps piece packaging and adds grams of sauce for the same item", () => {
    const demand = usageDemand([
      {
        quantity: 2,
        packagingUses: [
          { inventoryId: "burger-box", quantity: 1, unit: "pcs" },
          { inventoryId: "korean-sauce", quantity: 10, unit: "g" },
        ],
      },
    ]);
    assert.equal(requiredBase(demand.get("burger-box") || [], "pcs"), 2);
    assert.equal(requiredBase(demand.get("korean-sauce") || [], "g"), 20);
  });

  it("treats one litre as 1000 grams", () => {
    assert.equal(convertToBase(1, "l", "g"), 1000);
    assert.equal(convertToBase(10, "g", "g"), 10);
  });

  it("describes a shortage in the stock unit", () => {
    assert.equal(
      packagingShortage("Korean Sauce", "g", 5, 10),
      "Insufficient stock: Korean Sauce. Available: 5 g. Required: 10 g.",
    );
  });
});
