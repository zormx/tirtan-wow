import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { TICKET_CATEGORY_LABELS, TICKET_STATUS_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "تیکت‌های من" };

export default async function TicketsPage() {
  const user = await requireUser("/dashboard/tickets");
  const tickets = await db.ticket.findMany({ where: { userId: user.id }, orderBy: { lastMessageAt: "desc" } });
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl">تیکت‌های من</h1>
        <Link href="/support/new" className={buttonClasses("primary", "md")}>تیکت جدید</Link>
      </div>
      {tickets.length === 0 ? (
        <EmptyState title="تیکتی ثبت نشده است" description="اگر سؤال یا مشکلی دارید، از پشتیبانی تیکت بسازید." actionHref="/support/new" actionLabel="ثبت تیکت" />
      ) : (
        <ul className="flex flex-col gap-3">
          {tickets.map((ticket) => (
            <li key={ticket.id}>
              <Link href={`/dashboard/tickets/${ticket.id}`} className="grid gap-2 rounded-card border border-line bg-surface p-4 no-underline text-fg hover:bg-elevated md:grid-cols-[1fr_auto] md:items-center">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">{ticket.subject}</span>
                  <span className="text-sm text-muted">{TICKET_CATEGORY_LABELS[ticket.category]} · <span className="ltr-text">{ticket.code}</span></span>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  <Badge>{TICKET_STATUS_LABELS[ticket.status]}</Badge>
                  <span className="text-sm text-muted">{formatDateTime(ticket.lastMessageAt)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
