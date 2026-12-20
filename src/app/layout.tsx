import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { vazir } from "@/app/fonts";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { THEME_COOKIE, normalizeTheme } from "@/components/layout/theme";
import { getPublicSiteSettings } from "@/features/settings/service";
import { getSiteUrl } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: { default: "Titan Shop | گلد و اکانت World of Warcraft", template: "%s | Titan Shop" },
  description: "خرید گلد و اکانت World of Warcraft با ثبت درخواست، هماهنگی پشتیبانی و پیگیری سفارش در حساب کاربری.",
  openGraph: { siteName: "Titan Shop", locale: "fa_IR", type: "website" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value);
  const settings = await getPublicSiteSettings();

  return (
    <html lang="fa" dir="rtl" data-theme={theme} className={vazir.variable}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-brand focus:px-4 focus:py-2 focus:text-on-brand"
        >
          پرش به محتوای اصلی
        </a>
        <SiteHeader theme={theme} />
        <main id="main" className="flex flex-1 flex-col">
          {children}
        </main>
        <SiteFooter telegramUrl={settings["contact.telegramUrl"] || undefined} discordUrl={settings["contact.discordUrl"] || undefined} />
      </body>
    </html>
  );
}
