"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { newIdempotencyKey } from "@/lib/client/idempotency";
import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Alert } from "@/components/ui/alert";
import { FormStatus } from "@/components/ui/form-status";
import { IDLE_STATE, type ActionState } from "@/lib/server/action-state";
import { placeGoldOrderAction } from "@/features/orders/actions";
import { formatNumber, formatToman } from "@/lib/format";
import { quoteGold, validateGoldQuantity, type GoldOfferRules } from "@/features/catalog/gold-rules";
import type { GoldOfferView } from "@/features/catalog/service";
import { toLatinDigits } from "@/lib/normalize";

export function GoldOrderForm({ offer, initialAmount, isLoggedIn, nextPath }: {
  offer: GoldOfferView;
  initialAmount: string;
  isLoggedIn: boolean;
  nextPath: string;
}) {
  // One key per mounted form: a double submit reuses it, so the server returns the first order.
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [state, action] = useActionState<ActionState, FormData>(placeGoldOrderAction, IDLE_STATE);
  const [amount, setAmount] = useState(initialAmount);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};

  const rules: GoldOfferRules = useMemo(
    () => ({
      unitAmount: offer.unitAmount,
      unitPriceToman: offer.unitPriceToman,
      requiresInquiry: offer.requiresInquiry,
      minAmount: offer.minAmount,
      maxAmount: offer.maxAmount,
      stepAmount: offer.stepAmount,
      stockAmount: offer.availableAmount,
      reservedAmount: 0,
      isActive: true,
    }),
    [offer],
  );

  const check = amount.trim() === "" ? null : validateGoldQuantity(rules, amount);
  const quantity = check?.ok ? check.quantity : null;
  const quote = quantity !== null ? quoteGold(rules, quantity) : null;
  const isInquiry = offer.requiresInquiry || offer.unitPriceToman === null;
  const outOfStock = offer.status === "OUT_OF_STOCK";
  const amountError = errors.quantity ?? (check && !check.ok ? check.reason : undefined);

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="info" title="برای ثبت درخواست، وارد شوید">
          درخواست خرید فقط برای کاربران واردشده ثبت می‌شود تا بتوانید کد پیگیری و وضعیت سفارش را در حساب خود ببینید.
        </Alert>
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="inline-flex min-h-[52px] items-center justify-center rounded-control bg-brand px-6 font-semibold text-on-brand no-underline">
          ورود و ادامه
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="offerId" value={offer.id} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FormStatus state={state} />

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="مقدار گلد" htmlFor="quantity" required hint={`حداقل ${formatNumber(offer.minAmount)} و حداکثر ${formatNumber(offer.maxAmount)} G با گام ${formatNumber(offer.stepAmount)} G`} error={amountError}>
          <div className="relative">
            <Input
              id="quantity"
              name="quantity"
              inputMode="numeric"
              dir="ltr"
              value={amount}
              onChange={(event) => setAmount(toLatinDigits(event.target.value))}
              aria-invalid={!!amountError}
              aria-describedby={fieldDescribedBy("quantity", "range", amountError)}
              className="pe-12"
              disabled={outOfStock}
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-muted">G</span>
          </div>
        </Field>
        <div className="flex flex-col justify-end gap-1 text-sm text-muted">
          <p>موجودی قابل سفارش: <span className="font-semibold text-fg">{formatNumber(offer.availableAmount)} G</span></p>
        </div>
      </div>

      {offer.requiresRealm ? (
        <Field label="ریلم" htmlFor="realmId" required error={errors.realmId}>
          <Select id="realmId" name="realmId" defaultValue={values.realmId ?? ""} required>
            <option value="">انتخاب ریلم</option>
            {offer.realms.map((realm) => (
              <option key={realm.id} value={realm.id}>{realm.name}</option>
            ))}
          </Select>
        </Field>
      ) : null}

      {offer.requiresFaction ? (
        <Field label="فکشن" htmlFor="factionId" required error={errors.factionId}>
          <Select id="factionId" name="factionId" defaultValue={values.factionId ?? ""} required>
            <option value="">انتخاب فکشن</option>
            {offer.factions.map((faction) => (
              <option key={faction.id} value={faction.id}>{faction.name}</option>
            ))}
          </Select>
        </Field>
      ) : null}

      {offer.requiresCharacterName ? (
        <Field label="نام کاراکتر" htmlFor="characterName" required error={errors.characterName}>
          <Input id="characterName" name="characterName" maxLength={64} defaultValue={values.characterName ?? ""} />
        </Field>
      ) : null}

      <Field label="توضیحات (اختیاری)" htmlFor="customerNote" error={errors.customerNote} hint="رمز بازی، کد ورود یا اطلاعات Battle.net را اینجا نبرید.">
        <Textarea id="customerNote" name="customerNote" maxLength={500} defaultValue={values.customerNote ?? ""} />
      </Field>

      <section aria-labelledby="order-summary" className="flex flex-col gap-3 rounded-card border border-line bg-elevated p-5">
        <h2 id="order-summary" className="text-lg font-bold">خلاصه سفارش</h2>
        <dl className="grid gap-2 text-[15px] sm:grid-cols-2">
          <Row label="بازی" value={offer.gameName} />
          <Row label="نسخه" value={offer.editionName} />
          <Row label="ریجن" value={offer.regionName} />
          <Row label="مقدار" value={quantity !== null ? `${formatNumber(quantity)} G` : "—"} />
          <Row
            label="قیمت واحد"
            value={isInquiry || offer.unitPriceToman === null ? "نیازمند استعلام" : `${formatToman(offer.unitPriceToman)} برای هر ${formatNumber(offer.unitAmount)} G`}
          />
          <Row
            label="مبلغ نهایی"
            value={quote?.totalToman !== null && quote?.totalToman !== undefined ? formatToman(quote.totalToman) : isInquiry ? "نیازمند استعلام" : "—"}
          />
        </dl>
        <p className="text-sm text-muted">
          {isInquiry
            ? "این گزینه نیازمند استعلام است. درخواست شما ثبت می‌شود و پشتیبانی قیمت قطعی را اعلام می‌کند؛ تا آن زمان سفارش پرداخت‌شده محسوب نمی‌شود."
            : "پرداخت آنلاین فعال نیست. پس از ثبت درخواست، سفارش در وضعیت «ثبت‌شده» قرار می‌گیرد و هماهنگی پرداخت با پشتیبانی انجام می‌شود. موجودی شما تا مدت زمان رزرو نگه داشته می‌شود."}
        </p>
        {offer.deliveryNote ? <p className="text-sm">{offer.deliveryNote}</p> : null}
      </section>

      {outOfStock ? <Alert tone="warning" title="این گزینه فعلاً ناموجود است." /> : null}

      <SubmitButton pendingLabel="در حال ثبت…" size="lg" disabled={outOfStock || (check !== null && !check.ok)}>
        {isInquiry ? "ثبت درخواست استعلام" : "ثبت درخواست خرید"}
      </SubmitButton>
    </form>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line/60 pb-2 last:border-0 sm:last:border-b">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
