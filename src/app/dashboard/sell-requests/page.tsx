import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatToman } from "@/lib/format";
import { SELL_REQUEST_STATUS_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "درخواست‌های فروش من" };

export default async function SellRequestsPage() {
  const user = await requireUser("/dashboard/sell-requests");
  const requests = await db.accountSaleRequest.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl md:text-3xl">درخواست‌های فروش من</h1>
        <Link href="/support/sell-account" className={buttonClasses("primary", "md")}>درخواست فروش جدید</Link>
      </div>
      {requests.length === 0 ? (
        <EmptyState title="هنوز درخواست فروشی ندارید" description="اگر قصد فروش اکانت دارید، فرم خصوصی درخواست فروش را تکمیل کنید." actionHref="/support/sell-account" actionLabel="ثبت درخواست فروش" />
      ) : (
        <ul className="flex flex-col gap-3">
          {requests.map((request) => (
            <li key={request.id}>
              <Link href={`/dashboard/sell-requests/${request.id}`} className="grid gap-2 rounded-card border border-line bg-surface p-4 no-underline text-fg hover:bg-elevated md:grid-cols-[1fr_auto_auto] md:items-center">
                <span className="ltr-text font-semibold">{request.code}</span>
                <Badge>{SELL_REQUEST_STATUS_LABELS[request.status]}</Badge>
                <span className="text-sm text-muted">{formatDateTime(request.createdAt)}{request.offeredPriceToman ? ` · ${formatToman(request.offeredPriceToman)}` : ""}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
