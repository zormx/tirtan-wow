"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { buttonClasses, type ButtonVariant } from "@/components/ui/button";

type Result = { ok: boolean; message: string };

/**
 * Generic staff form. Calls a server action with the form data, shows the result text,
 * and refreshes server data on success. Pending state prevents double submits.
 */
export function ActionForm({ action, submitLabel, children, variant = "primary", confirmText, className }: {
  action: (formData: FormData) => Promise<Result>;
  submitLabel: string;
  children: ReactNode;
  variant?: ButtonVariant;
  confirmText?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<Result | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmText && !window.confirm(confirmText)) return;
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const outcome = await action(formData);
      setResult(outcome);
      if (outcome.ok) router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className={className ?? "flex flex-col gap-3"}>
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} aria-busy={pending} className={buttonClasses(variant, "md")}>
          {pending ? "در حال ثبت…" : submitLabel}
        </button>
        {result ? (
          <p role="status" className={`text-sm ${result.ok ? "text-success-text" : "text-danger-text"}`}>
            {result.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}
