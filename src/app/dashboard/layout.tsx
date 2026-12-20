import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";

const NAV = [
  { href: "/dashboard", label: "خلاصه" },
  { href: "/dashboard/orders", label: "سفارش‌ها" },
  { href: "/dashboard/tickets", label: "تیکت‌ها" },
  { href: "/dashboard/sell-requests", label: "درخواست‌های فروش" },
  { href: "/dashboard/profile", label: "پروفایل" },
];

/** Private areas are never indexed by search engines. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireUser("/dashboard");
  return (
    <div className="mx-auto grid w-full max-w-[1240px] gap-8 px-4 py-8 md:grid-cols-[220px_1fr] md:py-12">
      <nav aria-label="منوی حساب کاربری" className="md:sticky md:top-24 md:self-start">
        <ul className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
          {NAV.map((item) => (
            <li key={item.href} className="shrink-0">
              <Link href={item.href} className="block rounded-control px-3 py-2 text-[15px] font-semibold no-underline text-fg hover:bg-elevated whitespace-nowrap">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
