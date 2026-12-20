import "server-only";
import { AppError } from "@/lib/errors";

/** Converts an unknown thrown value to a message that is safe to show. Logs the real error. */
export function toSafeMessage(error: unknown, context: string): string {
  if (error instanceof AppError) return error.message;
  console.error(`[${context}]`, error instanceof Error ? error.message : "unknown error");
  return "خطایی رخ داد. لطفاً دوباره تلاش کنید. اگر مشکل ادامه داشت، از پشتیبانی کمک بگیرید.";
}
