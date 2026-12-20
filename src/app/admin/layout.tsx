import type { Metadata } from "next";
import Link from "next/link";
import { requireAnyStaff, currentStaffPermissions } from "@/lib/auth/guards";
import { ROLE_LABELS } from "@/lib/domain/labels";
import type { Permission } from "@/lib/domain/constants";

export const dynamic = "force-dynamic";

/** Private areas are never indexed by search engines. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAnyStaff("/admin");
  const permissions = await currentStaffPermissions(user);
  const links: { href: string; label: string; permission?: Permission; ownerOnly?: boolean }[] = [
    { href: "/admin", label: "نمای کلی" },
    { href: "/admin/orders", label: "سفارش‌ها", permission: "orders" },
    { href: "/admin/tickets", label: "تیکت‌ها", permission: "tickets" },
    { href: "/admin/sell-requests", label: "درخواست فروش", permission: "sell_requests" },
    { href: "/admin/catalog", label: "کاتالوگ", permission: "catalog" },
    { href: "/admin/settings", label: "تنظیمات", permission: "settings" },
    { href: "/admin/audit", label: "گزارش فعالیت", ownerOnly: true },
  ];
  const visible = links.filter((link) => {
    if (link.ownerOnly) return user.role === "OWNER";
    return !link.permission || permissions.includes(link.permission);
  });

  return (
    <div className="mx-auto grid w-full max-w-[1240px] gap-6 px-4 py-8 md:grid-cols-[200px_1fr]">
      <aside className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          {ROLE_LABELS[user.role] ?? user.role}
        </p>
        <nav aria-label="بخش‌های مدیریت" className="flex flex-col gap-1">
          {visible.map((link) => (
            <Link key={link.href} href={link.href} className="rounded-control px-3 py-2 text-sm font-semibold text-fg hover:bg-elevated">
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
