import { describe, expect, it } from "vitest";
import { calculateGoldPriceToman } from "@/lib/money";

describe("calculateGoldPriceToman (ceil(Q*P/U))", () => {
  it("rounds up partial amounts to whole toman", () => {
    // 1000 gold at 7 toman per 3 gold: 1000*7/3 = 2333.33 -> 2334
    expect(calculateGoldPriceToman({ quantityGold: 1000, unitAmountGold: 3, unitPriceToman: 7 })).toBe(2334);
  });
  it("returns exact result when divisible", () => {
    expect(calculateGoldPriceToman({ quantityGold: 2000, unitAmountGold: 1000, unitPriceToman: 150_000 })).toBe(300_000);
  });
  it("stays exact for large values where floats drift", () => {
    expect(calculateGoldPriceToman({ quantityGold: 9_007_199, unitAmountGold: 1, unitPriceToman: 3 })).toBe(27_021_597);
  });
  it("rejects invalid inputs", () => {
    expect(() => calculateGoldPriceToman({ quantityGold: 0, unitAmountGold: 1000, unitPriceToman: 1 })).toThrow(RangeError);
    expect(() => calculateGoldPriceToman({ quantityGold: 1.5, unitAmountGold: 1000, unitPriceToman: 1 })).toThrow(RangeError);
    expect(() => calculateGoldPriceToman({ quantityGold: 10, unitAmountGold: 0, unitPriceToman: 1 })).toThrow(RangeError);
  });
});
