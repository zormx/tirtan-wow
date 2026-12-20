import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatToman, formatNumber } from "@/lib/format";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, DELIVERY_STATUS_LABELS } from "@/lib/domain/labels";
import { ORDER_STATUSES, PAYMENT_STATUSES, DELIVERY_STATUSES } from "@/lib/domain/constants";
import { getCurrentUser } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/permissions";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { ActionForm } from "@/components/admin/action-form";
import { adminOrderDelivery, adminOrderFirmPrice, adminOrderNote, adminOrderPayment, adminOrderStatus } from "@/features/admin/actions";

export const metadata = { title: "جزئیات سفارش" };
export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("/admin/orders", "orders");
  const { id } = await params;
  const viewer = await getCurrentUser();
  const isOwner = viewer?.role === "OWNER";

  const order = await db.order.findUnique({
    where: { id },
    include: {
      user: { select: { displayName: true, email: true, phone: true, telegramId: true, discordId: true, preferredContact: true } },
      items: true,
      reservations: { orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" } },
      notes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) notFound();

  const hasFirmPrice = order.totalToman !== null;
  const canFinance = isOwner && hasPermission(viewer!, "payments");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl" dir="ltr">{order.code}</h1>
        <p className="text-sm text-muted">
          {order.kind === "INQUIRY" ? "استعلام" : "خرید"} · ثبت {formatDateTime(order.createdAt)}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-2">
          <h2 className="text-lg">وضعیت</h2>
          <p>سفارش: {ORDER_STATUS_LABELS[order.status] ?? order.status}</p>
          <p>پرداخت: {PAYMENT_STATUS_LABELS[order.paymentStatus] ?? order.paymentStatus}</p>
          <p>تحویل: {DELIVERY_STATUS_LABELS[order.deliveryStatus] ?? order.deliveryStatus}</p>
          <p>مبلغ: {order.totalToman === null ? "قیمت قطعی ثبت نشده" : formatToman(order.totalToman)}</p>
        </Card>
        <Card className="flex flex-col gap-2">
          <h2 className="text-lg">مشتری</h2>
          <p>{order.user.displayName ?? "بدون نام"}</p>
          <p dir="ltr" className="text-sm">{order.user.email ?? ""} {order.user.phone ?? ""}</p>
          <p className="text-sm text-muted">روش ارتباط ترجیحی: {order.user.preferredContact}</p>
          {order.user.telegramId ? <p className="text-sm" dir="ltr">تلگرام: {order.user.telegramId}</p> : null}
          {order.user.discordId ? <p className="text-sm" dir="ltr">دیسکورد: {order.user.discordId}</p> : null}
          {order.characterName ? <p className="text-sm">کاراکتر: {order.characterName}</p> : null}
          {order.customerNote ? <p className="text-sm">یادداشت مشتری: {order.customerNote}</p> : null}
        </Card>
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg">آیتم‌ها</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="rounded-control border border-line p-3">
              <p className="font-semibold">{item.title}</p>
              <p className="text-muted">
                {item.gameName} · {item.editionName} · {item.regionName}
                {item.realmName ? ` · ${item.realmName}` : ""}
                {item.factionName ? ` · ${item.factionName}` : ""}
              </p>
              {item.quantityGold !== null ? <p>مقدار: {formatNumber(item.quantityGold)} G</p> : null}
              {item.lineTotalToman !== null ? <p>جمع ردیف: {formatToman(item.lineTotalToman)}</p> : null}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg">رزرو موجودی</h2>
        {order.reservations.length === 0 ? (
          <p className="text-sm text-muted">رزروی برای این سفارش ثبت نشده است.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {order.reservations.map((reservation) => (
              <li key={reservation.id}>
                وضعیت: {reservation.status} · انقضا: {formatDateTime(reservation.expiresAt)}
                {reservation.quantityGold ? ` · ${formatNumber(reservation.quantityGold)} G` : ""}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">تغییر وضعیت سفارش</h2>
          <ActionForm action={adminOrderStatus} submitLabel="ثبت وضعیت">
            <input type="hidden" name="orderId" value={order.id} />
            <Field label="وضعیت جدید" htmlFor="order-status">
              <Select id="order-status" name="to" defaultValue={order.status}>
                {ORDER_STATUSES.map((value) => <option key={value} value={value}>{ORDER_STATUS_LABELS[value]}</option>)}
              </Select>
            </Field>
          </ActionForm>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">وضعیت تحویل</h2>
          <ActionForm action={adminOrderDelivery} submitLabel="ثبت تحویل">
            <input type="hidden" name="orderId" value={order.id} />
            <Field label="وضعیت تحویل" htmlFor="delivery-status">
              <Select id="delivery-status" name="to" defaultValue={order.deliveryStatus}>
                {DELIVERY_STATUSES.map((value) => <option key={value} value={value}>{DELIVERY_STATUS_LABELS[value]}</option>)}
              </Select>
            </Field>
          </ActionForm>
        </Card>

        {order.kind === "INQUIRY" || !hasFirmPrice ? (
          <Card className="flex flex-col gap-4">
            <h2 className="text-lg">قیمت قطعی</h2>
            <ActionForm action={adminOrderFirmPrice} submitLabel="ثبت قیمت">
              <input type="hidden" name="orderId" value={order.id} />
              <Field label="مبلغ کل (تومان)" htmlFor="firm-price" hint="فقط عدد صحیح. پس از ثبت، پرداخت می‌تواند هماهنگ شود.">
                <Input id="firm-price" name="totalToman" inputMode="numeric" dir="ltr" required />
              </Field>
            </ActionForm>
          </Card>
        ) : null}

        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">ثبت پرداخت</h2>
          {canFinance ? (
            <ActionForm action={adminOrderPayment} submitLabel="ثبت وضعیت پرداخت">
              <input type="hidden" name="orderId" value={order.id} />
              <Field label="وضعیت پرداخت" htmlFor="payment-status">
                <Select id="payment-status" name="to" defaultValue={order.paymentStatus}>
                  {PAYMENT_STATUSES.map((value) => <option key={value} value={value}>{PAYMENT_STATUS_LABELS[value]}</option>)}
                </Select>
              </Field>
              <Field label="شماره پیگیری پرداخت (اختیاری)" htmlFor="payment-reference">
                <Input id="payment-reference" name="reference" dir="ltr" maxLength={100} />
              </Field>
              <Field label="یادداشت داخلی (اختیاری)" htmlFor="payment-note">
                <Textarea id="payment-note" name="note" maxLength={500} rows={2} />
              </Field>
            </ActionForm>
          ) : (
            <p className="text-sm text-muted">ثبت تأیید پرداخت فقط برای مالک سایت انجام می‌شود. درگاه پرداخت آنلاین در این نسخه فعال نیست.</p>
          )}
          <ul className="flex flex-col gap-1 text-sm">
            {order.payments.map((payment) => (
              <li key={payment.id}>
                {formatDateTime(payment.createdAt)} · {payment.kind} · {formatToman(payment.amountToman)}
                {payment.reference ? ` · ${payment.reference}` : ""}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">یادداشت‌های داخلی</h2>
        <p className="text-sm text-muted">این یادداشت‌ها فقط برای کارکنان نمایش داده می‌شوند و برای مشتری قابل دیدن نیستند.</p>
        <ActionForm action={adminOrderNote} submitLabel="ثبت یادداشت">
          <input type="hidden" name="orderId" value={order.id} />
          <Field label="متن یادداشت" htmlFor="order-note">
            <Textarea id="order-note" name="body" rows={3} maxLength={1000} required />
          </Field>
        </ActionForm>
        <ul className="flex flex-col gap-2 text-sm">
          {order.notes.map((note) => (
            <li key={note.id} className="rounded-control border border-line p-3">
              <p>{note.body}</p>
              <p className="mt-1 text-xs text-muted">{formatDateTime(note.createdAt)}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
