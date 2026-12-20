"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormStatus } from "@/components/ui/form-status";
import { IDLE_STATE, type ActionState } from "@/lib/server/action-state";
import { loginAction, registerAction } from "@/features/auth/actions";

function PasswordInput({ id, name, autoComplete, error, describedBy }: {
  id: string;
  name: string;
  autoComplete: string;
  error?: string;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        dir="ltr"
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className="pe-12"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "مخفی‌کردن رمز عبور" : "نمایش رمز عبور"}
        aria-pressed={visible}
        className="absolute inset-y-0 end-1 my-auto inline-flex size-11 items-center justify-center rounded-control text-muted hover:text-fg"
      >
        {visible ? <EyeOff aria-hidden={true} className="size-5" /> : <Eye aria-hidden={true} className="size-5" />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<ActionState, FormData>(loginAction, IDLE_STATE);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormStatus state={state} />
      <Field label="ایمیل یا شماره موبایل" htmlFor="identifier" error={errors.identifier} required>
        <Input
          id="identifier"
          name="identifier"
          dir="ltr"
          autoComplete="username"
          defaultValue={values.identifier ?? ""}
          aria-invalid={!!errors.identifier}
          aria-describedby={fieldDescribedBy("identifier", undefined, errors.identifier)}
          placeholder="name@example.com یا 09123456789"
        />
      </Field>
      <Field label="رمز عبور" htmlFor="password" error={errors.password} required>
        <PasswordInput id="password" name="password" autoComplete="current-password" error={errors.password} describedBy={fieldDescribedBy("password", undefined, errors.password)} />
      </Field>
      <SubmitButton pendingLabel="در حال ورود…" size="lg">
        ورود به حساب
      </SubmitButton>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState<ActionState, FormData>(registerAction, IDLE_STATE);
  const values = state.values ?? {};
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormStatus state={state} />
      <p className="text-sm text-muted">
        ایمیل یا شماره موبایل؛ حداقل یکی از این دو را وارد کنید. هر دو را هم می‌توانید وارد کنید.
      </p>
      <Field label="نام نمایشی" htmlFor="displayName" hint="اختیاری" error={errors.displayName}>
        <Input id="displayName" name="displayName" defaultValue={values.displayName ?? ""} autoComplete="nickname" maxLength={60} />
      </Field>
      <Field label="ایمیل" htmlFor="email" error={errors.email} hint="اختیاری در صورت ورود شماره موبایل">
        <Input id="email" name="email" type="email" dir="ltr" defaultValue={values.email ?? ""} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={fieldDescribedBy("email", "اختیاری در صورت ورود شماره موبایل", errors.email)} />
      </Field>
      <Field label="شماره موبایل" htmlFor="phone" error={errors.phone} hint="مثال: 09123456789 (ارقام فارسی هم پذیرفته می‌شود)">
        <Input id="phone" name="phone" type="tel" dir="ltr" defaultValue={values.phone ?? ""} autoComplete="tel" aria-invalid={!!errors.phone} aria-describedby={fieldDescribedBy("phone", "مثال: 09123456789 (ارقام فارسی هم پذیرفته می‌شود)", errors.phone)} />
      </Field>
      <Field label="رمز عبور" htmlFor="password" error={errors.password} hint="حداقل ۱۲ کاراکتر" required>
        <PasswordInput id="password" name="password" autoComplete="new-password" error={errors.password} describedBy={fieldDescribedBy("password", "حداقل ۱۲ کاراکتر", errors.password)} />
      </Field>
      <Field label="تأیید رمز عبور" htmlFor="passwordConfirm" error={errors.passwordConfirm} required>
        <PasswordInput id="passwordConfirm" name="passwordConfirm" autoComplete="new-password" error={errors.passwordConfirm} describedBy={fieldDescribedBy("passwordConfirm", undefined, errors.passwordConfirm)} />
      </Field>
      <div className="flex flex-col gap-1.5">
        <label className="flex items-start gap-3 text-sm leading-7">
          <input type="checkbox" name="acceptTerms" className="mt-2 size-5 shrink-0 accent-[var(--brand)]" aria-invalid={!!errors.acceptTerms} aria-describedby={errors.acceptTerms ? "acceptTerms-error" : undefined} />
          <span>
            <a href="/terms" target="_blank" rel="noopener noreferrer">شرایط استفاده و خرید</a> و{" "}
            <a href="/privacy" target="_blank" rel="noopener noreferrer">حریم خصوصی</a> را خوانده‌ام و می‌پذیرم.
          </span>
        </label>
        {errors.acceptTerms ? <p id="acceptTerms-error" role="alert" className="text-sm text-danger-text">{errors.acceptTerms}</p> : null}
      </div>
      <SubmitButton pendingLabel="در حال ساخت حساب…" size="lg">
        ساخت حساب کاربری
      </SubmitButton>
    </form>
  );
}
