import type { Metadata } from "next";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { ORDER_STATUS_LABELS, SELL_REQUEST_STATUS_LABELS, TICKET_STATUS_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "خلاصه حساب" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser("/dashboard");
  const params = await searchParams;
  const [orders, tickets, sellRequests] = await Promise.all([
    db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    db.ticket.findMany({ where: { userId: user.id }, orderBy: { lastMessageAt: "desc" }, take: 5 }),
    db.accountSaleRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const openOrders = orders.filter((o) => o.status === "PLACED" || o.status === "IN_REVIEW" || o.status === "CONFIRMED").length;
  const openTickets = tickets.filter((t) => t.status !== "CLOSED").length;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl md:text-3xl">{user.displayName ? `سلام، ${user.displayName}` : "خلاصه حساب کاربری"}</h1>
        <p className="text-muted">درخواست‌ها، سفارش‌ها و تیکت‌های خود را از این بخش پیگیری کنید.</p>
      </header>

      {params.welcome ? <Alert tone="success" title="حساب شما ساخته شد." /> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="flex flex-col gap-1">
          <p className="text-sm text-muted">سفارش‌های باز</p>
          <p className="text-2xl font-extrabold">{openOrders.toLocaleString("fa-IR")}</p>
        </Card>
        <Card className="flex flex-col gap-1">
          <p className="text-sm text-muted">تیکت‌های باز</p>
          <p className="text-2xl font-extrabold">{openTickets.toLocaleString("fa-IR")}</p>
        </Card>
        <Card className="flex flex-col gap-1">
          <p className="text-sm text-muted">درخواست‌های فروش</p>
          <p className="text-2xl font-extrabold">{sellRequests.length.toLocaleString("fa-IR")}</p>
        </Card>
      </div>

      <section aria-labelledby="recent-orders" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="recent-orders" className="text-xl">سفارش‌های اخیر</h2>
          <Link href="/dashboard/orders" className="text-sm">همه سفارش‌ها</Link>
        </div>
        {orders.length === 0 ? (
          <EmptyState title="هنوز سفارشی ثبت نکرده‌اید" description="برای خرید گلد یا اکانت، از صفحه مربوط درخواست خود را ثبت کنید." actionHref="/gold" actionLabel="خرید گلد" />
        ) : (
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link href={`/dashboard/orders/${order.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 no-underline text-fg hover:bg-elevated">
                  <span className="ltr-text font-semibold">{order.code}</span>
                  <Badge>{ORDER_STATUS_LABELS[order.status]}</Badge>
                  <span className="text-sm text-muted">{formatDateTime(order.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="recent-tickets" className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="recent-tickets" className="text-xl">تیکت‌های اخیر</h2>
          <Link href="/dashboard/tickets" className="text-sm">همه تیکت‌ها</Link>
        </div>
        {tickets.length === 0 ? (
          <p className="text-muted">تیکتی ثبت نشده است. از <Link href="/support/new">مرکز پشتیبانی</Link> تیکت بسازید.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link href={`/dashboard/tickets/${ticket.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 no-underline text-fg hover:bg-elevated">
                  <span className="font-semibold">{ticket.subject}</span>
                  <Badge>{TICKET_STATUS_LABELS[ticket.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="recent-sales" className="flex flex-col gap-4">
        <h2 id="recent-sales" className="text-xl">درخواست‌های فروش اکانت</h2>
        {sellRequests.length === 0 ? (
          <p className="text-muted">هنوز درخواست فروشی ثبت نکرده‌اید. <Link href="/support/sell-account">ثبت درخواست فروش</Link></p>
        ) : (
          <ul className="flex flex-col gap-3">
            {sellRequests.map((request) => (
              <li key={request.id}>
                <Link href={`/dashboard/sell-requests/${request.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface p-4 no-underline text-fg hover:bg-elevated">
                  <span className="ltr-text font-semibold">{request.code}</span>
                  <Badge>{SELL_REQUEST_STATUS_LABELS[request.status]}</Badge>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
