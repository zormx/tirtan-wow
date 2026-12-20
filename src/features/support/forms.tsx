"use client";

import { useActionState, useState } from "react";
import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormStatus } from "@/components/ui/form-status";
import { IDLE_STATE, type ActionState } from "@/lib/server/action-state";
import { createSellRequestAction, createTicketAction, replyTicketAction } from "@/features/support/actions";
import { TICKET_CATEGORY_LABELS } from "@/lib/domain/labels";
import { PREFERRED_CONTACTS } from "@/lib/domain/constants";
import { CONTACT_LABELS } from "@/lib/domain/labels";
import { ALLOWED_IMAGE_MIME, MAX_FORM_IMAGES, MAX_UPLOAD_BYTES } from "@/lib/domain/constants";
import { Alert } from "@/components/ui/alert";

const CATEGORY_OPTIONS = ["GOLD_PURCHASE", "ACCOUNT_PURCHASE", "ORDER_FOLLOWUP", "ACCOUNT_ISSUE", "OTHER"] as const;

export function TicketForm({ initialCategory, initialSubject, orders }: {
  initialCategory?: string;
  initialSubject?: string;
  orders: { id: string; code: string }[];
}) {
  const [state, action] = useActionState<ActionState, FormData>(createTicketAction, IDLE_STATE);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  const category = values.category ?? initialCategory ?? "OTHER";
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormStatus state={state} />
      <Field label="موضوع" htmlFor="category" required error={errors.category}>
        <Select id="category" name="category" defaultValue={category}>
          {CATEGORY_OPTIONS.map((c) => <option key={c} value={c}>{TICKET_CATEGORY_LABELS[c]}</option>)}
        </Select>
      </Field>
      {orders.length > 0 ? (
        <Field label="سفارش مرتبط (اختیاری)" htmlFor="orderId" error={errors.orderId}>
          <Select id="orderId" name="orderId" defaultValue={values.orderId ?? ""}>
            <option value="">بدون سفارش</option>
            {orders.map((o) => <option key={o.id} value={o.id}>{o.code}</option>)}
          </Select>
        </Field>
      ) : null}
      <Field label="عنوان" htmlFor="subject" required error={errors.subject}>
        <Input id="subject" name="subject" maxLength={120} defaultValue={values.subject ?? initialSubject ?? ""} aria-invalid={!!errors.subject} aria-describedby={fieldDescribedBy("subject", undefined, errors.subject)} />
      </Field>
      <Field label="متن پیام" htmlFor="body" required error={errors.body} hint="رمز بازی، کد ورود، کد بازیابی یا اطلاعات Battle.net را ارسال نکنید.">
        <Textarea id="body" name="body" rows={6} maxLength={4000} defaultValue={values.body ?? ""} aria-invalid={!!errors.body} aria-describedby={fieldDescribedBy("body", "hint", errors.body)} />
      </Field>
      <SubmitButton size="lg" pendingLabel="در حال ارسال…">ارسال تیکت</SubmitButton>
    </form>
  );
}

export function ReplyForm({ ticketId, disabled }: { ticketId: string; disabled?: boolean }) {
  const [state, action] = useActionState<ActionState, FormData>(replyTicketAction, IDLE_STATE);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="ticketId" value={ticketId} />
      <FormStatus state={state} />
      <Field label="پاسخ شما" htmlFor="reply-body" error={errors.body}>
        <Textarea id="reply-body" name="body" rows={4} maxLength={4000} defaultValue={state.values?.body ?? ""} disabled={disabled} />
      </Field>
      <SubmitButton disabled={disabled} pendingLabel="در حال ارسال…">ارسال پاسخ</SubmitButton>
    </form>
  );
}

export function SellRequestForm({ editions, regions, defaults }: {
  editions: { slug: string; name: string }[];
  regions: { code: string; name: string }[];
  defaults: { displayName: string; email: string; phone: string; telegramId: string; discordId: string; preferredContact: string };
}) {
  const [state, action] = useActionState<ActionState, FormData>(createSellRequestAction, IDLE_STATE);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  const v = (key: keyof typeof defaults | string, fallback = "") => values[key] ?? fallback;
  const [fileCount, setFileCount] = useState(0);
  const fileError = errors.images;

  return (
    <form action={action} encType="multipart/form-data" className="flex flex-col gap-10" noValidate>
      <FormStatus state={state} />

      <FormSection id="contact" title="اطلاعات تماس" description="این اطلاعات خصوصی است و در هیچ صفحه عمومی نمایش داده نمی‌شود. حداقل ایمیل یا شماره موبایل را وارد کنید.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="نام نمایشی (اختیاری)" htmlFor="displayName" error={errors.displayName}>
            <Input id="displayName" name="displayName" defaultValue={v("displayName", defaults.displayName)} maxLength={60} />
          </Field>
          <Field label="ایمیل" htmlFor="email" error={errors.email}>
            <Input id="email" name="email" type="email" dir="ltr" defaultValue={v("email", defaults.email)} aria-invalid={!!errors.email} />
          </Field>
          <Field label="شماره موبایل" htmlFor="phone" error={errors.phone}>
            <Input id="phone" name="phone" type="tel" dir="ltr" defaultValue={v("phone", defaults.phone)} aria-invalid={!!errors.phone} />
          </Field>
          <Field label="آیدی تلگرام (اختیاری)" htmlFor="telegramId" error={errors.telegramId}>
            <Input id="telegramId" name="telegramId" dir="ltr" defaultValue={v("telegramId", defaults.telegramId)} maxLength={64} />
          </Field>
          <Field label="آیدی دیسکورد (اختیاری)" htmlFor="discordId" error={errors.discordId}>
            <Input id="discordId" name="discordId" dir="ltr" defaultValue={v("discordId", defaults.discordId)} maxLength={64} />
          </Field>
          <Field label="روش ارتباط ترجیحی" htmlFor="preferredContact" required error={errors.preferredContact}>
            <Select id="preferredContact" name="preferredContact" defaultValue={v("preferredContact", defaults.preferredContact)}>
              {PREFERRED_CONTACTS.map((c) => <option key={c} value={c}>{CONTACT_LABELS[c]}</option>)}
            </Select>
          </Field>
        </div>
      </FormSection>

      <FormSection id="account" title="مشخصات اکانت" description="هر مشخصه‌ای را که نمی‌دانید خالی بگذارید. اطلاعات، پس از بررسی تأیید می‌شوند؛ ادعای شما به‌تنهایی تأیید نیست.">
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="نسخه" htmlFor="editionSlug" required error={errors.editionSlug}>
            <Select id="editionSlug" name="editionSlug" defaultValue={v("editionSlug")}>
              <option value="">انتخاب نسخه</option>
              {editions.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
            </Select>
          </Field>
          <Field label="ریجن" htmlFor="regionCode" required error={errors.regionCode}>
            <Select id="regionCode" name="regionCode" defaultValue={v("regionCode")}>
              <option value="">انتخاب ریجن</option>
              {regions.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
            </Select>
          </Field>
          <Field label="تعداد کاراکترها" htmlFor="characterCount" required error={errors.characterCount}>
            <Input id="characterCount" name="characterCount" inputMode="numeric" dir="ltr" defaultValue={v("characterCount")} />
          </Field>
          <Field label="نام کاراکتر اصلی (اختیاری)" htmlFor="characterName" error={errors.characterName}>
            <Input id="characterName" name="characterName" maxLength={64} defaultValue={v("characterName")} />
          </Field>
          <Field label="کلاس" htmlFor="characterClass" error={errors.characterClass}>
            <Input id="characterClass" name="characterClass" maxLength={40} defaultValue={v("characterClass")} />
          </Field>
          <Field label="لول" htmlFor="level" error={errors.level}>
            <Input id="level" name="level" inputMode="numeric" dir="ltr" defaultValue={v("level")} />
          </Field>
          <Field label="آیتم‌لول (اختیاری)" htmlFor="itemLevel" error={errors.itemLevel}>
            <Input id="itemLevel" name="itemLevel" inputMode="numeric" dir="ltr" defaultValue={v("itemLevel")} />
          </Field>
          <Field label="سال ساخت (اختیاری)" htmlFor="createdYear" error={errors.createdYear}>
            <Input id="createdYear" name="createdYear" inputMode="numeric" dir="ltr" defaultValue={v("createdYear")} />
          </Field>
          <Field label="لینک عمومی Armory (اختیاری)" htmlFor="armoryUrl" error={errors.armoryUrl} className="md:col-span-2">
            <Input id="armoryUrl" name="armoryUrl" type="url" dir="ltr" defaultValue={v("armoryUrl")} placeholder="https://" />
          </Field>
          <Field label="ماونت‌های مهم" htmlFor="mountsNote" error={errors.mountsNote}>
            <Textarea id="mountsNote" name="mountsNote" rows={3} maxLength={1000} defaultValue={v("mountsNote")} />
          </Field>
          <Field label="اچیومنت‌های مهم" htmlFor="achievementsNote" error={errors.achievementsNote}>
            <Textarea id="achievementsNote" name="achievementsNote" rows={3} maxLength={1000} defaultValue={v("achievementsNote")} />
          </Field>
          <Field label="ترنسماگ‌های مهم (اختیاری)" htmlFor="transmogNote" error={errors.transmogNote} className="md:col-span-2">
            <Textarea id="transmogNote" name="transmogNote" rows={2} maxLength={1000} defaultValue={v("transmogNote")} />
          </Field>
          <Field label="توضیح محدودیت‌ها یا سابقه مرتبط" htmlFor="restrictionsNote" error={errors.restrictionsNote} className="md:col-span-2">
            <Textarea id="restrictionsNote" name="restrictionsNote" rows={3} maxLength={2000} defaultValue={v("restrictionsNote")} />
          </Field>
          <Field label="توضیحات تکمیلی (اختیاری)" htmlFor="extraNote" error={errors.extraNote} className="md:col-span-2">
            <Textarea id="extraNote" name="extraNote" rows={3} maxLength={2000} defaultValue={v("extraNote")} />
          </Field>
        </div>
      </FormSection>

      <FormSection id="images" title="تصاویر غیرحساس" description={`حداکثر ${MAX_FORM_IMAGES} تصویر، هر کدام تا ۵ مگابایت (JPEG، PNG یا WebP). پیش از ارسال، هر تصویر را بررسی کنید: نام کاربری، ایمیل، شماره، آدرس یا هر اطلاعات شخصی را از تصویر پاک کنید.`}>
        <Field label="انتخاب تصاویر" htmlFor="images" error={fileError}>
          <input
            id="images"
            name="images"
            type="file"
            multiple
            accept={ALLOWED_IMAGE_MIME.join(",")}
            onChange={(event) => setFileCount(event.currentTarget.files?.length ?? 0)}
            className="min-h-11 w-full rounded-control border border-dashed border-line bg-surface p-3 text-sm file:me-3 file:rounded-control file:border-0 file:bg-elevated file:px-3 file:py-2 file:text-fg"
            aria-describedby="images-hint"
          />
        </Field>
        <p id="images-hint" className="text-sm text-muted">
          {fileCount > 0 ? `${fileCount.toLocaleString("fa-IR")} فایل انتخاب شده است.` : "هنوز فایلی انتخاب نشده است."} حجم هر فایل حداکثر {Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} مگابایت است.
        </p>
      </FormSection>

      <FormSection id="offer" title="پیشنهاد قیمت (اختیاری)" description="اگر قیمت پیشنهادی دارید، به تومان وارد کنید. قیمت نهایی را فروشگاه پس از بررسی اعلام می‌کند.">
        <Field label="قیمت پیشنهادی (تومان)" htmlFor="askingPriceToman" error={errors.askingPriceToman}>
          <Input id="askingPriceToman" name="askingPriceToman" inputMode="numeric" dir="ltr" defaultValue={v("askingPriceToman")} className="md:max-w-sm" />
        </Field>
      </FormSection>

      <FormSection id="terms" title="تأیید و هشدارها">
        <div className="flex flex-col gap-4">
          <Alert tone="warning" title="هشدار ریسک">
            انتقال یا فروش اکانت ممکن است با محدودیت یا بررسی بازی همراه باشد. Titan Shop ضمانت مجاز بودن یا بدون ریسک بودن این معامله را نمی‌دهد. برای رمز بازی، کد ورود یا کد بازیابی هیچ فرمی درخواست نمی‌کند.
          </Alert>
          <CheckboxRow name="ownerClaimed" error={errors.ownerClaimed}>
            اظهار می‌کنم که مالک اصلی یا دارای مجوز فروش این اکانت هستم.
          </CheckboxRow>
          <CheckboxRow name="acceptTerms" error={errors.acceptTerms}>
            شرایط فروش اکانت و هشدارهای بالا را خوانده‌ام و می‌پذیرم. این درخواست خصوصی است و بدون تأیید مدیر منتشر نمی‌شود.
          </CheckboxRow>
        </div>
      </FormSection>

      <div className="flex flex-col gap-3 md:flex-row md:justify-end">
        <SubmitButton size="lg" pendingLabel="در حال ثبت…" className="md:min-w-64">ثبت درخواست فروش</SubmitButton>
      </div>
    </form>
  );
}

function FormSection({ id, title, description, children }: { id: string; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-5 border-t border-line pt-8">
      <div className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-xl">{title}</h2>
        {description ? <p className="text-sm text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function CheckboxRow({ name, error, children }: { name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex items-start gap-3 text-sm leading-7">
        <input type="checkbox" name={name} className="mt-2 size-5 shrink-0 accent-[var(--brand)]" aria-invalid={!!error} />
        <span>{children}</span>
      </label>
      {error ? <p role="alert" className="text-sm text-danger-text">{error}</p> : null}
    </div>
  );
}
