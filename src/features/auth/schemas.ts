import { z } from "zod";
import { normalizeEmail, normalizeIranMobile, cleanText } from "@/lib/normalize";
import { PREFERRED_CONTACTS, PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "@/lib/domain/constants";

const optionalText = (max: number) => z.string().optional().transform((value) => cleanText(value ?? "", max));

const passwordField = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `رمز عبور باید حداقل ${PASSWORD_MIN_LENGTH} کاراکتر باشد.`)
  .refine((value) => Buffer.byteLength(value, "utf8") <= PASSWORD_MAX_BYTES, `رمز عبور نباید بیشتر از ${PASSWORD_MAX_BYTES} بایت باشد.`);

/** Contact fields: at least one of email or mobile is required. Both are optional individually. */
export const registerSchema = z
  .object({
    displayName: optionalText(60),
    email: z.string().optional().default(""),
    phone: z.string().optional().default(""),
    password: passwordField,
    passwordConfirm: z.string(),
    acceptTerms: z.literal("on", { message: "پذیرش شرایط استفاده الزامی است." }),
  })
  .superRefine((data, ctx) => {
    const email = data.email.trim() ? normalizeEmail(data.email) : null;
    const phone = data.phone.trim() ? normalizeIranMobile(data.phone) : null;
    if (!data.email.trim() && !data.phone.trim()) {
      ctx.addIssue({ code: "custom", path: ["email"], message: "حداقل ایمیل یا شماره موبایل را وارد کنید." });
    }
    if (data.email.trim() && !email) ctx.addIssue({ code: "custom", path: ["email"], message: "ایمیل معتبر نیست." });
    if (data.phone.trim() && !phone) ctx.addIssue({ code: "custom", path: ["phone"], message: "شماره موبایل معتبر نیست. نمونه: 09123456789" });
    if (data.password !== data.passwordConfirm) {
      ctx.addIssue({ code: "custom", path: ["passwordConfirm"], message: "تأیید رمز عبور با رمز یکسان نیست." });
    }
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, "ایمیل یا شماره موبایل را وارد کنید.").max(254),
  password: z.string().min(1, "رمز عبور را وارد کنید.").max(200),
  next: z.string().optional().default("/dashboard"),
});

export const profileSchema = z.object({
  displayName: optionalText(60),
  email: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  telegramId: optionalText(64),
  discordId: optionalText(64),
  preferredContact: z.enum(PREFERRED_CONTACTS, { message: "روش ارتباط ترجیحی نامعتبر است." }),
  currentPassword: z.string().optional().default(""),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "رمز فعلی را وارد کنید."),
    newPassword: passwordField,
    newPasswordConfirm: z.string(),
  })
  .refine((data) => data.newPassword === data.newPasswordConfirm, {
    path: ["newPasswordConfirm"],
    message: "تأیید رمز جدید با رمز یکسان نیست.",
  });
