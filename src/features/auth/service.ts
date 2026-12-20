import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { AppError } from "@/lib/errors";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { writeAudit } from "@/lib/server/audit";
import { normalizeEmail, normalizeIranMobile } from "@/lib/normalize";

export const LOGIN_FAILURE_MESSAGE = "ایمیل/شماره موبایل یا رمز عبور اشتباه است.";

/** Accepts an email or a mobile number and returns the normalized identifier, or null. */
export function normalizeIdentifier(input: string): { kind: "email" | "phone"; value: string } | null {
  if (input.includes("@")) {
    const email = normalizeEmail(input);
    return email ? { kind: "email", value: email } : null;
  }
  const phone = normalizeIranMobile(input);
  return phone ? { kind: "phone", value: phone } : null;
}

export async function registerUser(input: {
  displayName: string | null;
  email: string | null;
  phone: string | null;
  password: string;
}): Promise<{ userId: string }> {
  const passwordHash = await hashPassword(input.password);
  try {
    const user = await db.user.create({
      data: {
        displayName: input.displayName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        role: "USER",
        permissions: "[]",
      },
    });
    await writeAudit({ actorId: user.id, action: "auth.register", entityType: "User", entityId: user.id, metadata: { hasEmail: !!input.email, hasPhone: !!input.phone } });
    return { userId: user.id };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      // Do not reveal which contact already exists.
      throw new AppError("این اطلاعات قابل استفاده نیست. اگر قبلاً ثبت‌نام کرده‌اید، وارد حساب کاربری شوید.", "DUPLICATE_CONTACT");
    }
    throw error;
  }
}

export async function authenticate(identifierInput: string, password: string, clientAddress: string) {
  const identifier = normalizeIdentifier(identifierInput);
  if (!identifier) {
    await verifyPassword(password, null); // keep timing similar
    throw new AppError(LOGIN_FAILURE_MESSAGE, "INVALID_CREDENTIALS");
  }

  const byIdentifier = await consumeRateLimit({
    scope: "login-identifier",
    identifier: identifier.value,
    limit: 8,
    windowSeconds: 15 * 60,
  });
  const byAddress = await consumeRateLimit({ scope: "login-address", identifier: clientAddress, limit: 40, windowSeconds: 15 * 60 });
  if (!byIdentifier.allowed || !byAddress.allowed) {
    const retry = Math.max(byIdentifier.retryAfterSeconds, byAddress.retryAfterSeconds);
    throw new AppError(`تلاش‌های ورود زیاد بود. حدود ${Math.ceil(retry / 60)} دقیقه دیگر دوباره تلاش کنید.`, "RATE_LIMITED");
  }

  const user = await db.user.findFirst({
    where: identifier.kind === "email" ? { email: identifier.value } : { phone: identifier.value },
  });
  const valid = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !valid || user.disabledAt) {
    throw new AppError(LOGIN_FAILURE_MESSAGE, "INVALID_CREDENTIALS");
  }
  return user;
}
