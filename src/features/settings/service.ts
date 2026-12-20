import "server-only";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/server/audit";
import { PUBLIC_SETTING_KEYS, SETTING_DEFINITIONS, SETTING_KEYS, type SettingKey } from "@/features/settings/schema";

type SettingValue = (typeof SETTING_DEFINITIONS)[SettingKey]["default"];
export type SiteSettings = { [K in SettingKey]: (typeof SETTING_DEFINITIONS)[K]["default"] };

/** Reads one setting, falling back to the default when the stored value is missing or invalid. */
function parseStored(key: SettingKey, raw: string | undefined): SettingValue {
  const definition = SETTING_DEFINITIONS[key];
  if (raw === undefined) return definition.default;
  try {
    const parsed = definition.schema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data as SettingValue) : definition.default;
  } catch {
    return definition.default;
  }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const rows = await db.siteSetting.findMany({ where: { key: { in: SETTING_KEYS } } });
  const map = new Map(rows.map((row) => [row.key, row.value]));
  const result = {} as Record<SettingKey, SettingValue>;
  for (const key of SETTING_KEYS) {
    result[key] = parseStored(key, map.get(key));
  }
  return result as SiteSettings;
}

/** Only public keys. Use this for anything rendered for visitors. */
export async function getPublicSiteSettings(): Promise<Partial<SiteSettings>> {
  const all = await getSiteSettings();
  const output: Partial<Record<SettingKey, SettingValue>> = {};
  for (const key of PUBLIC_SETTING_KEYS) output[key] = all[key];
  return output as Partial<SiteSettings>;
}

export async function updateSetting(params: {
  actorId: string;
  key: SettingKey;
  value: unknown;
}): Promise<void> {
  const definition = SETTING_DEFINITIONS[params.key];
  const parsed = definition.schema.safeParse(params.value);
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "مقدار تنظیمات نامعتبر است.");
  await db.$transaction(async (tx) => {
    await tx.siteSetting.upsert({
      where: { key: params.key },
      create: { key: params.key, value: JSON.stringify(parsed.data), updatedById: params.actorId },
      update: { value: JSON.stringify(parsed.data), updatedById: params.actorId },
    });
    await writeAudit(
      { actorId: params.actorId, action: "settings.update", entityType: "SiteSetting", entityId: params.key, metadata: { key: params.key } },
      tx,
    );
  });
}
