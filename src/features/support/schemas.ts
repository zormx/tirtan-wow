import { z } from "zod";
import { MAX_FORM_IMAGES, PREFERRED_CONTACTS, TICKET_CATEGORIES } from "@/lib/domain/constants";
import { cleanText, normalizeEmail, normalizeIranMobile } from "@/lib/normalize";

export const ticketSchema = z.object({
  category: z.enum(TICKET_CATEGORIES.filter((c) => c !== "ACCOUNT_SALE") as [string, ...string[]], { message: "موضوع تیکت را انتخاب کنید." }),
  subject: z.string().trim().min(3, "عنوان تیکت حداقل ۳ کاراکتر باشد.").max(120, "عنوان تیکت حداکثر ۱۲۰ کاراکتر است."),
  body: z.string().trim().min(10, "متن پیام حداقل ۱۰ کاراکتر باشد.").max(4000, "متن پیام حداکثر ۴۰۰۰ کاراکتر است."),
  orderId: z.string().max(64).optional().default(""),
});

export const ticketReplySchema = z.object({
  body: z.string().trim().min(2, "متن پاسخ را وارد کنید.").max(4000, "متن پاسخ حداکثر ۴۰۰۰ کاراکتر است."),
});

const optionalInt = (min: number, max: number) =>
  z.string().optional().default("").transform((value, ctx) => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!/^\d+$/.test(trimmed)) {
      ctx.addIssue({ code: "custom", message: "عدد صحیح وارد کنید." });
      return z.NEVER;
    }
    const parsed = Number(trimmed);
    if (parsed < min || parsed > max) {
      ctx.addIssue({ code: "custom", message: `عدد باید بین ${min} و ${max} باشد.` });
      return z.NEVER;
    }
    return parsed;
  });

const currentYear = new Date().getUTCFullYear();

export const sellRequestSchema = z.object({
  displayName: z.string().optional().default("").transform((v) => cleanText(v, 60)),
  email: z.string().optional().default(""),
  phone: z.string().optional().default(""),
  telegramId: z.string().optional().default("").transform((v) => cleanText(v, 64)),
  discordId: z.string().optional().default("").transform((v) => cleanText(v, 64)),
  preferredContact: z.enum(PREFERRED_CONTACTS, { message: "روش ارتباط ترجیحی را انتخاب کنید." }),
  regionCode: z.string().min(1, "ریجن را انتخاب کنید.").max(20),
  editionSlug: z.string().min(1, "نسخه را انتخاب کنید.").max(60),
  characterCount: z.string().trim().regex(/^\d+$/, "تعداد کاراکترها را با عدد وارد کنید.").transform(Number).pipe(z.number().int().min(1, "حداقل یک کاراکتر لازم است.").max(999, "عدد وارد شده بیش از حد است.")),
  characterName: z.string().optional().default("").transform((v) => cleanText(v, 64)),
  characterClass: z.string().optional().default("").transform((v) => cleanText(v, 40)),
  level: optionalInt(1, 90),
  itemLevel: optionalInt(1, 1000),
  mountsNote: z.string().optional().default("").transform((v) => cleanText(v, 1000)),
  achievementsNote: z.string().optional().default("").transform((v) => cleanText(v, 1000)),
  transmogNote: z.string().optional().default("").transform((v) => cleanText(v, 1000)),
  armoryUrl: z.string().optional().default("").transform((v) => cleanText(v, 300)),
  createdYear: optionalInt(2004, currentYear),
  ownerClaimed: z.literal("on", { message: "تأیید مالک بودن اکانت الزامی است." }),
  restrictionsNote: z.string().optional().default("").transform((v) => cleanText(v, 2000)),
  extraNote: z.string().optional().default("").transform((v) => cleanText(v, 2000)),
  askingPriceToman: optionalInt(0, 1_000_000_000),
  acceptTerms: z.literal("on", { message: "پذیرش شرایط و هشدارها الزامی است." }),
}).superRefine((data, ctx) => {
  const hasEmail = data.email.trim() !== "";
  const hasPhone = data.phone.trim() !== "";
  if (!hasEmail && !hasPhone) {
    ctx.addIssue({ code: "custom", path: ["email"], message: "حداقل ایمیل یا شماره موبایل را وارد کنید." });
  }
  if (hasEmail && !normalizeEmail(data.email)) ctx.addIssue({ code: "custom", path: ["email"], message: "ایمیل معتبر نیست." });
  if (hasPhone && !normalizeIranMobile(data.phone)) ctx.addIssue({ code: "custom", path: ["phone"], message: "شماره موبایل معتبر نیست." });
  if (data.armoryUrl) {
    try {
      const url = new URL(data.armoryUrl);
      if (url.protocol !== "https:") throw new Error("not https");
    } catch {
      ctx.addIssue({ code: "custom", path: ["armoryUrl"], message: "لینک Armory باید یک آدرس https معتبر باشد." });
    }
  }
});

export const MAX_SELL_IMAGES = MAX_FORM_IMAGES;

export function parseSellRequestForm(formData: FormData) {
  const raw = Object.fromEntries(
    Array.from(formData.entries()).filter(([, value]) => typeof value === "string") as [string, string][],
  );
  return sellRequestSchema.safeParse(raw);
}
