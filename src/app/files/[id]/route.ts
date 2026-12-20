import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { readUploadBytes } from "@/lib/server/uploads";

export const dynamic = "force-dynamic";

/**
 * Serves stored files.
 * - PUBLIC_PRODUCT: only when attached to a published product.
 * - PRIVATE_ATTACHMENT: only for the uploader or staff with the matching permission. Never cached publicly.
 */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new NextResponse("Not found", { status: 404 });

  const upload = await db.upload.findUnique({
    where: { id },
    include: { productImage: { include: { product: { select: { publishStatus: true } } } }, sellRequest: { select: { userId: true } }, ticket: { select: { userId: true } } },
  });
  if (!upload || upload.deletedAt) return new NextResponse("Not found", { status: 404 });

  let cacheControl = "private, no-store";
  if (upload.kind === "PUBLIC_PRODUCT") {
    if (!upload.productImage || upload.productImage.product.publishStatus !== "PUBLISHED") {
      return new NextResponse("Not found", { status: 404 });
    }
    cacheControl = "public, max-age=300";
  } else {
    const user = await getCurrentUser();
    if (!user) return new NextResponse("Not found", { status: 404 });
    const ownerId = upload.sellRequest?.userId ?? upload.ticket?.userId ?? upload.uploaderId;
    const isOwner = ownerId === user.id;
    const isStaffAllowed =
      (upload.sellRequestId !== null && hasPermission(user, "sell_requests")) ||
      (upload.ticketId !== null && hasPermission(user, "tickets"));
    if (!isOwner && !isStaffAllowed) return new NextResponse("Not found", { status: 404 });
  }

  let bytes: Buffer;
  try {
    bytes = await readUploadBytes(upload.storageKey);
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": upload.mimeType,
      "Content-Length": String(bytes.length),
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'none'",
    },
  });
}
