import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-20 text-center">
      <p className="text-sm font-semibold text-brand-text">خطای ۴۰۴</p>
      <h1 className="text-2xl md:text-3xl">این صفحه پیدا نشد</h1>
      <p className="text-muted">ممکن است آدرس اشتباه باشد یا این محصول دیگر منتشر نباشد.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonClasses("primary", "md")}>صفحه اصلی</Link>
        <Link href="/accounts" className={buttonClasses("secondary", "md")}>اکانت‌ها</Link>
        <Link href="/gold" className={buttonClasses("secondary", "md")}>گلد</Link>
      </div>
    </div>
  );
}
