"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/permissions";
import { toSafeMessage } from "@/lib/server/errors";
import { type ActionState, errorState, formValues, zodFieldErrors } from "@/lib/server/action-state";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { cleanText } from "@/lib/normalize";
import { addTicketMessage, createSellRequest, createTicket, staffAddSellNote, staffAddTicketNote, staffAssignTicket, staffSetTicketStatus, staffUpdateSellRequest } from "@/features/support/service";
import { ticketReplySchema, ticketSchema } from "@/features/support/schemas";
import { TICKET_STATUSES, SELL_REQUEST_STATUSES, type SellRequestStatus, type TicketStatus } from "@/lib/domain/constants";
import { db } from "@/lib/db";
import { parseWholeNumber } from "@/features/catalog/gold-rules";

export async function createTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const values = formValues(formData);
  if (!user) return errorState("برای ثبت تیکت ابتدا وارد شوید.");
  const parsed = ticketSchema.safeParse({
    category: formData.get("category") ?? "",
    subject: formData.get("subject") ?? "",
    body: formData.get("body") ?? "",
    orderId: formData.get("orderId") ?? "",
  });
  if (!parsed.success) return errorState("لطفاً خطاهای فرم را برطرف کنید.", zodFieldErrors(parsed.error.issues), values);
  const limit = await consumeRateLimit({ scope: "ticket-create", identifier: user.id, limit: 10, windowSeconds: 60 * 60 });
  if (!limit.allowed) return errorState("تعداد تیکت‌های ارسالی زیاد است. کمی بعد دوباره تلاش کنید.", undefined, values);
  let ticketId: string;
  try {
    const result = await createTicket({
      userId: user.id,
      category: parsed.data.category,
      subject: parsed.data.subject,
      body: parsed.data.body,
      orderId: cleanText(parsed.data.orderId, 64),
    });
    ticketId = result.ticketId;
  } catch (error) {
    return errorState(toSafeMessage(error, "ticket-create"), undefined, values);
  }
  redirect(`/dashboard/tickets/${ticketId}?created=1`);
}

export async function replyTicketAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const ticketId = String(formData.get("ticketId") ?? "");
  if (!user) return errorState("برای پاسخ ابتدا وارد شوید.");
  const parsed = ticketReplySchema.safeParse({ body: formData.get("body") ?? "" });
  if (!parsed.success) return errorState(parsed.error.issues[0]?.message ?? "متن پاسخ نامعتبر است.", { body: parsed.error.issues[0]?.message ?? "" }, { body: String(formData.get("body") ?? "") });
  try {
    await addTicketMessage({ ticketId, actorId: user.id, role: "USER", body: parsed.data.body });
  } catch (error) {
    return errorState(toSafeMessage(error, "ticket-reply"), undefined, { body: parsed.data.body });
  }
  return { status: "success", message: "پاسخ شما ثبت شد." };
}

export async function closeTicketAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const ticketId = String(formData.get("ticketId") ?? "");
  const ticket = await db.ticket.findFirst({ where: { id: ticketId, userId: user.id }, select: { id: true } });
  if (ticket) {
    await db.ticket.update({ where: { id: ticket.id }, data: { status: "CLOSED", closedAt: new Date() } });
  }
  redirect(`/dashboard/tickets/${ticketId}`);
}

export async function createSellRequestAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const values = formValues(formData);
  if (!user) return errorState("برای ثبت درخواست فروش، ابتدا وارد حساب شوید.", undefined, values);
  let requestId: string;
  try {
    const result = await createSellRequest({ userId: user.id, formData });
    requestId = result.requestId;
  } catch (error) {
    return errorState(toSafeMessage(error, "sell-request"), undefined, values);
  }
  redirect(`/dashboard/sell-requests/${requestId}?created=1`);
}

// ---------- Staff ----------

type StaffResult = { ok: boolean; message: string };

async function staffCall(permission: "tickets" | "sell_requests", fn: (actorId: string) => Promise<string>): Promise<StaffResult> {
  const user = await getCurrentUser();
  try {
    requirePermission(user, permission);
    return { ok: true, message: await fn(user!.id) };
  } catch (error) {
    return { ok: false, message: toSafeMessage(error, "staff-support") };
  }
}

export async function staffReplyTicket(ticketId: string, body: string): Promise<StaffResult> {
  return staffCall("tickets", async (actorId) => {
    const parsed = ticketReplySchema.safeParse({ body });
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "متن پاسخ نامعتبر است.");
    const ticket = await db.ticket.findUnique({ where: { id: ticketId }, select: { userId: true } });
    if (!ticket) throw new Error("تیکت پیدا نشد.");
    await addTicketMessage({ ticketId, actorId, role: "STAFF", body: parsed.data.body });
    return "پاسخ ثبت شد.";
  });
}

export async function staffSetTicketStatusAction(ticketId: string, status: string): Promise<StaffResult> {
  if (!(TICKET_STATUSES as readonly string[]).includes(status)) return { ok: false, message: "وضعیت نامعتبر است." };
  return staffCall("tickets", async (actorId) => {
    await staffSetTicketStatus({ actorId, ticketId, status: status as TicketStatus });
    return "وضعیت تیکت به‌روز شد.";
  });
}

export async function staffAssignTicketAction(ticketId: string, assigneeId: string): Promise<StaffResult> {
  return staffCall("tickets", async (actorId) => {
    await staffAssignTicket({ actorId, ticketId, assigneeId: assigneeId || null });
    return "پشتیبان تیکت ثبت شد.";
  });
}

export async function staffAddTicketNoteAction(ticketId: string, body: string): Promise<StaffResult> {
  return staffCall("tickets", async (actorId) => {
    const text = cleanText(body, 2000);
    if (!text) throw new Error("متن یادداشت خالی است.");
    await staffAddTicketNote({ actorId, ticketId, body: text });
    return "یادداشت داخلی ثبت شد.";
  });
}

export async function staffUpdateSellRequestAction(formData: FormData): Promise<StaffResult> {
  const requestId = String(formData.get("requestId") ?? "");
  const status = String(formData.get("status") ?? "");
  const priceRaw = String(formData.get("offeredPriceToman") ?? "");
  const publicNote = cleanText(formData.get("publicNote"), 1000);
  if (!(SELL_REQUEST_STATUSES as readonly string[]).includes(status)) return { ok: false, message: "وضعیت نامعتبر است." };
  const price = priceRaw.trim() ? parseWholeNumber(priceRaw) : null;
  if (priceRaw.trim() && price === null) return { ok: false, message: "قیمت پیشنهادی را با عدد صحیح و به تومان وارد کنید." };
  return staffCall("sell_requests", async (actorId) => {
    await staffUpdateSellRequest({ actorId, requestId, status: status as SellRequestStatus, offeredPriceToman: price, publicNote });
    return "درخواست به‌روز شد. هیچ آگهی عمومی منتشر نشده است.";
  });
}

export async function staffAddSellNoteAction(requestId: string, body: string): Promise<StaffResult> {
  return staffCall("sell_requests", async (actorId) => {
    const text = cleanText(body, 2000);
    if (!text) throw new Error("متن یادداشت خالی است.");
    await staffAddSellNote({ actorId, requestId, body: text });
    return "یادداشت داخلی ثبت شد.";
  });
}
