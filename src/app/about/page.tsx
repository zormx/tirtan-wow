import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/features/settings/service";

export const metadata: Metadata = { title: "درباره فروشگاه" };

export default async function AboutPage() {
  const settings = await getPublicSiteSettings();
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <h1>درباره Titan Shop</h1>
      <div className="mt-8 flex flex-col gap-5 leading-9 text-muted">
        <p>Titan Shop یک فروشگاه تک‌فروشنده برای خرید گلد و اکانت‌های World of Warcraft است. فروشگاه</p>
        {settings["content.intro"] ? <p>{settings["content.intro"]}</p> : null}
        <p>درخواست‌ها، سفارش‌ها و تیکت‌ها در پایگاه داده سایت ثبت می‌شوند و از حساب کاربری قابل پیگیری هستند. پرداخت آنلاین در این نسخه فعال نیست؛ هماهنگی پرداخت با پشتیبانی انجام می‌شود.</p>
        <p>Titan Shop به‌صورت مستقل فعالیت می‌کند و هیچ وابستگی رسمی به Blizzard Entertainment ندارد.</p>
      </div>
    </article>
  );
}
