import { requireStaff } from "@/lib/auth/guards";
import { getSiteSettings } from "@/features/settings/service";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { ActionForm } from "@/components/admin/action-form";
import { adminSaveSettings } from "@/features/admin/actions";
import { Alert } from "@/components/ui/alert";

export const metadata = { title: "تنظیمات" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireStaff("/admin/settings", "settings");
  const settings = await getSiteSettings();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl">تنظیمات سایت</h1>
      <Alert tone="info" title="پرداخت">
        درگاه پرداخت آنلاین در این نسخه فعال نیست و هیچ اطلاعات کارت یا حساب بانکی در سایت ثبت نشده است.
      </Alert>
      <ActionForm action={adminSaveSettings} submitLabel="ذخیره تنظیمات">
        <Field label="لینک تلگرام" htmlFor="telegram" hint="فقط لینک https://t.me/ . خالی بگذارید اگر ندارید.">
          <Input id="telegram" name="contact.telegramUrl" dir="ltr" defaultValue={settings["contact.telegramUrl"]} />
        </Field>
        <Field label="لینک دعوت دیسکورد" htmlFor="discord" hint="فقط لینک دعوت https://discord.gg/ . خالی بگذارید اگر ندارید.">
          <Input id="discord" name="contact.discordUrl" dir="ltr" defaultValue={settings["contact.discordUrl"]} />
        </Field>
        <Field label="ساعات پاسخ‌گویی" htmlFor="hours">
          <Input id="hours" name="contact.supportHours" defaultValue={settings["contact.supportHours"]} maxLength={200} />
        </Field>
        <Field label="معرفی کوتاه در صفحه درباره" htmlFor="intro">
          <Textarea id="intro" name="content.intro" rows={4} maxLength={1000} defaultValue={settings["content.intro"]} />
        </Field>
        <Field label="مدت رزرو موجودی (دقیقه)" htmlFor="reservation" hint="بین ۵ تا ۱۴۴۰ دقیقه. پیش‌فرض ۳۰ دقیقه.">
          <Input id="reservation" name="orders.reservationMinutes" inputMode="numeric" dir="ltr" defaultValue={String(settings["orders.reservationMinutes"])} />
        </Field>
      </ActionForm>
    </div>
  );
}
