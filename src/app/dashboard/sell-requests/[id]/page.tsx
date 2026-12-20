import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatToman } from "@/lib/format";
import { CONTACT_LABELS, SELL_REQUEST_STATUS_LABELS } from "@/lib/domain/labels";

export const metadata: Metadata = { title: "درخواست فروش" };

export default async function SellRequestDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const flags = await searchParams;
  const user = await requireUser(`/dashboard/sell-requests/${id}`);
  // Staff notes (SellRequestNote) and uploaded files are never listed here for the customer.
  const request = await db.accountSaleRequest.findFirst({ where: { id, userId: user.id } });
  if (!request) notFound();

  const rows: [string, string | null][] = [
    ["نسخه", request.editionName],
    ["ریجن", request.regionCode],
    ["تعداد کاراکترها", String(request.characterCount)],
    ["کلاس", request.characterClass],
    ["لول", request.level !== null ? String(request.level) : null],
    ["آیتم‌لول", request.itemLevel !== null ? String(request.itemLevel) : null],
    ["سال ساخت", request.createdYear !== null ? String(request.createdYear) : null],
    ["ماونت‌ها", request.mountsNote],
    ["اچیومنت‌ها", request.achievementsNote],
    ["ترنسماگ‌ها", request.transmogNote],
    ["محدودیت‌ها", request.restrictionsNote],
    ["توضیحات", request.extraNote],
    ["روش ارتباط ترجیحی", CONTACT_LABELS[request.preferredContact] ?? request.preferredContact],
  ];

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="مسیر صفحه" className="text-sm text-muted">
        <Link href="/dashboard/sell-requests">درخواست‌های فروش</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page" className="ltr-text">{request.code}</span>
      </nav>
      {flags.created ? <Alert tone="success" title="درخواست فروش ثبت شد." >این درخواست خصوصی است و بدون بررسی منتشر نمی‌شود. پیگیری آن از تیکت مرتبط انجام می‌شود.</Alert> : null}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl">درخواست فروش <span className="ltr-text">{request.code}</span></h1>
          <p className="text-sm text-muted">ثبت‌شده در {formatDateTime(request.createdAt)}</p>
        </div>
        <Badge tone={request.status === "ACCEPTED" ? "success" : request.status === "REJECTED" ? "danger" : "neutral"}>{SELL_REQUEST_STATUS_LABELS[request.status]}</Badge>
      </header>

      {request.status === "NEEDS_INFO" ? <Alert tone="warning" title="فروشگاه اطلاعات بیشتری می‌خواهد." >برای ارسال اطلاعات تکمیلی، از تیکت مرتبط با این درخواست پاسخ دهید.</Alert> : null}
      {request.status === "PRICE_OFFERED" && request.offeredPriceToman ? (
        <Alert tone="info" title={`پیشنهاد قیمت: ${formatToman(request.offeredPriceToman)}`}>
          {request.offerNote ? request.offerNote : "پیشنهاد قیمت ثبت شده است؛ برای پاسخ از پشتیبانی استفاده کنید."}
        </Alert>
      ) : null}
      {request.status === "REJECTED" && request.offerNote ? <Alert tone="error" title="درخواست رد شد.">{request.offerNote}</Alert> : null}

      <Card className="flex flex-col gap-4">
        <h2 className="text-xl">مشخصات ثبت‌شده</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.filter((row): row is [string, string] => !!row[1]).map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 border-b border-line/60 pb-3">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="whitespace-pre-line font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted">ادعای شما پیش از بررسی به‌عنوان تأییدشده نمایش داده نمی‌شود.</p>
      </Card>

      {request.ticketId ? (
        <Link href={`/dashboard/tickets/${request.ticketId}`} className={buttonClasses("secondary", "md", "w-fit")}>
          گفتگو و پیام‌های این درخواست
        </Link>
      ) : null}
    </div>
  );
}
