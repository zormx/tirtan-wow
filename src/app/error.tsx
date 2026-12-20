"use client";

import { buttonClasses } from "@/components/ui/button";

/** Error details stay in server logs; the visitor only sees this generic message. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-20 text-center" role="alert">
      <h1 className="text-2xl md:text-3xl">خطایی رخ داد</h1>
      <p className="text-muted">درخواست شما انجام نشد. دوباره تلاش کنید؛ اگر مشکل ادامه داشت، از پشتیبانی کمک بگیرید.</p>
      <div className="flex justify-center gap-3">
        <button type="button" onClick={() => reset()} className={buttonClasses("primary", "md")}>تلاش دوباره</button>
        <a href="/support" className={buttonClasses("secondary", "md")}>پشتیبانی</a>
      </div>
    </div>
  );
}
