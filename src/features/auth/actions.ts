"use server";

import { redirect } from "next/navigation";
import { authenticate, registerUser } from "@/features/auth/service";
import { changePasswordSchema, loginSchema, profileSchema, registerSchema } from "@/features/auth/schemas";
import { endAllSessionsForUser, endCurrentSession, getCurrentUser, startSession } from "@/lib/auth/session";
import { hashPassword, validatePasswordPolicy, verifyPassword } from "@/lib/auth/password";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { normalizeEmail, normalizeIranMobile } from "@/lib/normalize";
import { writeAudit } from "@/lib/server/audit";
import { getClientAddress, safeInternalPath } from "@/lib/server/request";
import { toSafeMessage } from "@/lib/server/errors";
import { type ActionState, errorState, formValues, successState, zodFieldErrors } from "@/lib/server/action-state";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { Prisma } from "@/generated/prisma/client";

function fieldsFrom(formData: FormData, keys: string[]): Record<string, string> {
  const values = formValues(formData);
  const out: Record<string, string> = {};
  for (const key of keys) out[key] = values[key] ?? "";
  return out;
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const values = fieldsFrom(formData, ["displayName", "email", "phone"]);
  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    password: formData.get("password") ?? "",
    passwordConfirm: formData.get("passwordConfirm") ?? "",
    acceptTerms: formData.get("acceptTerms") ?? undefined,
  });
  if (!parsed.success) {
    return errorState("لطفاً خطاهای فرم را برطرف کنید.", zodFieldErrors(parsed.error.issues), values);
  }
  const limit = await consumeRateLimit({ scope: "register", identifier: await getClientAddress(), limit: 10, windowSeconds: 60 * 60 });
  if (!limit.allowed) return errorState("تعداد ثبت‌نام از این شبکه زیاد است. کمی بعد دوباره تلاش کنید.", undefined, values);

  const email = parsed.data.email.trim() ? normalizeEmail(parsed.data.email) : null;
  const phone = parsed.data.phone.trim() ? normalizeIranMobile(parsed.data.phone) : null;
  try {
    const policyError = validatePasswordPolicy(parsed.data.password);
    if (policyError) return errorState(policyError, { password: policyError }, values);
    const { userId } = await registerUser({
      displayName: parsed.data.displayName,
      email,
      phone,
      password: parsed.data.password,
    });
    await startSession(userId);
  } catch (error) {
    if (error instanceof AppError) return errorState(error.message, undefined, values);
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return errorState("این اطلاعات قابل استفاده نیست.", undefined, values);
    }
    return errorState(toSafeMessage(error, "register"), undefined, values);
  }
  redirect("/dashboard?welcome=1");
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier") ?? "",
    password: formData.get("password") ?? "",
    next: formData.get("next") ?? "/dashboard",
  });
  const values = { identifier: String(formData.get("identifier") ?? ""), next: String(formData.get("next") ?? "") };
  if (!parsed.success) {
    return errorState("لطفاً اطلاعات ورود را کامل کنید.", zodFieldErrors(parsed.error.issues), values);
  }
  try {
    const user = await authenticate(parsed.data.identifier, parsed.data.password, await getClientAddress());
    await startSession(user.id);
    await writeAudit({ actorId: user.id, action: "auth.login", entityType: "User", entityId: user.id });
  } catch (error) {
    return errorState(toSafeMessage(error, "login"), undefined, values);
  }
  redirect(safeInternalPath(parsed.data.next));
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  await endCurrentSession();
  if (user) await writeAudit({ actorId: user.id, action: "auth.logout", entityType: "User", entityId: user.id });
  redirect("/");
}

export async function logoutAllAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await endAllSessionsForUser(user.id);
    await writeAudit({ actorId: user.id, action: "auth.logout_all", entityType: "User", entityId: user.id });
  }
  redirect("/login");
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return errorState("برای ادامه وارد شوید.");
  const values = { ...fieldsFrom(formData, ["displayName", "email", "phone", "telegramId", "discordId", "preferredContact"]) };
  const parsed = profileSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    telegramId: formData.get("telegramId") ?? "",
    discordId: formData.get("discordId") ?? "",
    preferredContact: formData.get("preferredContact") ?? "TICKET",
    currentPassword: formData.get("currentPassword") ?? "",
  });
  if (!parsed.success) return errorState("لطفاً خطاهای فرم را برطرف کنید.", zodFieldErrors(parsed.error.issues), values);

  const current = await db.user.findUnique({ where: { id: user.id } });
  if (!current) return errorState("حساب کاربری پیدا نشد.");

  const nextEmail = parsed.data.email.trim() ? normalizeEmail(parsed.data.email) : null;
  const nextPhone = parsed.data.phone.trim() ? normalizeIranMobile(parsed.data.phone) : null;
  if (parsed.data.email.trim() && !nextEmail) return errorState("ایمیل معتبر نیست.", { email: "ایمیل معتبر نیست." }, values);
  if (parsed.data.phone.trim() && !nextPhone) return errorState("شماره موبایل معتبر نیست.", { phone: "شماره موبایل معتبر نیست." }, values);
  if (!nextEmail && !nextPhone) return errorState("حداقل ایمیل یا شماره موبایل لازم است.", { email: "حداقل ایمیل یا موبایل لازم است." }, values);

  const contactChanged = nextEmail !== current.email || nextPhone !== current.phone;
  if (contactChanged) {
    // Sensitive change: require the current password.
    const ok = await verifyPassword(parsed.data.currentPassword, current.passwordHash);
    if (!ok) return errorState("برای تغییر ایمیل یا موبایل، رمز عبور فعلی را وارد کنید.", { currentPassword: "رمز عبور فعلی اشتباه است." }, values);
  }

  try {
    await db.user.update({
      where: { id: user.id },
      data: {
        displayName: parsed.data.displayName,
        email: nextEmail,
        phone: nextPhone,
        // A changed contact loses its verification flag; verification is not available in this version.
        emailVerified: nextEmail === current.email ? current.emailVerified : false,
        phoneVerified: nextPhone === current.phone ? current.phoneVerified : false,
        telegramId: parsed.data.telegramId ?? null,
        discordId: parsed.data.discordId ?? null,
        preferredContact: parsed.data.preferredContact,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return errorState("این ایمیل یا موبایل قبلاً برای حساب دیگری ثبت شده است.", undefined, values);
    }
    return errorState(toSafeMessage(error, "profile"), undefined, values);
  }
  await writeAudit({ actorId: user.id, action: "profile.update", entityType: "User", entityId: user.id, metadata: { contactChanged } });
  return successState("اطلاعات حساب ذخیره شد.");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) return errorState("برای ادامه وارد شوید.");
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword") ?? "",
    newPassword: formData.get("newPassword") ?? "",
    newPasswordConfirm: formData.get("newPasswordConfirm") ?? "",
  });
  if (!parsed.success) return errorState("لطفاً خطاهای فرم را برطرف کنید.", zodFieldErrors(parsed.error.issues));
  const policy = validatePasswordPolicy(parsed.data.newPassword);
  if (policy) return errorState(policy, { newPassword: policy });

  const current = await db.user.findUnique({ where: { id: user.id } });
  if (!current || !(await verifyPassword(parsed.data.currentPassword, current.passwordHash))) {
    return errorState("رمز عبور فعلی اشتباه است.", { currentPassword: "رمز عبور فعلی اشتباه است." });
  }
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    // Revoke every other session after a password change.
    await tx.session.updateMany({ where: { userId: user.id, id: { not: user.sessionId }, revokedAt: null }, data: { revokedAt: new Date() } });
    await writeAudit({ actorId: user.id, action: "auth.password_change", entityType: "User", entityId: user.id }, tx);
  });
  return successState("رمز عبور تغییر کرد و سایر نشست‌ها خارج شدند.");
}
