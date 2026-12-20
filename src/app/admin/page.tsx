import Link from "next/link";
import { requireAnyStaff, currentStaffPermissions } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { Card } from "@/components/ui/card";

export const metadata = { title: "پنل مدیریت" };

export default async function AdminHomePage() {
  const user = await requireAnyStaff("/admin");
  const permissions = await currentStaffPermissions(user);
  const can = (p: (typeof permissions)[number]) => permissions.includes(p);

  const [openOrders, openTickets, newSellRequests, activeReservations] = await Promise.all([
    can("orders") ? db.order.count({ where: { status: { in: ["PLACED", "IN_REVIEW", "CONFIRMED"] } } }) : Promise.resolve(null),
    can("tickets") ? db.ticket.count({ where: { status: { in: ["OPEN", "ANSWERED", "WAITING_USER"] } } }) : Promise.resolve(null),
    can("sell_requests") ? db.accountSaleRequest.count({ where: { status: { in: ["SUBMITTED", "IN_REVIEW", "NEEDS_INFO"] } } }) : Promise.resolve(null),
    can("orders") ? db.stockReservation.count({ where: { status: "ACTIVE" } }) : Promise.resolve(null),
  ]);

  const tiles = [
    { label: "سفارش‌های باز", value: openOrders, href: "/admin/orders" },
    { label: "رزرو فعال", value: activeReservations, href: "/admin/orders" },
    { label: "تیکت‌های باز", value: openTickets, href: "/admin/tickets" },
    { label: "درخواست فروش در انتظار", value: newSellRequests, href: "/admin/sell-requests" },
  ].filter((tile) => tile.value !== null);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl">نمای کلی</h1>
      {tiles.length === 0 ? (
        <p className="text-muted">دسترسی شما به بخش‌های مدیریت هنوز تنظیم نشده است. با مالک سایت هماهنگ کنید.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {tiles.map((tile) => (
            <li key={tile.label}>
              <Link href={tile.href} className="block no-underline">
                <Card className="flex flex-col gap-2 hover:bg-elevated">
                  <span className="text-sm text-muted">{tile.label}</span>
                  <span className="text-3xl font-bold">{(tile.value ?? 0).toLocaleString("fa-IR")}</span>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted">این اعداد مستقیم از پایگاه داده خوانده می‌شوند و فقط شامل داده‌های واقعی سایت هستند.</p>
    </div>
  );
}
