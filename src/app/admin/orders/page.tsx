import Link from "next/link";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatToman } from "@/lib/format";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, DELIVERY_STATUS_LABELS } from "@/lib/domain/labels";
import { ORDER_STATUSES } from "@/lib/domain/constants";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "سفارش‌ها" };
export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("/admin/orders", "orders");
  const { status } = await searchParams;
  const filter = status && (ORDER_STATUSES as readonly string[]).includes(status) ? status : undefined;

  const orders = await db.order.findMany({
    where: filter ? { status: filter } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { displayName: true, email: true, phone: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">سفارش‌ها</h1>
        <form method="get" className="flex items-center gap-2">
          <label htmlFor="status" className="text-sm font-semibold">وضعیت</label>
          <select id="status" name="status" defaultValue={filter ?? ""} className="min-h-11 rounded-control border border-line bg-surface px-3 text-fg">
            <option value="">همه</option>
            {ORDER_STATUSES.map((value) => <option key={value} value={value}>{ORDER_STATUS_LABELS[value]}</option>)}
          </select>
          <button type="submit" className="min-h-11 rounded-control border border-line bg-surface px-4 font-semibold">نمایش</button>
        </form>
      </div>

      {orders.length === 0 ? (
        <EmptyState title="سفارشی پیدا نشد" description="وقتی کاربری درخواست خرید ثبت کند، سفارش اینجا نمایش داده می‌شود." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface text-start text-muted">
              <tr>
                <th className="p-3 text-start font-semibold">کد</th>
                <th className="p-3 text-start font-semibold">مشتری</th>
                <th className="p-3 text-start font-semibold">وضعیت</th>
                <th className="p-3 text-start font-semibold">پرداخت</th>
                <th className="p-3 text-start font-semibold">تحویل</th>
                <th className="p-3 text-start font-semibold">مبلغ</th>
                <th className="p-3 text-start font-semibold">ثبت</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-line">
                  <td className="p-3"><Link href={`/admin/orders/${order.id}`} className="font-semibold" dir="ltr">{order.code}</Link></td>
                  <td className="p-3">{order.user.displayName ?? order.user.email ?? order.user.phone ?? "—"}</td>
                  <td className="p-3"><Badge>{ORDER_STATUS_LABELS[order.status] ?? order.status}</Badge></td>
                  <td className="p-3">{PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}</td>
                  <td className="p-3">{DELIVERY_STATUS_LABELS[order.deliveryStatus] ?? order.deliveryStatus}</td>
                  <td className="p-3">{order.totalToman === null ? "نیازمند استعلام" : formatToman(order.totalToman)}</td>
                  <td className="p-3">{formatDateTime(order.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-muted">حداکثر ۱۰۰ سفارش جدید نمایش داده می‌شود.</p>
    </div>
  );
}
