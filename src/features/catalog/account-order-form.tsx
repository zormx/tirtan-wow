"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { newIdempotencyKey } from "@/lib/client/idempotency";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormStatus } from "@/components/ui/form-status";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/input";
import { IDLE_STATE, type ActionState } from "@/lib/server/action-state";
import { placeAccountOrderAction } from "@/features/orders/actions";

export function AccountOrderForm({ productId, requiresInquiry, isLoggedIn, nextPath, disabledReason }: {
  productId: string;
  requiresInquiry: boolean;
  isLoggedIn: boolean;
  nextPath: string;
  disabledReason: string | null;
}) {
  // One key per mounted form: a double submit reuses it, so the server returns the first order.
  const [idempotencyKey] = useState(newIdempotencyKey);
  const [state, action] = useActionState<ActionState, FormData>(placeAccountOrderAction, IDLE_STATE);
  const errors = state.fieldErrors ?? {};

  if (!isLoggedIn) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">برای ثبت درخواست خرید، وارد حساب شوید.</p>
        <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="inline-flex min-h-[52px] items-center justify-center rounded-control bg-brand px-6 font-semibold text-on-brand no-underline">
          ورود و ادامه
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <FormStatus state={state} />
      {disabledReason ? <p className="text-sm text-muted">{disabledReason}</p> : null}
      <Field label="توضیحات برای پشتیبانی (اختیاری)" htmlFor="customerNote" error={errors.customerNote} hint="رمز بازی یا کد ورود را ننویسید.">
        <Textarea id="customerNote" name="customerNote" maxLength={500} disabled={!!disabledReason} />
      </Field>
      <SubmitButton size="lg" pendingLabel="در حال ثبت…" disabled={!!disabledReason}>
        {requiresInquiry ? "ثبت درخواست استعلام" : "درخواست خرید اکانت"}
      </SubmitButton>
    </form>
  );
}
