import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { dailyBillSequence, formatBillNumber } from "../src/utils/generateBillNumber";

describe("daily bill numbers", () => {
  it("continues today when the old counter has no day yet", () => {
    assert.equal(dailyBillSequence("2026-11-28", undefined, { next: 8 }), 8);
    assert.equal(formatBillNumber("ES", 8), "ES-0008");
  });

  it("starts at 1 on a new day", () => {
    assert.equal(dailyBillSequence("2026-11-29", undefined, { day: "2026-11-28", next: 9 }), 1);
    assert.equal(formatBillNumber("ES", 1), "ES-0001");
  });

  it("uses the counter already stored for today", () => {
    assert.equal(dailyBillSequence("2026-11-28", 3, { day: "2026-11-28", next: 9 }), 3);
  });
});
