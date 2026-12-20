import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { GoldOrderForm } from "@/features/catalog/gold-order-form";
import { getGoldOfferBySelection, listActiveGoldOffers } from "@/features/catalog/service";
import { getCurrentUser } from "@/lib/auth/session";
import { formatNumber, formatToman } from "@/lib/format";
import { parseWholeNumber } from "@/features/catalog/gold-rules";

export const metadata: Metadata = { title: "خرید گلد WoW", description: "ثبت درخواست خرید گلد World of Warcraft با قیمت محاسبه‌شده بر اساس نرخ ثبت‌شده." };

const STATUS_TEXT: Record<string, string> = { AVAILABLE: "موجود و دارای قیمت", OUT_OF_STOCK: "ناموجود", INQUIRY: "نیازمند استعلام", INACTIVE: "غیرفعال" };

export default async function GoldPage({ searchParams }: { searchParams: Promise<{ edition?: string; region?: string; amount?: string }> }) {
  const params = await searchParams;
  const offers = await listActiveGoldOffers();
  const user = await getCurrentUser();

  const selected = params.edition && params.region ? await getGoldOfferBySelection(params.edition, params.region) : null;
  const nextPath = `/gold?edition=${encodeURIComponent(params.edition ?? "")}&region=${encodeURIComponent(params.region ?? "")}${params.amount ? `&amount=${encodeURIComponent(params.amount)}` : ""}`;
  const initialAmount = params.amount && parseWholeNumber(params.amount) !== null ? String(parseWholeNumber(params.amount)) : "";

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-10 md:py-14">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-brand-text">خرید گلد</p>
        <h1>گلد World of Warcraft</h1>
        <p className="max-w-prose text-muted">نسخه و ریجن را انتخاب کنید، مقدار را وارد کنید و درخواست خود را ثبت کنید. قیمت بر اساس نرخ ثبت‌شده در سایت محاسبه می‌شود.</p>
      </header>

      <div className="mt-10">
        {offers.length === 0 ? (
          <EmptyState
            title="هنوز گزینه فعالی برای فروش گلد ثبت نشده است"
            description="برای استعلام قیمت یا پرسش درباره گلد، از پشتیبانی کمک بگیرید."
            actionHref="/support/new"
            actionLabel="ثبت تیکت"
          />
        ) : selected ? (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <Card className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl">{selected.editionName} · {selected.regionName}</h2>
                  <p className="text-sm text-muted">{selected.gameName}</p>
                </div>
                <Badge tone={selected.status === "AVAILABLE" ? "success" : selected.status === "INQUIRY" ? "brand" : "danger"}>{STATUS_TEXT[selected.status]}</Badge>
              </div>
              {selected.status === "INQUIRY" ? (
                <Alert tone="info" title="نیازمند استعلام">قیمت این گزینه هنوز قطعی نیست. درخواست استعلام ثبت کنید تا پشتیبانی قیمت را اعلام کند.</Alert>
              ) : null}
              <GoldOrderForm
                offer={selected}
                initialAmount={initialAmount}
                isLoggedIn={!!user}
                nextPath={nextPath}
              />
            </Card>
            <aside className="flex flex-col gap-4">
              <Card className="flex flex-col gap-3">
                <h2 className="text-lg">گزینه‌های دیگر</h2>
                <ul className="flex flex-col gap-2">
                  {offers.map((offer) => (
                    <li key={offer.id}>
                      <Link
                        href={`/gold?edition=${offer.editionSlug}&region=${offer.regionCode}`}
                        className="flex items-center justify-between gap-3 rounded-control border border-line px-3 py-2 text-sm no-underline text-fg hover:bg-elevated"
                        aria-current={offer.id === selected.id ? "page" : undefined}
                      >
                        <span>{offer.editionName} · {offer.regionName}</span>
                        <span className="text-muted">{STATUS_TEXT[offer.status]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </aside>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <li key={offer.id}>
                <Card as="article" className="flex h-full flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg">{offer.editionName}</h2>
                      <p className="text-sm text-muted">{offer.regionName}</p>
                    </div>
                    <Badge tone={offer.status === "AVAILABLE" ? "success" : offer.status === "INQUIRY" ? "brand" : "danger"}>{STATUS_TEXT[offer.status]}</Badge>
                  </div>
                  <p className="text-sm">
                    {offer.unitPriceToman !== null && offer.status !== "INQUIRY"
                      ? <>قیمت هر {formatNumber(offer.unitAmount)} G: <span className="font-bold">{formatToman(offer.unitPriceToman)}</span></>
                      : "قیمت این گزینه با استعلام اعلام می‌شود."}
                  </p>
                  <p className="text-sm text-muted">موجودی قابل سفارش: {formatNumber(offer.availableAmount)} G</p>
                  <div className="mt-auto">
                    <Link href={`/gold?edition=${offer.editionSlug}&region=${offer.regionCode}`} className={buttonClasses("secondary", "md", "w-full")}>
                      انتخاب و ادامه
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
