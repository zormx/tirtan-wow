import { describe, expect, it } from "vitest";
import { goldOfferStatus, parseWholeNumber, quoteGold, validateGoldQuantity, type GoldOfferRules } from "@/features/catalog/gold-rules";

const base: GoldOfferRules = {
  unitAmount: 1000,
  unitPriceToman: 150_000,
  requiresInquiry: false,
  minAmount: 1000,
  maxAmount: 10_000,
  stepAmount: 1000,
  stockAmount: 5000,
  reservedAmount: 0,
  isActive: true,
};

describe("parseWholeNumber", () => {
  it("accepts Persian and Arabic digits with separators", () => {
    expect(parseWholeNumber("۱,۰۰۰")).toBe(1000);
    expect(parseWholeNumber("٢٠٠٠")).toBe(2000);
  });
  it("rejects decimals, signs and text", () => {
    expect(parseWholeNumber("1.5")).toBeNull();
    expect(parseWholeNumber("-5")).toBeNull();
    expect(parseWholeNumber("abc")).toBeNull();
    expect(parseWholeNumber("")).toBeNull();
  });
});

describe("validateGoldQuantity", () => {
  it("accepts quantities on the step grid within stock", () => {
    expect(validateGoldQuantity(base, "3000")).toEqual({ ok: true, quantity: 3000 });
  });
  it("rejects below minimum, above maximum and off-step", () => {
    expect(validateGoldQuantity(base, "500").ok).toBe(false);
    expect(validateGoldQuantity(base, "20000").ok).toBe(false);
    expect(validateGoldQuantity(base, "1500").ok).toBe(false);
  });
  it("rejects quantities above available stock (stock minus reserved)", () => {
    const tight = { ...base, stockAmount: 5000, reservedAmount: 4000 };
    expect(validateGoldQuantity(tight, "2000").ok).toBe(false);
    expect(validateGoldQuantity(tight, "1000")).toEqual({ ok: true, quantity: 1000 });
  });
});

describe("quoteGold and goldOfferStatus", () => {
  it("quotes with the server formula", () => {
    expect(quoteGold(base, 1500)).toEqual({ totalToman: 225_000, unitPriceToman: 150_000 });
  });
  it("gives no firm price when inquiry is required", () => {
    const inquiry = { ...base, requiresInquiry: true };
    expect(quoteGold(inquiry, 1000)).toEqual({ totalToman: null, unitPriceToman: null });
    expect(goldOfferStatus(inquiry)).toBe("INQUIRY");
  });
  it("reports out of stock and inactive offers", () => {
    expect(goldOfferStatus({ ...base, reservedAmount: 5000 })).toBe("OUT_OF_STOCK");
    expect(goldOfferStatus({ ...base, isActive: false })).toBe("INACTIVE");
    expect(goldOfferStatus(base)).toBe("AVAILABLE");
  });
});
