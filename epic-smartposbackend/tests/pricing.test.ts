import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { priceBill } from "../src/modules/bills/pricing";

describe("bill pricing", () => {
  it("adds a takeaway parcel and rounds the payable rupee", () => {
    const priced = priceBill({
      items: [{ unitPrice: 149.4, quantity: 1, parcelCharge: 5 }],
      orderType: "TAKEAWAY",
      parcelCharge: 20,
      discountMode: "amount",
      discountInput: 0,
      taxRate: 0,
      payments: [],
    });
    assert.equal(priced.subtotal, 149.4);
    assert.equal(priced.parcelCharge, 5);
    assert.equal(priced.taxAmount, 0);
    assert.equal(priced.grandTotal, 154);
  });

  it("caps a percent discount and ignores a client total", () => {
    const priced = priceBill({
      items: [{ unitPrice: 100, quantity: 2 }],
      orderType: "DINE_IN",
      parcelCharge: 20,
      discountMode: "percent",
      discountInput: 150,
      taxRate: 0,
      payments: [{ method: "UPI", amount: 1 }],
    });
    assert.equal(priced.discount, 200);
    assert.equal(priced.grandTotal, 0);
    assert.equal(priced.change, 1);
  });

  it("accepts a split tender and returns the cash change", () => {
    const priced = priceBill({
      items: [{ unitPrice: 130, quantity: 1 }],
      orderType: "DINE_IN",
      parcelCharge: 20,
      discountMode: "amount",
      discountInput: 0,
      taxRate: 0,
      payments: [
        { method: "CASH", amount: 50 },
        { method: "CARD", amount: 50 },
        { method: "UPI", amount: 40 },
      ],
    });
    assert.equal(priced.grandTotal, 130);
    assert.equal(priced.amountPaid, 140);
    assert.equal(priced.balanceDue, 0);
    assert.equal(priced.change, 10);
  });

  it("adds a cashier extra charge on top of the items", () => {
    const priced = priceBill({
      items: [{ unitPrice: 80, quantity: 1 }],
      orderType: "DINE_IN",
      parcelCharge: 0,
      discountMode: "amount",
      discountInput: 0,
      extraCharge: 15,
      taxRate: 0,
      payments: [],
    });
    assert.equal(priced.extraCharge, 15);
    assert.equal(priced.grandTotal, 95);
  });

  it("keeps tax at zero unless a tax rate is configured", () => {
    const off = priceBill({
      items: [{ unitPrice: 100, quantity: 1 }],
      orderType: "DINE_IN",
      parcelCharge: 0,
      discountMode: "amount",
      discountInput: 0,
      taxRate: 0,
      payments: [],
    });
    assert.equal(off.taxAmount, 0);
    assert.equal(off.grandTotal, 100);
  });
});
