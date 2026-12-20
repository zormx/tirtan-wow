import { redirect } from "next/navigation";
import { requireAnyStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "گزارش فعالیت" };
export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const user = await requireAnyStaff("/admin/audit");
  if (user.role !== "OWNER") redirect("/forbidden");

  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: { select: { displayName: true, email: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl">گزارش فعالیت</h1>
      <p className="text-sm text-muted">آخرین ۲۰۰ رویداد. متن یادداشت‌ها و اطلاعات محرمانه در این گزارش ثبت نمی‌شود.</p>
      {logs.length === 0 ? (
        <EmptyState title="رویدادی ثبت نشده است" description="کارهای مهم مثل ثبت سفارش، تغییر وضعیت و تنظیمات اینجا ثبت می‌شوند." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-line">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-surface text-muted">
              <tr>
                <th className="p-3 text-start font-semibold">زمان</th>
                <th className="p-3 text-start font-semibold">کاربر</th>
                <th className="p-3 text-start font-semibold">عملیات</th>
                <th className="p-3 text-start font-semibold">موجودیت</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-t border-line">
                  <td className="p-3 whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                  <td className="p-3">{log.actor ? (log.actor.displayName ?? log.actor.email ?? "کاربر") : "سیستم"}</td>
                  <td className="p-3" dir="ltr">{log.action}</td>
                  <td className="p-3" dir="ltr">{log.entityType}:{log.entityId.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
