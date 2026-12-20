import "server-only";
import crypto from "node:crypto";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { writeAudit } from "@/lib/server/audit";
import { getSiteSettings } from "@/features/settings/service";
import { canChangeDeliveryStatus, canChangeOrderStatus, canChangePaymentStatus } from "@/features/orders/state-machine";
import { availableGold, quoteGold, validateGoldQuantity } from "@/features/catalog/gold-rules";
import type { DeliveryStatus, OrderStatus, PaymentStatus } from "@/lib/domain/constants";

type Client = PrismaClient | Prisma.TransactionClient;

const PAID: PaymentStatus = "PAID";

function randomCode(prefix: string): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I for readability
  const bytes = crypto.randomBytes(8);
  let code = "";
  for (const byte of bytes) code += alphabet[byte % alphabet.length];
  return `${prefix}-${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

async function uniqueCode(client: Client, prefix: string): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomCode(prefix);
    const exists = await client.order.findUnique({ where: { code }, select: { id: true } });
    if (!exists) return code;
  }
  throw new AppError("ساخت کد پیگیری ناموفق بود. دوباره تلاش کنید.", "CODE_GENERATION_FAILED");
}

/**
 * Releases one reservation exactly once. The status change is a conditional update (ACTIVE -> final),
 * so a second call (retry, duplicate job, or concurrent admin action) finds nothing to release.
 */
export async function releaseReservation(
  client: Client,
  reservationId: string,
  nextStatus: "RELEASED" | "EXPIRED",
  now: Date = new Date(),
): Promise<boolean> {
  const reservation = await client.stockReservation.findUnique({ where: { id: reservationId } });
  if (!reservation) return false;
  const claimed = await client.stockReservation.updateMany({
    where: { id: reservationId, status: "ACTIVE" },
    data: { status: nextStatus, releasedAt: now },
  });
  if (claimed.count !== 1) return false;

  if (reservation.productType === "GOLD" && reservation.goldOfferId) {
    await client.$executeRaw`UPDATE "GoldOffer" SET "reservedAmount" = "reservedAmount" - ${reservation.quantityGold} WHERE "id" = ${reservation.goldOfferId} AND "reservedAmount" >= ${reservation.quantityGold}`;
  } else if (reservation.productType === "ACCOUNT" && reservation.accountProductId) {
    await client.accountProduct.updateMany({
      where: { id: reservation.accountProductId, saleStatus: "RESERVED" },
      data: { saleStatus: "AVAILABLE" },
    });
  }
  return true;
}

/**
 * Releases reservations whose time is up. Paid orders keep their stock until they are completed or cancelled.
 * Safe to call often: each reservation is claimed once.
 */
export async function releaseExpiredReservations(client: Client = db, now: Date = new Date()): Promise<number> {
  const expired = await client.stockReservation.findMany({
    where: { status: "ACTIVE", expiresAt: { lt: now } },
    include: { order: { select: { id: true, status: true, paymentStatus: true } } },
  });
  let released = 0;
  for (const reservation of expired) {
    if (reservation.order.paymentStatus === PAID) continue;
    const ok = await releaseReservation(client, reservation.id, "EXPIRED", now);
    if (!ok) continue;
    released += 1;
    if (reservation.order.status === "PLACED" || reservation.order.status === "IN_REVIEW") {
      await client.order.updateMany({
        where: { id: reservation.order.id, status: { in: ["PLACED", "IN_REVIEW"] } },
        data: { status: "EXPIRED" },
      });
    }
  }
  return released;
}

export async function getDisplayReservationMinutes(): Promise<number> {
  return (await getSiteSettings())["orders.reservationMinutes"];
}

export type PlaceGoldOrderInput = {
  userId: string;
  offerId: string;
  quantityInput: string;
  realmId: string | null;
  factionId: string | null;
  characterName: string | null;
  customerNote: string | null;
  idempotencyKey: string;
};

export type PlaceOrderResult = { orderId: string; code: string; deduplicated: boolean };

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function placeGoldOrder(input: PlaceGoldOrderInput): Promise<PlaceOrderResult> {
  const minutes = await getDisplayReservationMinutes();
  try {
    return await db.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: input.idempotencyKey } },
      });
      if (existing) return { orderId: existing.id, code: existing.code, deduplicated: true };

      await releaseExpiredReservations(tx);

      const offer = await tx.goldOffer.findUnique({
        where: { id: input.offerId },
        include: { game: true, edition: true, region: true },
      });
      if (!offer || !offer.isActive || !offer.edition.isActive || !offer.region.isActive || !offer.game.isActive) {
        throw new AppError("این گزینه فروش در دسترس نیست.", "OFFER_UNAVAILABLE");
      }

      const check = validateGoldQuantity(offer, input.quantityInput);
      if (!check.ok) throw new AppError(check.reason, "INVALID_QUANTITY");
      const quantity = check.quantity;

      let realmName: string | null = null;
      if (offer.requiresRealm) {
        if (!input.realmId) throw new AppError("انتخاب ریلم برای این گزینه الزامی است.", "REALM_REQUIRED");
        const realm = await tx.realm.findFirst({ where: { id: input.realmId, regionId: offer.regionId, isActive: true } });
        if (!realm) throw new AppError("ریلم انتخاب‌شده برای این ریجن معتبر نیست.", "INVALID_REALM");
        realmName = realm.name;
      }

      let factionName: string | null = null;
      if (offer.requiresFaction) {
        if (!input.factionId) throw new AppError("انتخاب فکشن برای این گزینه الزامی است.", "FACTION_REQUIRED");
        const faction = await tx.faction.findFirst({ where: { id: input.factionId, gameId: offer.gameId, isActive: true } });
        if (!faction) throw new AppError("فکشن انتخاب‌شده معتبر نیست.", "INVALID_FACTION");
        factionName = faction.name;
      }

      if (offer.requiresCharacterName && !input.characterName) {
        throw new AppError("نام کاراکتر برای این گزینه الزامی است.", "CHARACTER_REQUIRED");
      }

      const quote = quoteGold(offer, quantity);
      const isInquiry = quote.totalToman === null;

      // Atomic stock check and reservation for purchases. Inquiries check availability without holding stock.
      if (!isInquiry) {
        const updated = await tx.$executeRaw`UPDATE "GoldOffer" SET "reservedAmount" = "reservedAmount" + ${quantity} WHERE "id" = ${offer.id} AND "isActive" = 1 AND ("stockAmount" - "reservedAmount") >= ${quantity}`;
        if (updated !== 1) throw new AppError("موجودی کافی برای این مقدار وجود ندارد.", "INSUFFICIENT_STOCK");
      } else if (availableGold(offer) < quantity) {
        throw new AppError("موجودی کافی برای این مقدار وجود ندارد.", "INSUFFICIENT_STOCK");
      }

      const code = await uniqueCode(tx, "TS");
      const order = await tx.order.create({
        data: {
          code,
          userId: input.userId,
          kind: isInquiry ? "INQUIRY" : "PURCHASE",
          status: "PLACED",
          paymentStatus: "NOT_COORDINATED",
          deliveryStatus: "NOT_STARTED",
          totalToman: quote.totalToman,
          customerNote: input.customerNote,
          characterName: input.characterName,
          idempotencyKey: input.idempotencyKey,
        },
      });
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productType: "GOLD",
          goldOfferId: offer.id,
          gameName: offer.game.name,
          editionName: offer.edition.name,
          regionName: offer.region.name,
          realmName,
          factionName,
          title: `${quantity.toLocaleString("en-US")} گلد`,
          quantityGold: quantity,
          unitAmountGold: offer.unitAmount,
          unitPriceToman: quote.unitPriceToman,
          lineTotalToman: quote.totalToman,
        },
      });
      if (!isInquiry) {
        await tx.stockReservation.create({
          data: {
            orderId: order.id,
            productType: "GOLD",
            goldOfferId: offer.id,
            quantityGold: quantity,
            status: "ACTIVE",
            expiresAt: new Date(Date.now() + minutes * 60 * 1000),
          },
        });
      }
      await writeAudit(
        { actorId: input.userId, action: "order.create", entityType: "Order", entityId: order.id, metadata: { kind: isInquiry ? "INQUIRY" : "PURCHASE", quantity, totalToman: quote.totalToman } },
        tx,
      );
      return { orderId: order.id, code: order.code, deduplicated: false };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await db.order.findUnique({
        where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: input.idempotencyKey } },
      });
      if (existing) return { orderId: existing.id, code: existing.code, deduplicated: true };
    }
    throw error;
  }
}

export async function placeAccountOrder(input: {
  userId: string;
  productId: string;
  customerNote: string | null;
  idempotencyKey: string;
}): Promise<PlaceOrderResult> {
  const minutes = await getDisplayReservationMinutes();
  try {
    return await db.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: input.idempotencyKey } },
      });
      if (existing) return { orderId: existing.id, code: existing.code, deduplicated: true };

      await releaseExpiredReservations(tx);

      const product = await tx.accountProduct.findUnique({
        where: { id: input.productId },
        include: { game: true, edition: true, region: true, realm: true },
      });
      if (!product || product.publishStatus !== "PUBLISHED") {
        throw new AppError("این اکانت در دسترس نیست.", "PRODUCT_UNAVAILABLE");
      }
      if (product.saleStatus !== "AVAILABLE") {
        throw new AppError("این اکانت رزرو یا فروخته شده و قابل خرید نیست.", "PRODUCT_NOT_AVAILABLE");
      }

      const isInquiry = product.requiresInquiry || product.priceToman === null;
      if (!isInquiry) {
        const claimed = await tx.accountProduct.updateMany({
          where: { id: product.id, publishStatus: "PUBLISHED", saleStatus: "AVAILABLE" },
          data: { saleStatus: "RESERVED" },
        });
        if (claimed.count !== 1) throw new AppError("این اکانت همین حالا رزرو شد.", "PRODUCT_NOT_AVAILABLE");
      }

      const code = await uniqueCode(tx, "TS");
      const order = await tx.order.create({
        data: {
          code,
          userId: input.userId,
          kind: isInquiry ? "INQUIRY" : "PURCHASE",
          status: "PLACED",
          paymentStatus: "NOT_COORDINATED",
          deliveryStatus: "NOT_STARTED",
          totalToman: isInquiry ? null : product.priceToman,
          customerNote: input.customerNote,
          idempotencyKey: input.idempotencyKey,
        },
      });
      await tx.orderItem.create({
        data: {
          orderId: order.id,
          productType: "ACCOUNT",
          accountProductId: product.id,
          gameName: product.game.name,
          editionName: product.edition.name,
          regionName: product.region.name,
          realmName: product.realm?.name ?? null,
          title: product.title,
          unitPriceToman: isInquiry ? null : product.priceToman,
          lineTotalToman: isInquiry ? null : product.priceToman,
        },
      });
      if (!isInquiry) {
        await tx.stockReservation.create({
          data: {
            orderId: order.id,
            productType: "ACCOUNT",
            accountProductId: product.id,
            quantityGold: 0,
            status: "ACTIVE",
            expiresAt: new Date(Date.now() + minutes * 60 * 1000),
          },
        });
      }
      await writeAudit(
        { actorId: input.userId, action: "order.create", entityType: "Order", entityId: order.id, metadata: { kind: isInquiry ? "INQUIRY" : "PURCHASE", productId: product.id } },
        tx,
      );
      return { orderId: order.id, code: order.code, deduplicated: false };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const existing = await db.order.findUnique({
        where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: input.idempotencyKey } },
      });
      if (existing) return { orderId: existing.id, code: existing.code, deduplicated: true };
    }
    throw error;
  }
}

/** Customer-initiated cancellation: only before payment, and only once. */
export async function cancelOrderByCustomer(params: { userId: string; orderId: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId }, include: { reservations: true } });
    if (!order || order.userId !== params.userId) throw new AppError("سفارش پیدا نشد.", "NOT_FOUND");
    if (order.paymentStatus === PAID) throw new AppError("سفارش پرداخت‌شده را نمی‌توان لغو کرد. برای این کار با پشتیبانی تماس بگیرید.", "PAID");
    const check = canChangeOrderStatus({
      from: order.status as OrderStatus,
      to: "CANCELLED",
      paymentStatus: order.paymentStatus as PaymentStatus,
      deliveryStatus: order.deliveryStatus as DeliveryStatus,
    });
    if (!check.ok) throw new AppError(check.reason, "INVALID_TRANSITION");
    await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    for (const reservation of order.reservations) {
      await releaseReservation(tx, reservation.id, "RELEASED");
    }
    await writeAudit({ actorId: params.userId, action: "order.cancel_by_customer", entityType: "Order", entityId: order.id }, tx);
  });
}

export async function adminChangeOrderStatus(params: {
  actorId: string;
  orderId: string;
  to: OrderStatus;
}): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId }, include: { reservations: true, items: true } });
    if (!order) throw new AppError("سفارش پیدا نشد.", "NOT_FOUND");
    const check = canChangeOrderStatus({
      from: order.status as OrderStatus,
      to: params.to,
      paymentStatus: order.paymentStatus as PaymentStatus,
      deliveryStatus: order.deliveryStatus as DeliveryStatus,
    });
    if (!check.ok) throw new AppError(check.reason, "INVALID_TRANSITION");

    if (params.to === "COMPLETED") {
      await consumeOrderStock(tx, order.id);
    }
    if (params.to === "CANCELLED") {
      for (const reservation of order.reservations) {
        await releaseReservation(tx, reservation.id, "RELEASED");
      }
    }
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: params.to, cancelledAt: params.to === "CANCELLED" ? new Date() : undefined },
    });
    if (updated.count !== 1) throw new AppError("وضعیت سفارش هم‌زمان تغییر کرده است. صفحه را تازه کنید.", "CONCURRENT_UPDATE");
    await writeAudit(
      { actorId: params.actorId, action: "order.status", entityType: "Order", entityId: order.id, metadata: { from: order.status, to: params.to } },
      tx,
    );
  });
}

/** Moves reserved stock to sold stock when an order is completed. Runs once per reservation. */
async function consumeOrderStock(tx: Prisma.TransactionClient, orderId: string): Promise<void> {
  const reservations = await tx.stockReservation.findMany({ where: { orderId, status: "ACTIVE" } });
  if (reservations.length === 0) throw new AppError("رزرو فعالی برای تکمیل این سفارش وجود ندارد.", "NO_ACTIVE_RESERVATION");
  const now = new Date();
  for (const reservation of reservations) {
    const claimed = await tx.stockReservation.updateMany({
      where: { id: reservation.id, status: "ACTIVE" },
      data: { status: "CONSUMED", consumedAt: now },
    });
    if (claimed.count !== 1) continue;
    if (reservation.productType === "GOLD" && reservation.goldOfferId) {
      const updated = await tx.$executeRaw`UPDATE "GoldOffer" SET "stockAmount" = "stockAmount" - ${reservation.quantityGold}, "reservedAmount" = "reservedAmount" - ${reservation.quantityGold} WHERE "id" = ${reservation.goldOfferId} AND "reservedAmount" >= ${reservation.quantityGold} AND "stockAmount" >= ${reservation.quantityGold}`;
      if (updated !== 1) throw new AppError("موجودی گلد با رزرو سازگار نیست؛ تکمیل متوقف شد.", "STOCK_MISMATCH");
    } else if (reservation.productType === "ACCOUNT" && reservation.accountProductId) {
      const sold = await tx.accountProduct.updateMany({
        where: { id: reservation.accountProductId, saleStatus: "RESERVED" },
        data: { saleStatus: "SOLD" },
      });
      if (sold.count !== 1) throw new AppError("وضعیت اکانت با رزرو سازگار نیست؛ تکمیل متوقف شد.", "STOCK_MISMATCH");
    }
  }
}

export async function adminChangeDeliveryStatus(params: { actorId: string; orderId: string; to: DeliveryStatus }): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId } });
    if (!order) throw new AppError("سفارش پیدا نشد.", "NOT_FOUND");
    const check = canChangeDeliveryStatus(order.deliveryStatus as DeliveryStatus, params.to);
    if (!check.ok) throw new AppError(check.reason, "INVALID_TRANSITION");
    if (params.to === "DELIVERED" && order.paymentStatus !== PAID) {
      throw new AppError("تحویل فقط برای سفارش پرداخت‌تأییدشده ثبت می‌شود.", "NOT_PAID");
    }
    await tx.order.update({ where: { id: order.id }, data: { deliveryStatus: params.to } });
    await writeAudit({ actorId: params.actorId, action: "order.delivery", entityType: "Order", entityId: order.id, metadata: { from: order.deliveryStatus, to: params.to } }, tx);
  });
}

export async function adminSetFirmPrice(params: { actorId: string; orderId: string; totalToman: number }): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId } });
    if (!order) throw new AppError("سفارش پیدا نشد.", "NOT_FOUND");
    if (order.kind !== "INQUIRY") throw new AppError("قیمت دستی فقط برای سفارش استعلامی قابل ثبت است.", "NOT_INQUIRY");
    if (order.paymentStatus === PAID) throw new AppError("سفارش پرداخت‌شده قیمت‌اش قابل تغییر نیست.", "PAID");
    await tx.order.update({ where: { id: order.id }, data: { totalToman: params.totalToman } });
    await tx.orderItem.updateMany({ where: { orderId: order.id }, data: { lineTotalToman: params.totalToman } });
    await writeAudit({ actorId: params.actorId, action: "order.firm_price", entityType: "Order", entityId: order.id, metadata: { totalToman: params.totalToman } }, tx);
  });
}

/**
 * Finance decision. Only callers with the "payments" permission reach this function (checked in actions).
 * A receipt upload is not a confirmation: this writes a PaymentRecord with the reviewer and time.
 */
export async function adminChangePaymentStatus(params: {
  actorId: string;
  orderId: string;
  to: PaymentStatus;
  reference: string | null;
  note: string | null;
}): Promise<void> {
  await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId }, include: { reservations: true } });
    if (!order) throw new AppError("سفارش پیدا نشد.", "NOT_FOUND");
    const hasActiveReservation = order.reservations.some((r) => r.status === "ACTIVE");
    const check = canChangePaymentStatus({
      from: order.paymentStatus as PaymentStatus,
      to: params.to,
      hasFirmPrice: order.totalToman !== null,
      hasActiveReservation,
      orderStatus: order.status as OrderStatus,
    });
    if (!check.ok) throw new AppError(check.reason, "INVALID_TRANSITION");
    if (params.to === "REFUNDED" && !params.reference && !params.note) {
      throw new AppError("برای بازپرداخت، شماره پیگیری یا توضیح لازم است.", "REFUND_REFERENCE_REQUIRED");
    }

    const now = new Date();
    if (params.to === "PAID" || params.to === "REFUNDED") {
      await tx.paymentRecord.create({
        data: {
          orderId: order.id,
          method: "COORDINATION",
          kind: params.to === "PAID" ? "CONFIRMED" : "REFUNDED",
          amountToman: order.totalToman ?? 0,
          reference: params.reference,
          reviewerId: params.actorId,
          reviewedAt: now,
        },
      });
    }
    const updated = await tx.order.updateMany({
      where: { id: order.id, paymentStatus: order.paymentStatus },
      data: { paymentStatus: params.to },
    });
    if (updated.count !== 1) throw new AppError("وضعیت پرداخت هم‌زمان تغییر کرده است.", "CONCURRENT_UPDATE");
    if (params.note) {
      await tx.orderNote.create({ data: { orderId: order.id, authorId: params.actorId, body: params.note } });
    }
    await writeAudit(
      { actorId: params.actorId, action: "order.payment", entityType: "Order", entityId: order.id, metadata: { from: order.paymentStatus, to: params.to, reviewedAt: now.toISOString() } },
      tx,
    );
  });
}

/** Re-secures stock for a paid-but-expired order. If stock is gone, the order goes to finance review. */
export async function adminResecureStock(params: { actorId: string; orderId: string }): Promise<"RESERVED" | "NEEDS_FINANCE_REVIEW"> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: params.orderId }, include: { reservations: true, items: true } });
    if (!order) throw new AppError("سفارش پیدا نشد.", "NOT_FOUND");
    if (order.reservations.some((r) => r.status === "ACTIVE")) return "RESERVED" as const;
    const item = order.items[0];
    let ok = false;
    if (item?.productType === "GOLD" && item.goldOfferId && item.quantityGold) {
      const updated = await tx.$executeRaw`UPDATE "GoldOffer" SET "reservedAmount" = "reservedAmount" + ${item.quantityGold} WHERE "id" = ${item.goldOfferId} AND "isActive" = 1 AND ("stockAmount" - "reservedAmount") >= ${item.quantityGold}`;
      ok = updated === 1;
      if (ok) {
        await tx.stockReservation.create({ data: { orderId: order.id, productType: "GOLD", goldOfferId: item.goldOfferId, quantityGold: item.quantityGold, status: "ACTIVE", expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
      }
    } else if (item?.productType === "ACCOUNT" && item.accountProductId) {
      const claimed = await tx.accountProduct.updateMany({ where: { id: item.accountProductId, publishStatus: "PUBLISHED", saleStatus: "AVAILABLE" }, data: { saleStatus: "RESERVED" } });
      ok = claimed.count === 1;
      if (ok) {
        await tx.stockReservation.create({ data: { orderId: order.id, productType: "ACCOUNT", accountProductId: item.accountProductId, quantityGold: 0, status: "ACTIVE", expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
      }
    }
    if (!ok) {
      await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "NEEDS_FINANCE_REVIEW" } });
      await writeAudit({ actorId: params.actorId, action: "order.stock_unavailable", entityType: "Order", entityId: order.id }, tx);
      return "NEEDS_FINANCE_REVIEW" as const;
    }
    await writeAudit({ actorId: params.actorId, action: "order.resecure_stock", entityType: "Order", entityId: order.id }, tx);
    return "RESERVED" as const;
  });
}

export async function adminExtendReservation(params: { actorId: string; reservationId: string; minutes: number }): Promise<void> {
  if (!Number.isInteger(params.minutes) || params.minutes < 5 || params.minutes > 1440) {
    throw new AppError("مدت تمدید باید بین ۵ تا ۱۴۴۰ دقیقه باشد.", "INVALID_EXTENSION");
  }
  await db.$transaction(async (tx) => {
    const reservation = await tx.stockReservation.findUnique({ where: { id: params.reservationId } });
    if (!reservation || reservation.status !== "ACTIVE") throw new AppError("فقط رزرو فعال قابل تمدید است.", "NOT_ACTIVE");
    const base = Math.max(reservation.expiresAt.getTime(), Date.now());
    await tx.stockReservation.update({
      where: { id: reservation.id },
      data: { expiresAt: new Date(base + params.minutes * 60 * 1000), extendedCount: { increment: 1 } },
    });
    await writeAudit({ actorId: params.actorId, action: "reservation.extend", entityType: "StockReservation", entityId: reservation.id, metadata: { minutes: params.minutes } }, tx);
  });
}
