import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = { title: "عدم دسترسی" };

export default function ForbiddenPage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-20 text-center">
      <p className="text-sm font-semibold text-brand-text">دسترسی محدود</p>
      <h1 className="text-2xl md:text-3xl">شما به این بخش دسترسی ندارید</h1>
      <p className="text-muted">اگر فکر می‌کنید این خطا اشتباه است، با مالک سایت هماهنگ کنید.</p>
      <div className="flex justify-center gap-3">
        <Link href="/" className={buttonClasses("secondary", "md")}>صفحه اصلی</Link>
      </div>
    </div>
  );
}
