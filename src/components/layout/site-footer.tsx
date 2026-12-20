import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export function SiteFooter({ telegramUrl, discordUrl }: { telegramUrl?: string; discordUrl?: string }) {
  return (
    <footer className="mt-16 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 md:grid-cols-4">
        <div className="flex flex-col gap-4 md:col-span-1">
          <Logo />
          <p className="text-sm text-muted">
            خرید گلد و اکانت‌های World of Warcraft با ثبت درخواست، هماهنگی با پشتیبانی و پیگیری در حساب کاربری.
          </p>
        </div>
        <nav aria-label="لینک‌های فوتر" className="grid grid-cols-2 gap-8 md:col-span-2 md:grid-cols-3">
          <FooterColumn title="محصولات" links={[
            { href: "/gold", label: "خرید گلد" },
            { href: "/accounts", label: "فهرست اکانت‌ها" },
          ]} />
          <FooterColumn title="پشتیبانی" links={[
            { href: "/support", label: "مرکز پشتیبانی" },
            { href: "/support/sell-account", label: "فروش اکانت به Titan Shop" },
            { href: "/faq", label: "سؤالات متداول" },
          ]} />
          <FooterColumn title="سایت" links={[
            { href: "/about", label: "درباره فروشگاه" },
            { href: "/contact", label: "راه‌های ارتباطی" },
            { href: "/terms", label: "شرایط استفاده و خرید" },
            { href: "/privacy", label: "حریم خصوصی" },
          ]} />
        </nav>
        <div className="flex flex-col gap-3 text-sm md:col-span-1">
          <p className="font-semibold">ارتباط</p>
          {telegramUrl ? <a href={telegramUrl} rel="noopener noreferrer" target="_blank">تلگرام</a> : null}
          {discordUrl ? <a href={discordUrl} rel="noopener noreferrer" target="_blank">دیسکورد</a> : null}
          {!telegramUrl && !discordUrl ? <p className="text-muted">لینک‌های ارتباطی هنوز تنظیم نشده‌اند. از تیکت داخل سایت استفاده کنید.</p> : null}
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-6 text-xs text-muted">
          <p>© Titan Shop. تمامی حقوق محفوظ است.</p>
          <p>
            Titan Shop به‌صورت مستقل فعالیت می‌کند و هیچ وابستگی رسمی به Blizzard Entertainment یا ناشر World of Warcraft ندارد. نام‌ها و علامت‌های تجاری متعلق به صاحبان آن‌هاست.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold">{title}</p>
      <ul className="flex flex-col gap-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-muted no-underline hover:text-fg">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
