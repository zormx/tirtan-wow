// Integer-only money calculations. All amounts are whole Toman.

/**
 * Final price for `quantityGold` when `unitPriceToman` is the price of `unitAmountGold` gold.
 * Formula: ceil(Q * P / U), computed with BigInt to avoid floating-point drift.
 */
export function calculateGoldPriceToman(params: {
  quantityGold: number;
  unitAmountGold: number;
  unitPriceToman: number;
}): number {
  const { quantityGold, unitAmountGold, unitPriceToman } = params;
  if (!Number.isSafeInteger(quantityGold) || quantityGold <= 0) throw new RangeError("invalid quantity");
  if (!Number.isSafeInteger(unitAmountGold) || unitAmountGold <= 0) throw new RangeError("invalid unit amount");
  if (!Number.isSafeInteger(unitPriceToman) || unitPriceToman < 0) throw new RangeError("invalid unit price");

  const numerator = BigInt(quantityGold) * BigInt(unitPriceToman);
  const denominator = BigInt(unitAmountGold);
  const result = (numerator + denominator - 1n) / denominator; // integer ceiling division
  const asNumber = Number(result);
  if (!Number.isSafeInteger(asNumber)) throw new RangeError("price out of range");
  return asNumber;
}
