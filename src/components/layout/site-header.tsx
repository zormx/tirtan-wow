import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { MobileNav, type NavLink } from "@/components/layout/mobile-nav";
import { getCurrentUser } from "@/lib/auth/session";
import { isStaffRole } from "@/lib/auth/permissions";
import { logoutAction } from "@/features/auth/actions";
import type { ThemeChoice } from "@/components/layout/theme";

const PUBLIC_LINKS: NavLink[] = [
  { href: "/gold", label: "گلد" },
  { href: "/accounts", label: "اکانت‌ها" },
  { href: "/support", label: "پشتیبانی" },
];

export async function SiteHeader({ theme }: { theme: ThemeChoice }) {
  const user = await getCurrentUser();
  const accountLinks: NavLink[] = user
    ? [
        { href: "/dashboard", label: "حساب کاربری" },
        ...(user && isStaffRole(user.role) ? [{ href: "/admin", label: "پنل مدیریت" }] : []),
      ]
    : [
        { href: "/login", label: "ورود" },
        { href: "/register", label: "ثبت‌نام" },
      ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[60px] max-w-[1240px] items-center justify-between gap-4 px-4">
        <div className="flex items-center gap-6">
          <Logo />
          <nav aria-label="منوی اصلی" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {PUBLIC_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="rounded-control px-3 py-2 text-[15px] font-semibold no-underline text-fg hover:bg-elevated">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle initial={theme} />
            {user ? (
              <>
                {isStaffRole(user.role) ? (
                  <Link href="/admin" className={buttonClasses("ghost", "md")}>
                    پنل مدیریت
                  </Link>
                ) : null}
                <Link href="/dashboard" className={buttonClasses("secondary", "md")}>
                  حساب کاربری
                </Link>
                <form action={logoutAction}>
                  <button type="submit" className={buttonClasses("ghost", "md")}>
                    خروج
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" className={buttonClasses("ghost", "md")}>
                  ورود
                </Link>
                <Link href="/register" className={buttonClasses("secondary", "md")}>
                  ثبت‌نام
                </Link>
              </>
            )}
          </div>
          <MobileNav
            links={PUBLIC_LINKS}
            accountLinks={accountLinks}
            theme={theme}
            logoutSlot={
              user ? (
                <form action={logoutAction}>
                  <button type="submit" className={buttonClasses("danger", "md", "w-full")}>
                    خروج از حساب
                  </button>
                </form>
              ) : null
            }
          />
        </div>
      </div>
    </header>
  );
}
