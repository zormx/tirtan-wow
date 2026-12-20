import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/forms";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { getCurrentUser } from "@/lib/auth/session";
import { safeInternalPath } from "@/lib/server/request";

export const metadata: Metadata = { title: "ورود" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  const { next } = await searchParams;
  if (user) redirect(safeInternalPath(next));
  const safeNext = safeInternalPath(next);
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 md:py-20">
      <Card className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl">ورود به حساب</h1>
          <p className="text-muted">با ایمیل یا شماره موبایل و رمز عبور وارد شوید.</p>
        </div>
        <LoginForm next={safeNext} />
        <Alert tone="info" title="فراموشی رمز عبور">
          بازیابی خودکار رمز عبور در این نسخه فعال نیست. برای بازیابی حساب، از <Link href="/support">پشتیبانی</Link> کمک بگیرید.
        </Alert>
        <p className="text-sm text-muted">
          حساب ندارید؟ <Link href="/register">ثبت‌نام کنید</Link>
        </p>
      </Card>
    </div>
  );
}
