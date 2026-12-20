import "server-only";
import { headers } from "next/headers";

/** Best-effort client address for rate limiting. Trust depends on the reverse proxy setup (see README). */
export async function getClientAddress(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}

/** Only allow redirects to internal paths such as /dashboard. */
export function safeInternalPath(candidate: unknown, fallback = "/dashboard"): string {
  if (typeof candidate !== "string") return fallback;
  if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.startsWith("/\\")) return fallback;
  if (candidate.includes("\n") || candidate.includes("\r")) return fallback;
  if (candidate.startsWith("/login") || candidate.startsWith("/register")) return fallback;
  return candidate;
}
