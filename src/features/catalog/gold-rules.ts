// Gold quantity rules and quoting. Pure functions so they can be tested without a database.
import { calculateGoldPriceToman } from "@/lib/money";
import { toLatinDigits } from "@/lib/normalize";

export type GoldOfferRules = {
  unitAmount: number;
  unitPriceToman: number | null;
  requiresInquiry: boolean;
  minAmount: number;
  maxAmount: number;
  stepAmount: number;
  stockAmount: number;
  reservedAmount: number;
  isActive: boolean;
};

export type GoldOfferStatus = "INACTIVE" | "OUT_OF_STOCK" | "INQUIRY" | "AVAILABLE";

export function goldOfferStatus(offer: GoldOfferRules): GoldOfferStatus {
  if (!offer.isActive) return "INACTIVE";
  if (offer.requiresInquiry || offer.unitPriceToman === null) {
    return offer.stockAmount - offer.reservedAmount > 0 ? "INQUIRY" : "OUT_OF_STOCK";
  }
  return offer.stockAmount - offer.reservedAmount > 0 ? "AVAILABLE" : "OUT_OF_STOCK";
}

export function availableGold(offer: Pick<GoldOfferRules, "stockAmount" | "reservedAmount">): number {
  return Math.max(0, offer.stockAmount - offer.reservedAmount);
}

/** Parses a user-entered whole number (Persian/Arabic digits accepted). Returns null when invalid. */
export function parseWholeNumber(input: string): number | null {
  const value = toLatinDigits(input).trim().replace(/[,٬\u066c]/g, "");
  if (!/^\d{1,12}$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export type GoldQuantityCheck = { ok: true; quantity: number } | { ok: false; reason: string };

export function validateGoldQuantity(offer: GoldOfferRules, rawInput: string): GoldQuantityCheck {
  const quantity = parseWholeNumber(rawInput);
  if (quantity === null) return { ok: false, reason: "مقدار گلد را با عدد صحیح وارد کنید." };
  if (quantity < offer.minAmount) return { ok: false, reason: `حداقل سفارش ${offer.minAmount.toLocaleString("fa-IR")} گلد است.` };
  if (quantity > offer.maxAmount) return { ok: false, reason: `حداکثر سفارش ${offer.maxAmount.toLocaleString("fa-IR")} گلد است.` };
  if ((quantity - offer.minAmount) % offer.stepAmount !== 0) {
    return { ok: false, reason: `مقدار سفارش باید با گام ${offer.stepAmount.toLocaleString("fa-IR")} گلد از حداقل جلو برود.` };
  }
  if (quantity > availableGold(offer)) {
    return { ok: false, reason: "موجودی کافی برای این مقدار وجود ندارد." };
  }
  return { ok: true, quantity };
}

export function quoteGold(offer: GoldOfferRules, quantity: number): { totalToman: number | null; unitPriceToman: number | null } {
  if (offer.requiresInquiry || offer.unitPriceToman === null) return { totalToman: null, unitPriceToman: null };
  const totalToman = calculateGoldPriceToman({
    quantityGold: quantity,
    unitAmountGold: offer.unitAmount,
    unitPriceToman: offer.unitPriceToman,
  });
  return { totalToman, unitPriceToman: offer.unitPriceToman };
}
