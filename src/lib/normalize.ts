// Input normalization for identifiers and Persian/Arabic digits.

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Converts Persian and Arabic-Indic digits to ASCII digits. */
export function toLatinDigits(input: string): string {
  let output = "";
  for (const char of input) {
    const persianIndex = PERSIAN_DIGITS.indexOf(char);
    const arabicIndex = ARABIC_DIGITS.indexOf(char);
    if (persianIndex >= 0) output += String(persianIndex);
    else if (arabicIndex >= 0) output += String(arabicIndex);
    else output += char;
  }
  return output;
}

/**
 * Normalizes an Iranian mobile number to the 09XXXXXXXXX format.
 * Accepts: 09xxxxxxxxx, 9xxxxxxxxx, +98 9xx..., 0098 9xx..., with spaces, dashes or Persian digits.
 * Returns null when the input is not a valid mobile number.
 */
export function normalizeIranMobile(input: string): string | null {
  let value = toLatinDigits(input).trim().replace(/[\s\-().\u200c\u200f\u202a-\u202e]/g, "");
  if (value.startsWith("+")) value = value.slice(1);
  if (value.startsWith("0098")) value = value.slice(4);
  else if (value.startsWith("98") && value.length === 12) value = value.slice(2);
  if (/^9\d{9}$/.test(value)) value = `0${value}`;
  return /^09\d{9}$/.test(value) ? value : null;
}

/** Lowercases and trims an email. Returns null if the shape is clearly invalid. */
export function normalizeEmail(input: string): string | null {
  const value = toLatinDigits(input).trim().toLowerCase();
  if (value.length === 0 || value.length > 254) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

/** Converts a short free-text field to a trimmed value, or null when empty. */
export function cleanText(input: unknown, maxLength: number): string | null {
  if (typeof input !== "string") return null;
  const value = input.replace(/\u0000/g, "").trim();
  if (value.length === 0) return null;
  return value.slice(0, maxLength);
}
