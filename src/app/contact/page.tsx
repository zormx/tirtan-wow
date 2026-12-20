import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { buttonClasses } from "@/components/ui/button";
import { getPublicSiteSettings } from "@/features/settings/service";

export const metadata: Metadata = { title: "راه‌های ارتباطی" };

export default async function ContactPage() {
  const settings = await getPublicSiteSettings();
  const telegram = settings["contact.telegramUrl"];
  const discord = settings["contact.discordUrl"];
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <h1>راه‌های ارتباطی</h1>
      <p className="mt-3 text-muted">{settings["contact.supportHours"] ? `ساعات پاسخ‌گویی: ${settings["contact.supportHours"]}` : "ساعات پاسخ‌گویی هنوز اعلام نشده است."}</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg">تلگرام</h2>
          {telegram ? <a href={telegram} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md")}>ورود به تلگرام</a> : <p className="text-sm text-muted">لینک تلگرام هنوز تنظیم نشده است.</p>}
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg">دیسکورد</h2>
          {discord ? <a href={discord} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md")}>ورود به دیسکورد</a> : <p className="text-sm text-muted">لینک دیسکورد هنوز تنظیم نشده است.</p>}
        </Card>
        <Card className="flex flex-col gap-3 md:col-span-2">
          <h2 className="text-lg">تیکت داخل سایت</h2>
          <p className="text-sm text-muted">برای پیگیری سفارش یا درخواست فروش، تیکت ثبت کنید تا در حساب کاربری پیگیری شود.</p>
          <Link href="/support/new" className={buttonClasses("primary", "md", "w-fit")}>ثبت تیکت</Link>
        </Card>
      </div>
    </div>
  );
}
