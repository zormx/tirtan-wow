import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatToman } from "@/lib/format";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/domain/labels";
import { releaseExpiredReservations } from "@/features/orders/service";

export const metadata: Metadata = { title: "سفارش‌های من" };

export default async function OrdersPage() {
  const user = await requireUser("/dashboard/orders");
  await releaseExpiredReservations();
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { items: true } });
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl md:text-3xl">سفارش‌های من</h1>
        <p className="mt-2 text-muted">کد پیگیری هر سفارش را برای ارتباط با پشتیبانی نگه دارید.</p>
      </header>
      {orders.length === 0 ? (
        <EmptyState title="سفارشی ثبت نشده است" description="پس از ثبت درخواست خرید، سفارش شما با کد پیگیری اینجا نمایش داده می‌شود." actionHref="/gold" actionLabel="خرید گلد" />
      ) : (
        <ul className="flex flex-col gap-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link href={`/dashboard/orders/${order.id}`} className="grid gap-3 rounded-card border border-line bg-surface p-4 no-underline text-fg hover:bg-elevated md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-center">
                <div className="flex flex-col gap-1">
                  <span className="ltr-text font-bold">{order.code}</span>
                  <span className="text-sm text-muted">{order.items[0]?.title ?? "—"}</span>
                </div>
                <span className="text-sm">{order.totalToman !== null ? formatToman(order.totalToman) : "نیازمند استعلام"}</span>
                <span className="flex flex-wrap gap-2">
                  <Badge>{ORDER_STATUS_LABELS[order.status]}</Badge>
                  <Badge>{PAYMENT_STATUS_LABELS[order.paymentStatus]}</Badge>
                </span>
                <span className="text-sm text-muted">{formatDateTime(order.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
