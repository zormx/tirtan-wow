import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getPublicSiteSettings } from "@/features/settings/service";

export const metadata: Metadata = { title: "پشتیبانی", description: "پشتیبانی Titan Shop از طریق تیکت داخل سایت، تلگرام و دیسکورد." };

export default async function SupportPage() {
  const [user, settings] = await Promise.all([getCurrentUser(), getPublicSiteSettings()]);
  const telegram = settings["contact.telegramUrl"];
  const discord = settings["contact.discordUrl"];
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-10 md:py-14">
      <header className="flex max-w-prose flex-col gap-3">
        <p className="text-sm font-semibold text-brand-text">مرکز پشتیبانی</p>
        <h1>کمک برای خرید، سفارش یا فروش اکانت</h1>
        <p className="text-muted">{settings["contact.supportHours"] ? `ساعات پاسخ‌گویی: ${settings["contact.supportHours"]}` : "ساعات پاسخ‌گویی هنوز اعلام نشده است."}</p>
      </header>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg">تلگرام</h2>
          <p className="text-sm text-muted">پیگیری سریع‌تر و اطلاعیه‌ها.</p>
          {telegram ? (
            <a href={telegram} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md", "mt-auto")}>ورود به تلگرام</a>
          ) : (
            <p className="mt-auto text-sm text-muted">لینک تلگرام هنوز تنظیم نشده است.</p>
          )}
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg">دیسکورد</h2>
          <p className="text-sm text-muted">گفتگو با تیم و جامعه کاربران.</p>
          {discord ? (
            <a href={discord} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "md", "mt-auto")}>ورود به دیسکورد</a>
          ) : (
            <p className="mt-auto text-sm text-muted">لینک دیسکورد هنوز تنظیم نشده است.</p>
          )}
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="text-lg">تیکت داخل سایت</h2>
          <p className="text-sm text-muted">ثبت پیام با کد پیگیری و دیدن تاریخچه گفتگو در حساب کاربری.</p>
          <Link href="/support/new" className={buttonClasses("primary", "md", "mt-auto")}>ثبت تیکت جدید</Link>
        </Card>
      </div>

      <section aria-labelledby="topics" className="mt-12 flex flex-col gap-5">
        <h2 id="topics" className="text-xl">موضوع خود را انتخاب کنید</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          <li>
            <Link href="/support/sell-account" className="flex flex-col gap-1 rounded-card border border-line bg-surface p-5 no-underline text-fg hover:bg-elevated">
              <span className="font-bold">فروش اکانت به Titan Shop</span>
              <span className="text-sm text-muted">فرم خصوصی درخواست فروش؛ آگهی عمومی ساخته نمی‌شود.</span>
            </Link>
          </li>
          <li>
            <Link href={user ? "/support/new?category=GOLD_PURCHASE" : "/login?next=/support/new"} className="flex flex-col gap-1 rounded-card border border-line bg-surface p-5 no-underline text-fg hover:bg-elevated">
              <span className="font-bold">خرید گلد</span>
              <span className="text-sm text-muted">سؤال درباره نسخه، ریجن یا قیمت گلد.</span>
            </Link>
          </li>
          <li>
            <Link href={user ? "/support/new?category=ORDER_FOLLOWUP" : "/login?next=/support/new"} className="flex flex-col gap-1 rounded-card border border-line bg-surface p-5 no-underline text-fg hover:bg-elevated">
              <span className="font-bold">پیگیری سفارش</span>
              <span className="text-sm text-muted">وضعیت سفارش و هماهنگی پرداخت یا تحویل.</span>
            </Link>
          </li>
          <li>
            <Link href={user ? "/support/new?category=ACCOUNT_ISSUE" : "/login?next=/support/new"} className="flex flex-col gap-1 rounded-card border border-line bg-surface p-5 no-underline text-fg hover:bg-elevated">
              <span className="font-bold">مشکل حساب کاربری</span>
              <span className="text-sm text-muted">ورود، ثبت‌نام یا اطلاعات حساب.</span>
            </Link>
          </li>
        </ul>
      </section>

      <div className="mt-12">
        <Alert tone="warning" title="به هیچ کس رمز بازی یا کد ورود ندهید">
          پشتیبانی Titan Shop هرگز رمز Battle.net، کد ورود دومرحله‌ای یا کد بازیابی را درخواست نمی‌کند. اگر کسی با این درخواست تماس گرفت، آن را گزارش کنید.
        </Alert>
      </div>
    </div>
  );
}
