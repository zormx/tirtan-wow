"use server";

// Form-friendly wrappers around the staff services. Each one re-checks permissions inside the service it calls.
import { cleanText } from "@/lib/normalize";
import { getCurrentUser } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/permissions";
import { toSafeMessage } from "@/lib/server/errors";
import { parseWholeNumber } from "@/features/catalog/gold-rules";
import { SETTING_DEFINITIONS, type SettingKey } from "@/features/settings/schema";
import { updateSetting } from "@/features/settings/service";
import { staffAddOrderNote, staffChangeDelivery, staffChangeOrderStatus, staffChangePayment, staffSetFirmPrice } from "@/features/orders/actions";
import { staffAddSellNoteAction, staffAddTicketNoteAction, staffReplyTicket, staffSetTicketStatusAction } from "@/features/support/actions";

export type AdminResult = { ok: boolean; message: string };

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function adminOrderStatus(formData: FormData): Promise<AdminResult> {
  return staffChangeOrderStatus(field(formData, "orderId"), field(formData, "to"));
}

export async function adminOrderDelivery(formData: FormData): Promise<AdminResult> {
  return staffChangeDelivery(field(formData, "orderId"), field(formData, "to"));
}

export async function adminOrderFirmPrice(formData: FormData): Promise<AdminResult> {
  return staffSetFirmPrice(field(formData, "orderId"), field(formData, "totalToman"));
}

export async function adminOrderPayment(formData: FormData): Promise<AdminResult> {
  return staffChangePayment(field(formData, "orderId"), field(formData, "to"), field(formData, "reference"), field(formData, "note"));
}

export async function adminOrderNote(formData: FormData): Promise<AdminResult> {
  return staffAddOrderNote(field(formData, "orderId"), field(formData, "body"));
}

export async function adminTicketReply(formData: FormData): Promise<AdminResult> {
  return staffReplyTicket(field(formData, "ticketId"), field(formData, "body"));
}

export async function adminTicketStatus(formData: FormData): Promise<AdminResult> {
  return staffSetTicketStatusAction(field(formData, "ticketId"), field(formData, "status"));
}

export async function adminTicketNote(formData: FormData): Promise<AdminResult> {
  return staffAddTicketNoteAction(field(formData, "ticketId"), field(formData, "body"));
}

export async function adminSellNote(formData: FormData): Promise<AdminResult> {
  return staffAddSellNoteAction(field(formData, "requestId"), field(formData, "body"));
}

const EDITABLE_SETTINGS: SettingKey[] = ["contact.telegramUrl", "contact.discordUrl", "contact.supportHours", "content.intro", "orders.reservationMinutes"];

/** Saves the editable public settings. Owner or admin with the "settings" permission only. */
export async function adminSaveSettings(formData: FormData): Promise<AdminResult> {
  try {
    const user = await getCurrentUser();
    requirePermission(user, "settings");
    const minutes = parseWholeNumber(field(formData, "orders.reservationMinutes"));
    if (minutes === null) return { ok: false, message: "مدت رزرو را با عدد صحیح و به دقیقه وارد کنید." };

    const values: Record<SettingKey, unknown> = {
      "contact.telegramUrl": field(formData, "contact.telegramUrl").trim(),
      "contact.discordUrl": field(formData, "contact.discordUrl").trim(),
      "contact.supportHours": cleanText(field(formData, "contact.supportHours"), 200) ?? "",
      "content.intro": cleanText(field(formData, "content.intro"), 1000) ?? "",
      "orders.reservationMinutes": minutes,
    } as Record<SettingKey, unknown>;

    for (const key of EDITABLE_SETTINGS) {
      const parsed = SETTING_DEFINITIONS[key].schema.safeParse(values[key]);
      if (!parsed.success) {
        return { ok: false, message: `${key}: ${parsed.error.issues[0]?.message ?? "مقدار نامعتبر است."}` };
      }
    }
    for (const key of EDITABLE_SETTINGS) {
      await updateSetting({ actorId: user!.id, key, value: values[key] });
    }
    return { ok: true, message: "تنظیمات ذخیره شد." };
  } catch (error) {
    return { ok: false, message: toSafeMessage(error, "admin-settings") };
  }
}
