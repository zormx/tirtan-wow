import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime, formatToman } from "@/lib/format";
import { SELL_REQUEST_STATUS_LABELS, CONTACT_LABELS } from "@/lib/domain/labels";
import { SELL_REQUEST_STATUSES } from "@/lib/domain/constants";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { ActionForm } from "@/components/admin/action-form";
import { adminSellNote } from "@/features/admin/actions";
import { staffUpdateSellRequestAction } from "@/features/support/actions";

export const metadata = { title: "جزئیات درخواست فروش" };
export const dynamic = "force-dynamic";

function Row({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
      <dt className="text-sm text-muted sm:w-40">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}

export default async function AdminSellRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff("/admin/sell-requests", "sell_requests");
  const { id } = await params;
  const request = await db.accountSaleRequest.findUnique({
    where: { id },
    include: {
      user: { select: { displayName: true, email: true, phone: true } },
      notes: { orderBy: { createdAt: "desc" } },
      uploads: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!request) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl" dir="ltr">{request.code}</h1>
        <p className="text-sm text-muted">
          {SELL_REQUEST_STATUS_LABELS[request.status] ?? request.status} · ثبت {formatDateTime(request.createdAt)}
        </p>
      </div>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">اطلاعات اکانت</h2>
        <dl className="flex flex-col gap-2">
          <Row label="ریجن" value={request.regionCode} />
          <Row label="نسخه" value={request.editionName} />
          <Row label="تعداد کاراکتر" value={request.characterCount} />
          <Row label="نام کاراکتر" value={request.characterName} />
          <Row label="کلاس" value={request.characterClass} />
          <Row label="سطح" value={request.level} />
          <Row label="item level" value={request.itemLevel} />
          <Row label="سال ساخت" value={request.createdYear} />
          <Row label="مانت‌ها" value={request.mountsNote} />
          <Row label="دستاورد‌ها" value={request.achievementsNote} />
          <Row label="ترنسموگ" value={request.transmogNote} />
          <Row label="محدودیت‌ها" value={request.restrictionsNote} />
          <Row label="توضیح بیشتر" value={request.extraNote} />
          <Row label="لینک Armory" value={request.armoryUrl} />
          <Row label="قیمت درخواستی کاربر" value={request.askingPriceToman === null ? null : formatToman(request.askingPriceToman)} />
          <Row label="مالکیت" value={request.ownerClaimed ? "کاربر اعلام کرده مالک اکانت است" : "تأیید نشده"} />
          <Row label="پذیرش شرایط" value={formatDateTime(request.termsAcceptedAt)} />
        </dl>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg">تماس کاربر</h2>
        <dl className="flex flex-col gap-2" dir="ltr">
          <Row label="نام" value={request.displayName ?? request.user.displayName} />
          <Row label="ایمیل" value={request.email ?? request.user.email} />
          <Row label="موبایل" value={request.phone ?? request.user.phone} />
          <Row label="تلگرام" value={request.telegramId} />
          <Row label="دیسکورد" value={request.discordId} />
          <Row label="روش ترجیحی" value={CONTACT_LABELS[request.preferredContact] ?? request.preferredContact} />
        </dl>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg">تصاویر پیوست (خصوصی)</h2>
        {request.uploads.length === 0 ? (
          <p className="text-sm text-muted">تصویری پیوست نشده است.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm">
            {request.uploads.map((upload, index) => (
              <li key={upload.id}>
                <a href={`/files/${upload.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold">تصویر {(index + 1).toLocaleString("fa-IR")}</a>
                <span className="text-muted"> · {upload.width ?? "?"}×{upload.height ?? "?"}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">وضعیت و پیشنهاد</h2>
          <p className="text-sm text-muted">با ثبت این فرم، هیچ آگهی عمومی منتشر نمی‌شود. پیام عمومی، برای کاربر در حساب او نمایش داده می‌شود.</p>
          <ActionForm action={staffUpdateSellRequestAction} submitLabel="ذخیره">
            <input type="hidden" name="requestId" value={request.id} />
            <Field label="وضعیت" htmlFor="sell-status">
              <Select id="sell-status" name="status" defaultValue={request.status}>
                {SELL_REQUEST_STATUSES.map((value) => <option key={value} value={value}>{SELL_REQUEST_STATUS_LABELS[value]}</option>)}
              </Select>
            </Field>
            <Field label="قیمت پیشنهادی (تومان، اختیاری)" htmlFor="sell-offer" hint="فقط عدد صحیح. خالی بگذارید اگر پیشنهادی ندارید.">
              <Input id="sell-offer" name="offeredPriceToman" inputMode="numeric" dir="ltr" defaultValue={request.offeredPriceToman ?? ""} />
            </Field>
            <Field label="پیام عمومی برای کاربر (اختیاری)" htmlFor="sell-public-note">
              <Textarea id="sell-public-note" name="publicNote" rows={3} maxLength={1000} defaultValue={request.offerNote ?? ""} />
            </Field>
          </ActionForm>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-lg">یادداشت داخلی</h2>
          <p className="text-sm text-muted">فقط برای کارکنان. هرگز برای کاربر نمایش داده نمی‌شود.</p>
          <ActionForm action={adminSellNote} submitLabel="ثبت یادداشت">
            <input type="hidden" name="requestId" value={request.id} />
            <Field label="متن یادداشت" htmlFor="sell-note">
              <Textarea id="sell-note" name="body" rows={3} maxLength={2000} required />
            </Field>
          </ActionForm>
          <ul className="flex flex-col gap-2 text-sm">
            {request.notes.map((note) => (
              <li key={note.id} className="rounded-control border border-line p-3">
                <p>{note.body}</p>
                <p className="mt-1 text-xs text-muted">{formatDateTime(note.createdAt)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
