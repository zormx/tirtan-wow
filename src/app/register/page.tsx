import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/features/auth/forms";
import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "ثبت‌نام" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 md:py-20">
      <Card className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl">ساخت حساب کاربری</h1>
          <p className="text-muted">برای ثبت درخواست خرید و پیگیری سفارش، حساب لازم است.</p>
        </div>
        <Alert tone="info" title="تأیید ایمیل و موبایل">
          در این نسخه ارسال کد تأیید فعال نیست؛ بنابراین ایمیل و موبایل شما تأیید نشده ثبت می‌شوند و در پروفایل نمایش داده می‌شود.
        </Alert>
        <RegisterForm />
        <p className="text-sm text-muted">
          قبلاً ثبت‌نام کرده‌اید؟ <Link href="/login">وارد شوید</Link>
        </p>
      </Card>
    </div>
  );
}
