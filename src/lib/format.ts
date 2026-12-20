// Pure formatting helpers (safe for server and client components).

const TEHRAN_TZ = "Asia/Tehran";

const toman = new Intl.NumberFormat("fa-IR");
export function formatToman(amount: number): string {
  return `${toman.format(amount)} تومان`;
}

export function formatNumber(value: number): string {
  return toman.format(value);
}

export function formatGold(amount: number): string {
  // "G" is shown in Latin letters as the in-game unit; digits follow the Persian locale.
  return `${toman.format(amount)} G`;
}

const dateTime = new Intl.DateTimeFormat("fa-IR", {
  timeZone: TEHRAN_TZ,
  dateStyle: "medium",
  timeStyle: "short",
});

const dateOnly = new Intl.DateTimeFormat("fa-IR", {
  timeZone: TEHRAN_TZ,
  dateStyle: "medium",
});

export function formatDateTime(value: Date | string | number): string {
  return dateTime.format(new Date(value));
}

export function formatDate(value: Date | string | number): string {
  return dateOnly.format(new Date(value));
}
