import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "شرایط استفاده و خرید" };

export default function TermsPage() {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <h1>شرایط استفاده و خرید</h1>
      <div className="mt-6">
        <Alert tone="warning" title="پیش‌نویس">این متن پیش از انتشار نهایی باید توسط مالک سایت و مشاور حقوقی بررسی شود.</Alert>
      </div>
      <div className="mt-8 flex flex-col gap-6 leading-9 text-muted">
        <section className="flex flex-col gap-2">
          <h2 className="text-xl text-fg">۱. محدوده خدمات</h2>
          <p>Titan Shop خدمات فروش گلد و اکانت World of Warcraft را ارائه می‌کند. محدوده دقیق سرورها و ریجن‌های پوشش‌داده‌شده در صفحه هر محصول اعلام می‌شود.</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-xl text-fg">۲. ثبت درخواست و پرداخت</h2>
          <p>ثبت درخواست خرید به ورود به حساب نیاز دارد. تا زمانی که پرداخت توسط مدیر مجاز تأیید نشود، سفارش پرداخت‌شده محسوب نمی‌شود. پرداخت آنلاین در این نسخه فعال نیست.</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-xl text-fg">۳. رزرو موجودی</h2>
          <p>پس از ثبت درخواست، موجودی برای مدت زمان اعلام‌شده رزرو می‌شود. پس از پایان این مدت، رزرو آزاد می‌شود مگر آنکه سفارش پرداخت یا تأیید شده باشد.</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-xl text-fg">۴. ریسک‌ها</h2>
          <p>بازی‌ها ممکن است برای فعالیت‌های مرتبط با حساب و اکانت محدودیت یا بررسی اعمال کنند. مالکیت، انتقال و محدودیت‌های هر اکانت در آگهی آن ذکر می‌شود. Titan Shop تضمین نمی‌کند که هیچ محدودیتی رخ ندهد.</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-xl text-fg">۵. فروش اکانت به فروشگاه</h2>
          <p>درخواست فروش اکانت خصوصی است و بدون بررسی و تأیید مدیر منتشر نمی‌شود. کاربر باید مالک اصلی یا دارای مجوز فروش باشد.</p>
        </section>
        <section className="flex flex-col gap-2">
          <h2 className="text-xl text-fg">۶. رمز عبور و اطلاعات محرمانه</h2>
          <p>Titan Shop هرگز رمز Battle.net، کد ورود دومرحله‌ای یا کد بازیابی را درخواست نمی‌کند.</p>
        </section>
      </div>
    </article>
  );
}
