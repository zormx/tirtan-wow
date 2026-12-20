"use client";

import { useActionState } from "react";
import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input, Select } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormStatus } from "@/components/ui/form-status";
import { IDLE_STATE, type ActionState } from "@/lib/server/action-state";
import { changePasswordAction, updateProfileAction } from "@/features/auth/actions";
import { PREFERRED_CONTACTS } from "@/lib/domain/constants";
import { CONTACT_LABELS } from "@/lib/domain/labels";

export function ProfileForm({ defaults }: {
  defaults: { displayName: string; email: string; phone: string; telegramId: string; discordId: string; preferredContact: string };
}) {
  const [state, action] = useActionState<ActionState, FormData>(updateProfileAction, IDLE_STATE);
  const v = (key: keyof typeof defaults) => state.values?.[key] ?? defaults[key];
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormStatus state={state} />
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="نام نمایشی" htmlFor="displayName" error={errors.displayName}>
          <Input id="displayName" name="displayName" defaultValue={v("displayName")} maxLength={60} />
        </Field>
        <Field label="روش ارتباط ترجیحی" htmlFor="preferredContact" error={errors.preferredContact}>
          <Select id="preferredContact" name="preferredContact" defaultValue={v("preferredContact")}>
            {PREFERRED_CONTACTS.map((c) => <option key={c} value={c}>{CONTACT_LABELS[c]}</option>)}
          </Select>
        </Field>
        <Field label="ایمیل" htmlFor="email" error={errors.email} hint="تغییر ایمیل نیاز به رمز عبور فعلی دارد.">
          <Input id="email" name="email" type="email" dir="ltr" defaultValue={v("email")} aria-describedby={fieldDescribedBy("email", "hint", errors.email)} />
        </Field>
        <Field label="شماره موبایل" htmlFor="phone" error={errors.phone} hint="تغییر موبایل نیاز به رمز عبور فعلی دارد.">
          <Input id="phone" name="phone" type="tel" dir="ltr" defaultValue={v("phone")} aria-describedby={fieldDescribedBy("phone", "hint", errors.phone)} />
        </Field>
        <Field label="آیدی تلگرام (اختیاری)" htmlFor="telegramId" error={errors.telegramId}>
          <Input id="telegramId" name="telegramId" dir="ltr" maxLength={64} defaultValue={v("telegramId")} />
        </Field>
        <Field label="آیدی دیسکورد (اختیاری)" htmlFor="discordId" error={errors.discordId}>
          <Input id="discordId" name="discordId" dir="ltr" maxLength={64} defaultValue={v("discordId")} />
        </Field>
        <Field label="رمز عبور فعلی (فقط برای تغییر ایمیل یا موبایل)" htmlFor="currentPassword" error={errors.currentPassword}>
          <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" dir="ltr" />
        </Field>
      </div>
      <SubmitButton pendingLabel="در حال ذخیره…" className="md:w-fit">ذخیره اطلاعات</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState<ActionState, FormData>(changePasswordAction, IDLE_STATE);
  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <FormStatus state={state} />
      <Field label="رمز عبور فعلی" htmlFor="pw-current" error={errors.currentPassword} required>
        <Input id="pw-current" name="currentPassword" type="password" autoComplete="current-password" dir="ltr" />
      </Field>
      <Field label="رمز عبور جدید" htmlFor="pw-new" error={errors.newPassword} required hint="حداقل ۱۲ کاراکتر">
        <Input id="pw-new" name="newPassword" type="password" autoComplete="new-password" dir="ltr" aria-describedby={fieldDescribedBy("pw-new", "hint", errors.newPassword)} />
      </Field>
      <Field label="تکرار رمز عبور جدید" htmlFor="pw-confirm" error={errors.newPasswordConfirm} required>
        <Input id="pw-confirm" name="newPasswordConfirm" type="password" autoComplete="new-password" dir="ltr" />
      </Field>
      <SubmitButton variant="secondary" pendingLabel="در حال تغییر…" className="md:w-fit">تغییر رمز عبور</SubmitButton>
    </form>
  );
}
