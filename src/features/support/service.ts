import "server-only";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { writeAudit } from "@/lib/server/audit";
import { persistPreparedImage, prepareImage, type PreparedImage } from "@/lib/server/uploads";
import { MAX_FORM_IMAGES, type SellRequestStatus, type TicketStatus } from "@/lib/domain/constants";
import { getActiveEditionAndRegion } from "@/features/catalog/reference";
import { parseSellRequestForm, MAX_SELL_IMAGES } from "@/features/support/schemas";
import { consumeRateLimit } from "@/lib/server/rate-limit";

function randomCode(prefix: string): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (const byte of crypto.randomBytes(8)) code += alphabet[byte % alphabet.length];
  return `${prefix}-${code.slice(0, 4)}-${code.slice(4, 8)}`;
}

async function uniqueCode(prefix: string, exists: (code: string) => Promise<boolean>): Promise<string> {
  for (let i = 0; i < 5; i += 1) {
    const code = randomCode(prefix);
    if (!(await exists(code))) return code;
  }
  throw new AppError("ساخت کد پیگیری ناموفق بود. دوباره تلاش کنید.", "CODE_GENERATION_FAILED");
}

// ---------- Tickets ----------

export async function createTicket(params: {
  userId: string;
  category: string;
  subject: string;
  body: string;
  orderId: string | null;
}): Promise<{ ticketId: string; code: string }> {
  if (params.orderId) {
    const order = await db.order.findFirst({ where: { id: params.orderId, userId: params.userId }, select: { id: true } });
    if (!order) throw new AppError("سفارش انتخاب‌شده متعلق به حساب شما نیست.", "INVALID_ORDER");
  }
  const code = await uniqueCode("TK", async (c) => !!(await db.ticket.findUnique({ where: { code: c }, select: { id: true } })));
  const ticket = await db.$transaction(async (tx) => {
    const created = await tx.ticket.create({
      data: {
        code,
        userId: params.userId,
        category: params.category,
        subject: params.subject,
        status: "OPEN",
        orderId: params.orderId,
        lastMessageAt: new Date(),
      },
    });
    await tx.ticketMessage.create({
      data: { ticketId: created.id, authorId: params.userId, authorRole: "USER", body: params.body },
    });
    await writeAudit({ actorId: params.userId, action: "ticket.create", entityType: "Ticket", entityId: created.id, metadata: { category: params.category } }, tx);
    return created;
  });
  return { ticketId: ticket.id, code: ticket.code };
}

export async function addTicketMessage(params: {
  ticketId: string;
  actorId: string;
  role: "USER" | "STAFF";
  body: string;
}): Promise<void> {
  await db.$transaction(async (tx) => {
    const ticket = await tx.ticket.findUnique({ where: { id: params.ticketId } });
    if (!ticket) throw new AppError("تیکت پیدا نشد.", "NOT_FOUND");
    if (params.role === "USER" && ticket.userId !== params.actorId) throw new AppError("تیکت پیدا نشد.", "NOT_FOUND");
    const nextStatus: TicketStatus = params.role === "USER" ? "OPEN" : "ANSWERED";
    await tx.ticketMessage.create({
      data: { ticketId: ticket.id, authorId: params.actorId, authorRole: params.role, body: params.body },
    });
    await tx.ticket.update({
      where: { id: ticket.id },
      data: { status: nextStatus, lastMessageAt: new Date(), closedAt: null },
    });
    await writeAudit({ actorId: params.actorId, action: "ticket.message", entityType: "Ticket", entityId: ticket.id, metadata: { role: params.role } }, tx);
  });
}

export async function staffSetTicketStatus(params: { actorId: string; ticketId: string; status: TicketStatus }): Promise<void> {
  await db.$transaction(async (tx) => {
    const ticket = await tx.ticket.findUnique({ where: { id: params.ticketId } });
    if (!ticket) throw new AppError("تیکت پیدا نشد.", "NOT_FOUND");
    await tx.ticket.update({
      where: { id: ticket.id },
      data: { status: params.status, closedAt: params.status === "CLOSED" ? new Date() : null },
    });
    await writeAudit({ actorId: params.actorId, action: "ticket.status", entityType: "Ticket", entityId: ticket.id, metadata: { from: ticket.status, to: params.status } }, tx);
  });
}

export async function staffAssignTicket(params: { actorId: string; ticketId: string; assigneeId: string | null }): Promise<void> {
  if (params.assigneeId) {
    const assignee = await db.user.findUnique({ where: { id: params.assigneeId } });
    if (!assignee || !["OWNER", "ADMIN", "SUPPORT"].includes(assignee.role)) throw new AppError("کاربر انتخاب‌شده عضو تیم نیست.", "INVALID_ASSIGNEE");
  }
  await db.$transaction(async (tx) => {
    await tx.ticket.update({ where: { id: params.ticketId }, data: { assigneeId: params.assigneeId } });
    await writeAudit({ actorId: params.actorId, action: "ticket.assign", entityType: "Ticket", entityId: params.ticketId, metadata: { assigneeId: params.assigneeId } }, tx);
  });
}

export async function staffAddTicketNote(params: { actorId: string; ticketId: string; body: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const exists = await tx.ticket.findUnique({ where: { id: params.ticketId }, select: { id: true } });
    if (!exists) throw new AppError("تیکت پیدا نشد.", "NOT_FOUND");
    await tx.ticketNote.create({ data: { ticketId: params.ticketId, authorId: params.actorId, body: params.body } });
    await writeAudit({ actorId: params.actorId, action: "ticket.note", entityType: "Ticket", entityId: params.ticketId }, tx);
  });
}

// ---------- Account sale requests ----------

export async function createSellRequest(params: {
  userId: string;
  formData: FormData;
}): Promise<{ requestId: string; code: string; ticketId: string }> {
  const limit = await consumeRateLimit({ scope: "sell-request", identifier: params.userId, limit: 5, windowSeconds: 24 * 60 * 60 });
  if (!limit.allowed) throw new AppError("تعداد درخواست‌های فروش امروز به حد مجاز رسیده است.", "RATE_LIMITED");

  const parsed = parseSellRequestForm(params.formData);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new AppError(first?.message ?? "اطلاعات فرم نامعتبر است.", "VALIDATION");
  }
  const data = parsed.data;

  const reference = await getActiveEditionAndRegion(data.editionSlug, data.regionCode);
  if (!reference) throw new AppError("نسخه یا ریجن انتخاب‌شده در دسترس نیست.", "INVALID_REFERENCE");

  // Validate images before any database write.
  const files = params.formData.getAll("images").filter((value): value is File => value instanceof File && value.size > 0);
  if (files.length > MAX_SELL_IMAGES || files.length > MAX_FORM_IMAGES) throw new AppError(`حداکثر ${MAX_FORM_IMAGES} تصویر می‌توانید ارسال کنید.`, "TOO_MANY_FILES");
  const prepared: PreparedImage[] = [];
  for (const file of files) prepared.push(await prepareImage(file));

  const email = data.email.trim() ? data.email.trim().toLowerCase() : null;
  const phone = data.phone.trim() ? data.phone.replace(/\s/g, "") : null;
  const code = await uniqueCode("SR", async (c) => !!(await db.accountSaleRequest.findUnique({ where: { code: c }, select: { id: true } })));

  const created = await db.$transaction(async (tx) => {
    const ticket = await tx.ticket.create({
      data: {
        code: await uniqueCode("TK", async (c) => !!(await tx.ticket.findUnique({ where: { code: c }, select: { id: true } }))),
        userId: params.userId,
        category: "ACCOUNT_SALE",
        subject: `درخواست فروش اکانت ${code}`,
        status: "OPEN",
        lastMessageAt: new Date(),
      },
    });
    await tx.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        authorId: params.userId,
        authorRole: "USER",
        body: `درخواست فروش اکانت ثبت شد (کد ${code}). جزئیات فرم در درخواست فروش همین حساب ثبت شده است.`,
      },
    });
    const request = await tx.accountSaleRequest.create({
      data: {
        code,
        userId: params.userId,
        status: "SUBMITTED",
        displayName: data.displayName,
        email,
        phone,
        telegramId: data.telegramId,
        discordId: data.discordId,
        preferredContact: data.preferredContact,
        regionCode: reference.regionCode,
        editionName: reference.editionName,
        characterCount: data.characterCount,
        characterName: data.characterName,
        characterClass: data.characterClass,
        level: data.level,
        itemLevel: data.itemLevel,
        mountsNote: data.mountsNote,
        achievementsNote: data.achievementsNote,
        transmogNote: data.transmogNote,
        armoryUrl: data.armoryUrl || null,
        createdYear: data.createdYear,
        ownerClaimed: true,
        restrictionsNote: data.restrictionsNote,
        extraNote: data.extraNote,
        askingPriceToman: data.askingPriceToman,
        ticketId: ticket.id,
        termsAcceptedAt: new Date(),
      },
    });
    await writeAudit({ actorId: params.userId, action: "sell_request.create", entityType: "AccountSaleRequest", entityId: request.id, metadata: { imageCount: prepared.length } }, tx);
    return { requestId: request.id, ticketId: ticket.id };
  });

  try {
    for (const image of prepared) {
      await persistPreparedImage(image, { kind: "PRIVATE_ATTACHMENT", uploaderId: params.userId, sellRequestId: created.requestId });
    }
  } catch (error) {
    // Roll back the request so the user can resubmit cleanly.
    await db.accountSaleRequest.delete({ where: { id: created.requestId } }).catch(() => undefined);
    await db.ticket.delete({ where: { id: created.ticketId } }).catch(() => undefined);
    if (error instanceof AppError) throw error;
    throw new AppError("ذخیره تصاویر انجام نشد. درخواست ثبت نشد؛ دوباره تلاش کنید.", "STORAGE_FAILED");
  }

  return { requestId: created.requestId, code, ticketId: created.ticketId };
}

export async function staffUpdateSellRequest(params: {
  actorId: string;
  requestId: string;
  status: SellRequestStatus;
  offeredPriceToman: number | null;
  publicNote: string | null;
}): Promise<void> {
  await db.$transaction(async (tx) => {
    const request = await tx.accountSaleRequest.findUnique({ where: { id: params.requestId } });
    if (!request) throw new AppError("درخواست پیدا نشد.", "NOT_FOUND");
    if (request.status === "ACCEPTED" || request.status === "CLOSED") {
      throw new AppError("درخواست بسته یا پذیرفته‌شده را نمی‌توان تغییر داد.", "FINAL_STATE");
    }
    if (params.status === "PRICE_OFFERED" && params.offeredPriceToman === null) {
      throw new AppError("برای پیشنهاد قیمت، مبلغ به تومان را وارد کنید.", "PRICE_REQUIRED");
    }
    await tx.accountSaleRequest.update({
      where: { id: request.id },
      data: {
        status: params.status,
        offeredPriceToman: params.status === "PRICE_OFFERED" ? params.offeredPriceToman : request.offeredPriceToman,
        offerNote: params.publicNote ?? request.offerNote,
      },
    });
    await writeAudit({ actorId: params.actorId, action: "sell_request.status", entityType: "AccountSaleRequest", entityId: request.id, metadata: { from: request.status, to: params.status } }, tx);
  });
}

export async function staffAddSellNote(params: { actorId: string; requestId: string; body: string }): Promise<void> {
  await db.$transaction(async (tx) => {
    const exists = await tx.accountSaleRequest.findUnique({ where: { id: params.requestId }, select: { id: true } });
    if (!exists) throw new AppError("درخواست پیدا نشد.", "NOT_FOUND");
    await tx.sellRequestNote.create({ data: { requestId: params.requestId, authorId: params.actorId, body: params.body } });
    await writeAudit({ actorId: params.actorId, action: "sell_request.note", entityType: "AccountSaleRequest", entityId: params.requestId }, tx);
  });
}

