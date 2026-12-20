import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AccountOrderForm } from "@/features/catalog/account-order-form";
import { getPublishedAccountBySlug } from "@/features/catalog/service";
import { getCurrentUser } from "@/lib/auth/session";
import { formatNumber, formatToman } from "@/lib/format";
import { SALE_STATUS_LABELS } from "@/lib/domain/labels";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const found = await getPublishedAccountBySlug(slug);
  if (!found) return { title: "اکانت پیدا نشد" };
  return {
    title: found.product.title,
    description: `اکانت ${found.product.title} در ${found.product.edition.name} ${found.product.region.name}.`,
    alternates: { canonical: `/accounts/${found.product.slug}` },
  };
}

export default async function AccountDetailPage({ params }: Props) {
  const { slug } = await params;
  const found = await getPublishedAccountBySlug(slug);
  if (!found) notFound();
  const { product } = found;
  const user = await getCurrentUser();
  const isInquiry = product.requiresInquiry || product.priceToman === null;
  const disabledReason =
    product.saleStatus === "SOLD"
      ? "این اکانت فروخته شده است و دیگر قابل خرید نیست."
      : product.saleStatus === "RESERVED"
        ? "این اکانت در حال رزرو است. در صورت آزاد شدن رزرو، دوباره قابل خرید می‌شود."
        : null;

  const specs: [string, string | null][] = [
    ["نسخه", product.edition.name],
    ["ریجن", product.region.name],
    ["ریلم", product.realm?.name ?? null],
    ["کلاس", product.characterClass],
    ["لول", product.level !== null ? formatNumber(product.level) : null],
    ["آیتم‌لول", product.itemLevel !== null ? formatNumber(product.itemLevel) : null],
    ["تعداد کاراکترها", product.charactersCount !== null ? formatNumber(product.charactersCount) : null],
    ["ماونت‌های مهم", product.mountsNote],
    ["اچیومنت‌های مهم", product.achievementsNote],
    ["ترنسماگ‌ها", product.transmogNote],
    ["گلد موجود (اعلام‌شده)", product.goldNote],
    ["سال ساخت (اعلام‌شده)", product.createdYear !== null ? formatNumber(product.createdYear) : null],
  ];
  const visibleSpecs = specs.filter((row): row is [string, string] => !!row[1]);
  const nextPath = `/accounts/${product.slug}`;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-10 md:py-14">
      <nav aria-label="مسیر صفحه" className="mb-6 text-sm text-muted">
        <Link href="/accounts">فهرست اکانت‌ها</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{product.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-6">
          <div className="grid gap-3">
            {product.images.length > 0 ? (
              product.images.map((image, index) => (
                <div key={image.id} className="relative aspect-[16/10] overflow-hidden rounded-card border border-line bg-elevated">
                  <Image src={`/files/${image.uploadId}`} alt={image.altText} fill sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" loading={index === 0 ? "eager" : "lazy"} />
                </div>
              ))
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center rounded-card border border-dashed border-line bg-surface text-sm text-muted">
                تصویری برای این اکانت ثبت نشده است.
              </div>
            )}
          </div>
          <Card className="flex flex-col gap-4">
            <h2 className="text-xl">مشخصات</h2>
            {visibleSpecs.length > 0 ? (
              <dl className="grid gap-3 sm:grid-cols-2">
                {visibleSpecs.map(([label, value]) => (
                  <div key={label} className="flex flex-col gap-1 border-b border-line/60 pb-3">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <p className="text-sm text-muted">این مشخصات بر اساس اطلاعات ثبت‌شده توسط فروشگاه است و به‌صورت خودکار از بازی استعلام نشده است.</p>
          </Card>
          {product.description ? (
            <Card className="flex flex-col gap-3">
              <h2 className="text-xl">توضیحات</h2>
              <p className="whitespace-pre-line leading-8">{product.description}</p>
            </Card>
          ) : null}
          <Card className="flex flex-col gap-3">
            <h2 className="text-xl">شرایط و هشدارها</h2>
            <ul className="list-disc ps-5 leading-8 text-sm">
              <li>مالکیت و انتقال اکانت طبق شرایط ثبت‌شده برای این آگهی بررسی می‌شود؛ هر محدودیتی در توضیحات زیر ذکر شده است.</li>
              <li>بازی‌ها ممکن است برای اکانت‌های معامله‌شده محدودیت یا بررسی اعمال کنند. این ریسک را پیش از خرید در نظر بگیرید.</li>
              <li>ادعای فروشنده پیش از بررسی به‌عنوان «تأییدشده» نمایش داده نمی‌شود.</li>
            </ul>
            {product.ownershipNote ? <p className="text-sm"><span className="font-semibold">توضیح مالکیت:</span> {product.ownershipNote}</p> : null}
            {product.limitationsNote ? <p className="text-sm"><span className="font-semibold">محدودیت‌ها:</span> {product.limitationsNote}</p> : null}
          </Card>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
          <Card className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <p className="text-sm text-muted">{product.edition.name} · {product.region.name}</p>
                <h1 className="text-2xl md:text-3xl">{product.title}</h1>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Badge tone={product.saleStatus === "AVAILABLE" ? "success" : product.saleStatus === "RESERVED" ? "brand" : "danger"}>
                {SALE_STATUS_LABELS[product.saleStatus]}
              </Badge>
            </div>
            <p className="text-2xl font-extrabold">
              {isInquiry ? "استعلام قیمت" : formatToman(product.priceToman ?? 0)}
            </p>
            {product.saleStatus === "SOLD" ? <Alert tone="error" title="فروخته شده" /> : null}
            <AccountOrderForm
              productId={product.id}
              requiresInquiry={isInquiry}
              isLoggedIn={!!user}
              nextPath={nextPath}
              disabledReason={disabledReason}
            />
            <p className="text-sm text-muted">
              مشکل یا پرسش درباره این اکانت دارید؟ <Link href={`/support/new?category=ACCOUNT_PURCHASE&subject=${encodeURIComponent(product.title)}`}>از پشتیبانی بپرسید</Link>.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
