/**
 * Creates one idempotency key for a form instance. Called once per mount (via useState),
 * so a double submit sends the same key and the server returns the first order.
 * Uses getRandomValues because crypto.randomUUID is unavailable on non-HTTPS origins.
 */
export function newIdempotencyKey(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
