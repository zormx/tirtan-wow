import Link from "next/link";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { TICKET_STATUS_LABELS, TICKET_CATEGORY_LABELS } from "@/lib/domain/labels";
import { TICKET_STATUSES } from "@/lib/domain/constants";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "تیکت‌ها" };
export const dynamic = "force-dynamic";

export default async function AdminTicketsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireStaff("/admin/tickets", "tickets");
  const { status } = await searchParams;
  const filter = status && (TICKET_STATUSES as readonly string[]).includes(status) ? status : undefined;
  const tickets = await db.ticket.findMany({
    where: filter ? { status: filter } : undefined,
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: { user: { select: { displayName: true, email: true, phone: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl">تیکت‌ها</h1>
        <form method="get" className="flex items-center gap-2">
          <label htmlFor="status" className="text-sm font-semibold">وضعیت</label>
          <select id="status" name="status" defaultValue={filter ?? ""} className="min-h-11 rounded-control border border-line bg-surface px-3 text-fg">
            <option value="">همه</option>
            {TICKET_STATUSES.map((value) => <option key={value} value={value}>{TICKET_STATUS_LABELS[value]}</option>)}
          </select>
          <button type="submit" className="min-h-11 rounded-control border border-line bg-surface px-4 font-semibold">نمایش</button>
        </form>
      </div>
      {tickets.length === 0 ? (
        <EmptyState title="تیکتی پیدا نشد" description="تیکت‌های ثبت‌شده توسط کاربران اینجا نمایش داده می‌شوند." />
      ) : (
        <ul className="flex flex-col gap-2">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link href={`/admin/tickets/${ticket.id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface p-4 no-underline hover:bg-elevated">
                <span className="flex flex-col gap-1">
                  <span className="font-semibold">{ticket.subject}</span>
                  <span className="text-sm text-muted">
                    <span dir="ltr">{ticket.code}</span> · {TICKET_CATEGORY_LABELS[ticket.category] ?? ticket.category} · {ticket.user.displayName ?? ticket.user.email ?? ticket.user.phone ?? "کاربر"}
                  </span>
                </span>
                <span className="text-sm">{TICKET_STATUS_LABELS[ticket.status] ?? ticket.status} · {formatDateTime(ticket.lastMessageAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
