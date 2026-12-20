import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { TicketForm } from "@/features/support/forms";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { TICKET_CATEGORIES } from "@/lib/domain/constants";

export const metadata: Metadata = { title: "تیکت جدید" };

export default async function NewTicketPage({ searchParams }: { searchParams: Promise<{ category?: string; subject?: string }> }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/support/new")}`);
  const orders = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20, select: { id: true, code: true } });
  const category = (TICKET_CATEGORIES as readonly string[]).includes(params.category ?? "") && params.category !== "ACCOUNT_SALE" ? params.category : undefined;
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 md:py-14">
      <nav aria-label="مسیر صفحه" className="mb-6 text-sm text-muted">
        <Link href="/support">پشتیبانی</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">تیکت جدید</span>
      </nav>
      <h1 className="text-2xl md:text-3xl">ثبت تیکت جدید</h1>
      <p className="mt-2 mb-8 text-muted">پیام خود را بنویسید. پاسخ‌ها در بخش تیکت‌های حساب کاربری شما نمایش داده می‌شوند.</p>
      <Card>
        <TicketForm initialCategory={category} initialSubject={params.subject?.slice(0, 120)} orders={orders} />
      </Card>
    </div>
  );
}
