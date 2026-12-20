import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatNumber, formatToman } from "@/lib/format";
import { DELIVERY_STATUS_LABELS, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/domain/labels";
import { releaseExpiredReservations } from "@/features/orders/service";
import { cancelOrderAction } from "@/features/orders/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata: Metadata = { title: "جزئیات سفارش" };

export default async function OrderDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; cancelled?: string; error?: string }>;
}) {
  const { id } = await params;
  const flags = await searchParams;
  const user = await requireUser(`/dashboard/orders/${id}`);
  await releaseExpiredReservations();
  const order = await db.order.findFirst({
    where: { id, userId: user.id },
    include: {
      items: true,
      reservations: { orderBy: { createdAt: "desc" }, take: 1 },
      payments: { orderBy: { reviewedAt: "desc" }, take: 5 },
    },
  });
  if (!order) notFound();

  const item = order.items[0];
  const reservation = order.reservations[0];
  const canCancel = order.paymentStatus !== "PAID" && (order.status === "PLACED" || order.status === "IN_REVIEW");
  const isInquiry = order.kind === "INQUIRY";

  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="مسیر صفحه" className="text-sm text-muted">
        <Link href="/dashboard/orders">سفارش‌های من</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page" className="ltr-text">{order.code}</span>
      </nav>

      {flags.created ? <Alert tone="success" title="درخواست شما ثبت شد.">کد پیگیری: <span className="ltr-text font-bold">{order.code}</span>. برای هماهنگی پرداخت و تحویل، این کد را نگه دارید.</Alert> : null}
      {flags.cancelled ? <Alert tone="info" title="سفارش لغو شد." /> : null}
      {flags.error === "cancel" ? <Alert tone="error" title="لغو سفارش انجام نشد. وضعیت سفارش را بررسی کنید." /> : null}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl">سفارش <span className="ltr-text">{order.code}</span></h1>
          <p className="text-sm text-muted">ثبت شده در {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone={order.status === "COMPLETED" ? "success" : order.status === "CANCELLED" || order.status === "EXPIRED" ? "danger" : "neutral"}>{ORDER_STATUS_LABELS[order.status]}</Badge>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <h2 className="text-xl">جزئیات محصول</h2>
            {item ? (
              <dl className="grid gap-3 sm:grid-cols-2">
                <Detail label="محصول" value={item.title} />
                <Detail label="بازی" value={item.gameName} />
                <Detail label="نسخه" value={item.editionName} />
                <Detail label="ریجن" value={item.regionName} />
                {item.realmName ? <Detail label="ریلم" value={item.realmName} /> : null}
                {item.factionName ? <Detail label="فکشن" value={item.factionName} /> : null}
                {item.quantityGold ? <Detail label="مقدار" value={`${formatNumber(item.quantityGold)} G`} /> : null}
                {order.characterName ? <Detail label="نام کاراکتر" value={order.characterName} /> : null}
                {item.unitPriceToman !== null && item.unitPriceToman !== undefined && item.unitAmountGold ? (
                  <Detail label="قیمت واحد" value={`${formatToman(item.unitPriceToman)} برای هر ${formatNumber(item.unitAmountGold)} G`} />
                ) : null}
              </dl>
            ) : null}
            {order.customerNote ? <p className="text-sm"><span className="font-semibold">توضیح شما:</span> {order.customerNote}</p> : null}
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="text-xl">وضعیت‌ها</h2>
            <dl className="grid gap-3 sm:grid-cols-3">
              <Detail label="وضعیت سفارش" value={ORDER_STATUS_LABELS[order.status] ?? order.status} />
              <Detail label="وضعیت پرداخت" value={PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus} />
              <Detail label="وضعیت تحویل" value={DELIVERY_STATUS_LABELS[order.deliveryStatus] ?? order.deliveryStatus} />
            </dl>
            {order.paymentStatus === "NOT_COORDINATED" ? (
              <p className="text-sm text-muted">پرداخت آنلاین در این نسخه فعال نیست. پشتیبانی برای هماهنگی پرداخت با شما تماس می‌گیرد؛ تا تأیید پرداخت توسط مدیر مجاز، سفارش پرداخت‌شده محسوب نمی‌شود.</p>
            ) : null}
            {order.paymentStatus === "NEEDS_FINANCE_REVIEW" ? (
              <Alert tone="warning" title="سفارش نیازمند رسیدگی مالی است.">
                موجودی در حال حاضر در دسترس نیست یا نیاز به بررسی دارد. تیم پشتیبانی با شما هماهنگ می‌کند؛ تحویل تا پایان بررسی انجام نمی‌شود.
              </Alert>
            ) : null}
            {order.status === "EXPIRED" ? <Alert tone="warning" title="این سفارش منقضی شده است." >مدت رزرو به پایان رسیده و موجودی آزاد شده است. برای ادامه، درخواست جدید ثبت کنید.</Alert> : null}
            {reservation && reservation.status === "ACTIVE" && order.paymentStatus !== "PAID" ? (
              <p className="text-sm">
                موجودی تا <span className="font-bold">{formatDateTime(reservation.expiresAt)}</span> برای شما رزرو است.
              </p>
            ) : null}
            {isInquiry ? <p className="text-sm text-muted">این درخواست استعلامی است؛ قیمت قطعی را پشتیبانی اعلام می‌کند.</p> : null}
          </Card>

          {order.payments.length > 0 ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-xl">تاریخچه بررسی پرداخت</h2>
              <ul className="flex flex-col gap-2 text-sm">
                {order.payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap justify-between gap-2 border-b border-line/60 pb-2">
                    <span>{payment.kind === "CONFIRMED" ? "پرداخت تأیید شد" : payment.kind === "REFUNDED" ? "بازپرداخت ثبت شد" : "ثبت شد"}</span>
                    <span className="text-muted">{formatDateTime(payment.reviewedAt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>

        <aside className="flex flex-col gap-4">
          <Card className="flex flex-col gap-3">
            <h2 className="text-lg">مبلغ</h2>
            <p className="text-2xl font-extrabold">{order.totalToman !== null ? formatToman(order.totalToman) : "نیازمند استعلام"}</p>
            <p className="text-sm text-muted">مبلغ ثبت‌شده در لحظه ثبت سفارش است و با تغییر قیمت بعدی محصول تغییر نمی‌کند.</p>
          </Card>
          {canCancel ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-lg">لغو سفارش</h2>
              <p className="text-sm text-muted">تا قبل از تأیید پرداخت می‌توانید سفارش را لغو کنید. موجودی رزروشده آزاد می‌شود.</p>
              <form action={cancelOrderAction}>
                <input type="hidden" name="orderId" value={order.id} />
                <SubmitButton variant="danger" pendingLabel="در حال لغو…">لغو سفارش</SubmitButton>
              </form>
            </Card>
          ) : null}
          <Card className="flex flex-col gap-3">
            <h2 className="text-lg">پشتیبانی</h2>
            <p className="text-sm text-muted">برای پیگیری این سفارش، کد <span className="ltr-text">{order.code}</span> را ذکر کنید.</p>
            <Link href={`/support/new?category=ORDER_FOLLOWUP`} className={buttonClasses("secondary", "md")}>
              ثبت تیکت برای این سفارش
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line/60 pb-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
