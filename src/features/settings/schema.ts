import { z } from "zod";

// Every key that can be stored in SiteSetting. Only PUBLIC_SETTING_KEYS may reach visitors.
export const SETTING_DEFINITIONS = {
  "contact.telegramUrl": { public: true, schema: z.union([z.literal(""), z.url().refine((v) => /^https:\/\/(t\.me|telegram\.me)\//.test(v), "لینک تلگرام باید با https://t.me/ شروع شود.")]), default: "" },
  "contact.discordUrl": { public: true, schema: z.union([z.literal(""), z.url().refine((v) => /^https:\/\/(discord\.gg|discord\.com\/invite)\//.test(v), "لینک دیسکورد باید دعوت‌نامه واقعی و https باشد.")]), default: "" },
  "contact.supportHours": { public: true, schema: z.string().max(200), default: "" },
  "content.intro": { public: true, schema: z.string().max(1000), default: "" },
  "content.faq": {
    public: true,
    schema: z.array(z.object({ question: z.string().min(1).max(200), answer: z.string().min(1).max(2000) })).max(30),
    default: [] as { question: string; answer: string }[],
  },
  "payments.manualEnabled": { public: true, schema: z.boolean(), default: false },
  "orders.reservationMinutes": { public: true, schema: z.number().int().min(5).max(1440), default: 30 },
  "accounts.showSold": { public: true, schema: z.boolean(), default: false },
} as const;

export type SettingKey = keyof typeof SETTING_DEFINITIONS;
export const SETTING_KEYS = Object.keys(SETTING_DEFINITIONS) as SettingKey[];
export const PUBLIC_SETTING_KEYS = SETTING_KEYS.filter((key) => SETTING_DEFINITIONS[key].public);
