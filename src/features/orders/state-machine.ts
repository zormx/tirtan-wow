// Pure state rules for orders, payments and delivery. No database access here, so these are unit-tested.
import type { DeliveryStatus, OrderStatus, PaymentStatus } from "@/lib/domain/constants";

export type TransitionResult = { ok: true } | { ok: false; reason: string };

const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["IN_REVIEW", "CONFIRMED", "CANCELLED"],
  IN_REVIEW: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
};

const PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  NOT_COORDINATED: ["AWAITING_PAYMENT", "PAID", "NEEDS_FINANCE_REVIEW"],
  AWAITING_PAYMENT: ["PENDING_REVIEW", "PAID", "NEEDS_FINANCE_REVIEW"],
  PENDING_REVIEW: ["PAID", "AWAITING_PAYMENT", "NEEDS_FINANCE_REVIEW"],
  NEEDS_FINANCE_REVIEW: ["PAID", "REFUNDED"],
  PAID: ["REFUNDED", "NEEDS_FINANCE_REVIEW"],
  REFUNDED: [],
};

const DELIVERY_TRANSITIONS: Record<DeliveryStatus, DeliveryStatus[]> = {
  NOT_STARTED: ["IN_PROGRESS", "DELIVERED"],
  IN_PROGRESS: ["DELIVERED"],
  DELIVERED: [],
};

export function canChangeOrderStatus(input: {
  from: OrderStatus;
  to: OrderStatus;
  paymentStatus: PaymentStatus;
  deliveryStatus: DeliveryStatus;
}): TransitionResult {
  if (input.from === input.to) return { ok: false, reason: "وضعیت تغییری نکرده است." };
  if (!ORDER_TRANSITIONS[input.from].includes(input.to)) {
    return { ok: false, reason: "این تغییر وضعیت مجاز نیست." };
  }
  if (input.to === "COMPLETED") {
    if (input.paymentStatus !== "PAID") {
      return { ok: false, reason: "سفارش فقط پس از تأیید پرداخت می‌تواند تکمیل شود." };
    }
    if (input.deliveryStatus !== "DELIVERED") {
      return { ok: false, reason: "سفارش فقط پس از ثبت تحویل می‌تواند تکمیل شود." };
    }
  }
  if (input.to === "CANCELLED" && input.paymentStatus === "PAID") {
    return { ok: false, reason: "سفارش پرداخت‌شده را نمی‌توان لغو کرد؛ ابتدا بازپرداخت ثبت شود." };
  }
  return { ok: true };
}

export function canChangePaymentStatus(input: {
  from: PaymentStatus;
  to: PaymentStatus;
  hasFirmPrice: boolean;
  hasActiveReservation: boolean;
  orderStatus: OrderStatus;
}): TransitionResult {
  if (input.from === input.to) return { ok: false, reason: "وضعیت پرداخت تغییری نکرده است." };
  if (!PAYMENT_TRANSITIONS[input.from].includes(input.to)) {
    return { ok: false, reason: "این تغییر وضعیت پرداخت مجاز نیست." };
  }
  if (input.to === "AWAITING_PAYMENT" || input.to === "PAID") {
    if (!input.hasFirmPrice) {
      return { ok: false, reason: "سفارش بدون قیمت قطعی وارد مرحله پرداخت نمی‌شود." };
    }
  }
  if (input.to === "PAID" && !input.hasActiveReservation) {
    return { ok: false, reason: "رزرو موجودی فعال نیست؛ ابتدا موجودی بازبینی و رزرو دوباره ثبت شود." };
  }
  if (input.to === "PAID" && (input.orderStatus === "CANCELLED" || input.orderStatus === "EXPIRED")) {
    return { ok: false, reason: "سفارش لغو یا منقضی‌شده را نمی‌توان پرداخت‌شده ثبت کرد." };
  }
  return { ok: true };
}

export function canChangeDeliveryStatus(from: DeliveryStatus, to: DeliveryStatus): TransitionResult {
  if (from === to) return { ok: false, reason: "وضعیت تحویل تغییری نکرده است." };
  if (!DELIVERY_TRANSITIONS[from].includes(to)) return { ok: false, reason: "این تغییر وضعیت تحویل مجاز نیست." };
  return { ok: true };
}

export const ORDER_ACTIVE_STATUSES: OrderStatus[] = ["PLACED", "IN_REVIEW", "CONFIRMED"];
