import Link from "next/link";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { SELL_REQUEST_STATUS_LABELS } from "@/lib/domain/labels";
import { SELL_REQUEST_STATUSES } from "@/lib/domain/constants";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "درخواست فروش اکانت" };
export const dynamic = "force-dynamic";

export default async function AdminSellRequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("/admin/sell-requests", "sell_requests");
  const { status } = await searchParams;
  const filter = status && (SELL_REQUEST_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const requests = await db.accountSaleRequest.findMany({
    where: filter ? { status: filter } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { displayName: true, email: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">درخواست فروش اکانت</h1>
        <form method="get" className="flex items-center gap-2">
          <label htmlFor="status" className="text-sm font-semibold">وضعیت</label>
          <select id="status" name="status" defaultValue={filter ?? ""} className="min-h-11 rounded-control border border-line bg-surface px-3 text-fg">
            <option value="">همه</option>
            {SELL_REQUEST_STATUSES.map((value) => <option key={value} value={value}>{SELL_REQUEST_STATUS_LABELS[value]}</option>)}
          </select>
          <button type="submit" className="min-h-11 rounded-control border border-line bg-surface px-4 font-semibold">نمایش</button>
        </form>
      </div>
      <p className="text-sm text-muted">درخواست‌های فروش خصوصی هستند و هیچ‌کدام به‌صورت عمومی منتشر نمی‌شوند.</p>
      {requests.length === 0 ? (
        <EmptyState title="درخواستی ثبت نشده است" description="وقتی کاربری درخواست فروش اکانت ثبت کند، اینجا نمایش داده می‌شود." />
      ) : (
        <ul className="flex flex-col gap-2">
          {requests.map((request) => (
            <li key={request.id}>
              <Link href={`/admin/sell-requests/${request.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface p-4 no-underline hover:bg-elevated">
                <span className="flex flex-col gap-1">
                  <span className="font-semibold" dir="ltr">{request.code}</span>
                  <span className="text-sm text-muted">{request.editionName} · {request.regionCode} · {request.user.displayName ?? request.user.email ?? "کاربر"}</span>
                </span>
                <span className="text-sm">{SELL_REQUEST_STATUS_LABELS[request.status] ?? request.status} · {formatDateTime(request.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
