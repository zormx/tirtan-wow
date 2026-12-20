import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { SellRequestForm } from "@/features/support/forms";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "فروش اکانت به Titan Shop", description: "ثبت درخواست خصوصی برای فروش اکانت به فروشگاه." };

export default async function SellAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/support/sell-account")}`);
  const [editions, regions, profile] = await Promise.all([
    db.gameEdition.findMany({ where: { isActive: true, game: { isActive: true } }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.region.findMany({ where: { isActive: true, game: { isActive: true } }, orderBy: { sortOrder: "asc" }, select: { code: true, name: true } }),
    db.user.findUnique({ where: { id: user.id }, select: { displayName: true, email: true, phone: true, telegramId: true, discordId: true, preferredContact: true } }),
  ]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 md:py-14">
      <nav aria-label="مسیر صفحه" className="mb-6 text-sm text-muted">
        <Link href="/support">پشتیبانی</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">فروش اکانت</span>
      </nav>
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl md:text-3xl">قصد فروش اکانتت را داری؟</h1>
        <p className="text-muted">
          اطلاعات اکانت را برای ما بفرست تا بررسی کنیم. این درخواست خصوصی است؛ هیچ آگهی عمومی به‌صورت خودکار منتشر نمی‌شود و
          پشتیبانی پس از بررسی با شما تماس می‌گیرد.
        </p>
      </header>
      <div className="mt-8 flex flex-col gap-6">
        <Alert tone="info" title="پیش از ارسال">
          <ul className="list-disc ps-5 leading-7">
            <li>فقط اکانتی را ثبت کنید که مالک اصلی یا دارای مجوز فروش آن هستید.</li>
            <li>رمز بازی، کد ورود دومرحله‌ای یا کد بازیابی را هیچ‌جا ارسال نکنید.</li>
            <li>از تصاویر، اطلاعات شخصی مانند ایمیل و شماره را پاک کنید.</li>
          </ul>
        </Alert>
        <Card>
          <SellRequestForm
            editions={editions}
            regions={regions}
            defaults={{
              displayName: profile?.displayName ?? "",
              email: profile?.email ?? "",
              phone: profile?.phone ?? "",
              telegramId: profile?.telegramId ?? "",
              discordId: profile?.discordId ?? "",
              preferredContact: profile?.preferredContact ?? "TICKET",
            }}
          />
        </Card>
      </div>
    </div>
  );
}
