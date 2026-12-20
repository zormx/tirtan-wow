"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { requireOwner, requirePermission } from "@/lib/auth/permissions";
import { cleanText } from "@/lib/normalize";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { toSafeMessage } from "@/lib/server/errors";
import { type ActionState, errorState, formValues } from "@/lib/server/action-state";
import { DELIVERY_STATUSES, ORDER_STATUSES, PAYMENT_STATUSES, type DeliveryStatus, type OrderStatus, type PaymentStatus } from "@/lib/domain/constants";
import {
  adminChangeDeliveryStatus,
  adminChangeOrderStatus,
  adminChangePaymentStatus,
  adminExtendReservation,
  adminResecureStock,
  adminSetFirmPrice,
  cancelOrderByCustomer,
  placeAccountOrder,
  placeGoldOrder,
} from "@/features/orders/service";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/server/audit";
import { parseWholeNumber } from "@/features/catalog/gold-rules";

const idempotencyKeySchema = z.string().regex(/^[A-Za-z0-9-]{16,64}$/, "کلید ثبت نامعتبر است.");

async function requireLoggedIn(returnPath: string) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnPath)}`);
  return user;
}

export async function placeGoldOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const values = formValues(formData);
  if (!user) return errorState("برای ثبت درخواست خرید، ابتدا وارد حساب کاربری شوید.");

  const key = idempotencyKeySchema.safeParse(values.idempotencyKey ?? "");
  if (!key.success) return errorState("فرم منقضی شده است. صفحه را تازه کنید و دوباره ثبت کنید.", undefined, values);
  const offerId = (values.offerId ?? "").trim();
  if (!offerId || offerId.length > 64) return errorState("گزینه فروش نامعتبر است.", undefined, values);

  const limit = await consumeRateLimit({ scope: "order-create", identifier: user.id, limit: 20, windowSeconds: 10 * 60 });
  if (!limit.allowed) return errorState("تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.", undefined, values);

  const quantity = parseWholeNumber(values.quantity ?? "");
  if (quantity === null) return errorState("مقدار گلد را با عدد صحیح وارد کنید.", { quantity: "مقدار گلد نامعتبر است." }, values);

  let orderId: string;
  let deduplicated: boolean;
  try {
    const result = await placeGoldOrder({
      userId: user.id,
      offerId,
      quantityInput: String(quantity),
      realmId: cleanText(values.realmId, 64),
      factionId: cleanText(values.factionId, 64),
      characterName: cleanText(values.characterName, 64),
      customerNote: cleanText(values.customerNote, 500),
      idempotencyKey: key.data,
    });
    orderId = result.orderId;
    deduplicated = result.deduplicated;
  } catch (error) {
    return errorState(toSafeMessage(error, "order-gold"), undefined, values);
  }
  redirect(`/dashboard/orders/${orderId}?${deduplicated ? "" : "created=1"}`);
}

export async function placeAccountOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getCurrentUser();
  const values = formValues(formData);
  if (!user) return errorState("برای ثبت درخواست خرید، ابتدا وارد حساب کاربری شوید.");
  const key = idempotencyKeySchema.safeParse(values.idempotencyKey ?? "");
  if (!key.success) return errorState("فرم منقضی شده است. صفحه را تازه کنید و دوباره ثبت کنید.");
  const productId = (values.productId ?? "").trim();
  if (!productId || productId.length > 64) return errorState("اکانت نامعتبر است.");
  const limit = await consumeRateLimit({ scope: "order-create", identifier: user.id, limit: 20, windowSeconds: 10 * 60 });
  if (!limit.allowed) return errorState("تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید.");
  let orderId: string;
  let deduplicated: boolean;
  try {
    const result = await placeAccountOrder({
      userId: user.id,
      productId,
      customerNote: cleanText(values.customerNote, 500),
      idempotencyKey: key.data,
    });
    orderId = result.orderId;
    deduplicated = result.deduplicated;
  } catch (error) {
    return errorState(toSafeMessage(error, "order-account"), undefined, values);
  }
  redirect(`/dashboard/orders/${orderId}?${deduplicated ? "" : "created=1"}`);
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const user = await requireLoggedIn("/dashboard/orders");
  const orderId = String(formData.get("orderId") ?? "");
  if (!orderId) return;
  let ok = true;
  try {
    await cancelOrderByCustomer({ userId: user.id, orderId });
  } catch {
    ok = false;
  }
  redirect(`/dashboard/orders/${orderId}?${ok ? "cancelled=1" : "error=cancel"}`);
}

// ---------- Staff actions ----------

type StaffResult = { ok: true; message: string } | { ok: false; message: string };

async function staffRun(permission: "orders" | "payments", fn: (actorId: string) => Promise<string>): Promise<StaffResult> {
  const user = await getCurrentUser();
  try {
    requirePermission(user, permission);
    const message = await fn(user!.id);
    return { ok: true, message };
  } catch (error) {
    return { ok: false, message: toSafeMessage(error, "staff-order") };
  }
}

export async function staffChangeOrderStatus(orderId: string, to: string): Promise<StaffResult> {
  if (!(ORDER_STATUSES as readonly string[]).includes(to)) return { ok: false, message: "وضعیت نامعتبر است." };
  return staffRun("orders", async (actorId) => {
    await adminChangeOrderStatus({ actorId, orderId, to: to as OrderStatus });
    return "وضعیت سفارش به‌روز شد.";
  });
}

export async function staffChangeDelivery(orderId: string, to: string): Promise<StaffResult> {
  if (!(DELIVERY_STATUSES as readonly string[]).includes(to)) return { ok: false, message: "وضعیت نامعتبر است." };
  return staffRun("orders", async (actorId) => {
    await adminChangeDeliveryStatus({ actorId, orderId, to: to as DeliveryStatus });
    return "وضعیت تحویل ثبت شد.";
  });
}

export async function staffSetFirmPrice(orderId: string, rawPrice: string): Promise<StaffResult> {
  const price = parseWholeNumber(rawPrice);
  if (price === null || price <= 0) return { ok: false, message: "قیمت را به تومان و با عدد صحیح وارد کنید." };
  return staffRun("orders", async (actorId) => {
    await adminSetFirmPrice({ actorId, orderId, totalToman: price });
    return "قیمت قطعی سفارش ثبت شد.";
  });
}

export async function staffChangePayment(orderId: string, to: string, reference: string, note: string): Promise<StaffResult> {
  if (!(PAYMENT_STATUSES as readonly string[]).includes(to)) return { ok: false, message: "وضعیت پرداخت نامعتبر است." };
  // Finance approval (marking payments) is owner-only, regardless of stored permissions.
  return staffRun("payments", async (actorId) => {
    requireOwner(await getCurrentUser());
    await adminChangePaymentStatus({
      actorId,
      orderId,
      to: to as PaymentStatus,
      reference: cleanText(reference, 100),
      note: cleanText(note, 500),
    });
    return "وضعیت پرداخت ثبت شد.";
  });
}

export async function staffResecure(orderId: string): Promise<StaffResult> {
  return staffRun("payments", async (actorId) => {
    const result = await adminResecureStock({ actorId, orderId });
    return result === "RESERVED" ? "موجودی دوباره رزرو شد." : "موجودی در دسترس نیست؛ سفارش به رسیدگی مالی رفت.";
  });
}

export async function staffExtendReservation(reservationId: string, minutes: number): Promise<StaffResult> {
  return staffRun("orders", async (actorId) => {
    await adminExtendReservation({ actorId, reservationId, minutes });
    return "رزرو تمدید شد.";
  });
}

export async function staffAddOrderNote(orderId: string, body: string): Promise<StaffResult> {
  return staffRun("orders", async (actorId) => {
    const text = cleanText(body, 1000);
    if (!text) throw new Error("متن یادداشت خالی است.");
    const order = await db.order.findUnique({ where: { id: orderId }, select: { id: true } });
    if (!order) throw new Error("سفارش پیدا نشد.");
    await db.orderNote.create({ data: { orderId, authorId: actorId, body: text } });
    await writeAudit({ actorId, action: "order.note", entityType: "Order", entityId: orderId });
    return "یادداشت داخلی ثبت شد.";
  });
}
