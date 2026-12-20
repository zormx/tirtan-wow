import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit-button";
import { PasswordForm, ProfileForm } from "@/features/auth/profile-forms";
import { logoutAllAction } from "@/features/auth/actions";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "پروفایل" };

export default async function ProfilePage() {
  const current = await requireUser("/dashboard/profile");
  const user = await db.user.findUniqueOrThrow({ where: { id: current.id } });
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl md:text-3xl">پروفایل</h1>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">وضعیت تأیید کانال‌ها</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          <li>ایمیل: {user.email ? (user.emailVerified ? "تأییدشده" : "تأیید نشده") : "ثبت نشده"}</li>
          <li>موبایل: {user.phone ? (user.phoneVerified ? "تأییدشده" : "تأیید نشده") : "ثبت نشده"}</li>
        </ul>
        <Alert tone="info" title="تأیید کد در این نسخه فعال نیست.">
          ارسال کد تأیید ایمیل یا پیامک هنوز پیکربندی نشده است؛ بنابراین این کانال‌ها تأیید نمی‌شوند. شماره یا ایمیل ثبت‌شده برای ورود و ارتباط استفاده می‌شود.
        </Alert>
      </Card>

      <Card className="flex flex-col gap-6">
        <h2 className="text-lg">اطلاعات حساب</h2>
        <ProfileForm
          defaults={{
            displayName: user.displayName ?? "",
            email: user.email ?? "",
            phone: user.phone ?? "",
            telegramId: user.telegramId ?? "",
            discordId: user.discordId ?? "",
            preferredContact: user.preferredContact,
          }}
        />
      </Card>

      <Card className="flex flex-col gap-6">
        <h2 className="text-lg">تغییر رمز عبور</h2>
        <PasswordForm />
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg">خروج از حساب</h2>
        <p className="text-sm text-muted">با خروج از همه دستگاه‌ها، نشست‌های فعال در دستگاه‌های دیگر هم بسته می‌شوند.</p>
        <form action={logoutAllAction}>
          <SubmitButton variant="danger">خروج از همه دستگاه‌ها</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
