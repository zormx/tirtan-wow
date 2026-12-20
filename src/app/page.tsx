import type { Metadata } from "next";
import Link from "next/link";
import { AccountCard } from "@/components/catalog/account-card";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonClasses } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { listActiveGoldOffers, listPublishedAccounts } from "@/features/catalog/service";
import { getPublicSiteSettings } from "@/features/settings/service";
import { DEFAULT_FAQ } from "@/features/settings/faq";
import { formatNumber, formatToman } from "@/lib/format";

export const metadata: Metadata = {
  title: "گلد و اکانت World of Warcraft",
  description: "موجودی فروشگاه را ببین، درخواستت را ثبت کن و وضعیت آن را از حساب کاربری پیگیری کن.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [offers, accounts, settings] = await Promise.all([
    listActiveGoldOffers(),
    listPublishedAccounts({ status: "available", sort: "newest", page: 1 }),
    getPublicSiteSettings(),
  ]);
  const faq = (settings["content.faq"]?.length ? settings["content.faq"] : DEFAULT_FAQ).slice(0, 3);
  const editions = [...new Map(offers.map((o) => [o.editionSlug, o.editionName] as const)).entries()];
  const regions = [...new Map(offers.map((o) => [o.regionCode, o.regionName] as const)).entries()];

  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid w-full max-w-[1240px] gap-10 px-4 py-14 md:grid-cols-[1.25fr_1fr] md:py-20">
          <div className="flex flex-col gap-6">
            <p className="text-sm font-semibold text-brand-text">Titan Shop</p>
            <h1 className="text-balance">گلد و اکانت World of Warcraft</h1>
            <p className="max-w-prose text-lg leading-9 text-muted">
              موجودی فروشگاه را ببین، درخواستت را ثبت کن و وضعیت آن را از حساب کاربری پیگیری کن.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/gold" className={buttonClasses("primary", "lg")}>خرید گلد</Link>
              <Link href="/accounts" className={buttonClasses("secondary", "lg")}>مشاهده اکانت‌ها</Link>
            </div>
          </div>

          <Card as="section" className="flex flex-col gap-5 self-start">
            <div className="flex flex-col gap-1">
              <h2 className="text-lg">انتخاب سریع گلد</h2>
              <p className="text-sm text-muted">نسخه و ریجن را انتخاب کنید تا به صفحه خرید منتقل شوید.</p>
            </div>
            {offers.length === 0 ? (
              <p className="text-sm text-muted">هنوز گزینه فعالی برای فروش گلد ثبت نشده است. <Link href="/support">از پشتیبانی بپرسید</Link>.</p>
            ) : (
              <form action="/gold" method="get" className="flex flex-col gap-4">
                <Field label="نسخه" htmlFor="quick-edition">
                  <Select id="quick-edition" name="edition" defaultValue={editions[0]?.[0]}>
                    {editions.map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
                  </Select>
                </Field>
                <Field label="ریجن" htmlFor="quick-region">
                  <Select id="quick-region" name="region" defaultValue={regions[0]?.[0]}>
                    {regions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}
                  </Select>
                </Field>
                <Field label="مقدار گلد (اختیاری)" htmlFor="quick-amount" hint="در صفحه خرید دوباره بررسی و قیمت نهایی محاسبه می‌شود.">
                  <Input id="quick-amount" name="amount" inputMode="numeric" dir="ltr" placeholder="مثلاً 1000" />
                </Field>
                <button type="submit" className={buttonClasses("primary", "lg")}>ادامه به خرید گلد</button>
                {offers[0] ? (
                  <p className="text-xs text-muted">
                    قیمت هر {formatNumber(offers[0].unitAmount)} G در {offers[0].editionName}:{" "}
                    {offers[0].requiresInquiry || offers[0].unitPriceToman === null ? "نیازمند استعلام" : formatToman(offers[0].unitPriceToman)}
                  </p>
                ) : null}
              </form>
            )}
          </Card>
        </div>
      </section>

      <section aria-labelledby="accounts-title" className="mx-auto w-full max-w-[1240px] px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 id="accounts-title" className="text-2xl md:text-[28px]">اکانت‌های موجود</h2>
            <p className="text-muted">فقط اکانت‌های منتشرشده توسط فروشگاه نمایش داده می‌شوند.</p>
          </div>
          <Link href="/accounts" className="text-sm font-semibold">همه اکانت‌ها</Link>
        </div>
        <div className="mt-8">
          {accounts.items.length === 0 ? (
            <EmptyState title="در حال حاضر اکانت منتشرشده‌ای نداریم" description="اکانت‌ها پس از بررسی و آماده‌شدن منتشر می‌شوند. برای اطلاع از موجودی، از پشتیبانی بپرسید." actionHref="/support/new" actionLabel="پرسش از پشتیبانی" />
          ) : (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {accounts.items.slice(0, 6).map((item) => (
                <li key={item.id}><AccountCard item={item} /></li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="steps-title" className="border-y border-line bg-surface">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-14">
          <h2 id="steps-title" className="text-2xl md:text-[28px]">روند خرید</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {[
              ["۱", "انتخاب محصول", "گلد را با نسخه و ریجن مشخص کنید یا اکانت موردنظر را انتخاب کنید."],
              ["۲", "ثبت درخواست و هماهنگی", "با ورود به حساب، درخواست را ثبت کنید. کد پیگیری و وضعیت «در انتظار هماهنگی» نمایش داده می‌شود."],
              ["۳", "پیگیری سفارش و تحویل", "وضعیت پرداخت و تحویل را در حساب کاربری ببینید. پرداخت پس از تأیید مدیر مجاز ثبت می‌شود."],
            ].map(([num, title, text]) => (
              <li key={num} className="flex flex-col gap-3 rounded-card border border-line bg-bg p-5">
                <span className="text-sm font-bold text-brand-text">مرحله {num}</span>
                <h3 className="text-lg">{title}</h3>
                <p className="text-sm leading-7 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="sell-title" className="mx-auto w-full max-w-[1240px] px-4 py-14">
        <div className="flex flex-col gap-5 rounded-card border border-line bg-surface p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex max-w-prose flex-col gap-2">
            <h2 id="sell-title" className="text-2xl">قصد فروش اکانتت را داری؟</h2>
            <p className="text-muted">درخواست خصوصی ثبت کن. بررسی انجام می‌شود و هیچ آگهی عمومی بدون تأیید و بازبینی منتشر نمی‌شود.</p>
          </div>
          <Link href="/support/sell-account" className={buttonClasses("primary", "lg")}>ثبت درخواست از پشتیبانی</Link>
        </div>
      </section>

      <section aria-labelledby="support-title" className="mx-auto w-full max-w-[1240px] px-4 pb-14">
        <h2 id="support-title" className="text-2xl md:text-[28px]">پشتیبانی</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <Card className="flex flex-col gap-2"><h3 className="text-lg">تلگرام</h3><p className="text-sm text-muted">{settings["contact.telegramUrl"] ? "پشتیبانی تلگرام از صفحه ارتباط در دسترس است." : "لینک تلگرام هنوز تنظیم نشده است."}</p></Card>
          <Card className="flex flex-col gap-2"><h3 className="text-lg">دیسکورد</h3><p className="text-sm text-muted">{settings["contact.discordUrl"] ? "گفتگو با تیم و کاربران در دیسکورد." : "لینک دیسکورد هنوز تنظیم نشده است."}</p></Card>
          <Card className="flex flex-col gap-2"><h3 className="text-lg">تیکت</h3><p className="text-sm text-muted">پیام داخل سایت با کد پیگیری و تاریخچه گفتگو.</p></Card>
        </div>
      </section>

      <section aria-labelledby="faq-title" className="mx-auto w-full max-w-[1240px] px-4 pb-16">
        <div className="flex items-end justify-between gap-4">
          <h2 id="faq-title" className="text-2xl md:text-[28px]">سؤالات متداول</h2>
          <Link href="/faq" className="text-sm font-semibold">همه سؤالات</Link>
        </div>
        <ul className="mt-6 flex flex-col gap-3">
          {faq.map((item) => (
            <li key={item.question}>
              <details className="rounded-card border border-line bg-surface p-4 open:bg-elevated">
                <summary className="cursor-pointer font-semibold">{item.question}</summary>
                <p className="mt-3 leading-8 text-muted">{item.answer}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
