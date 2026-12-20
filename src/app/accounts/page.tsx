import type { Metadata } from "next";
import Link from "next/link";
import { AccountCard } from "@/components/catalog/account-card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SubmitButton } from "@/components/ui/submit-button";
import { listPublishedAccounts, type AccountSort } from "@/features/catalog/service";
import { toLatinDigits } from "@/lib/normalize";
import { Field } from "@/components/ui/field";

export const metadata: Metadata = { title: "اکانت‌های موجود", description: "فهرست اکانت‌های منتشرشده World of Warcraft با فیلتر نسخه، ریجن و قیمت." };

type SP = Record<string, string | undefined>;

function pick(params: SP, key: string): string | undefined {
  const value = params[key]?.trim();
  return value ? toLatinDigits(value).slice(0, 80) : undefined;
}

export default async function AccountsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const params = await searchParams;
  const sort = (["newest", "price_asc", "price_desc"] as const).includes(params.sort as AccountSort) ? (params.sort as AccountSort) : "newest";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const filters = {
    edition: pick(params, "edition"),
    region: pick(params, "region"),
    class: pick(params, "class"),
    levelMin: pick(params, "levelMin"),
    levelMax: pick(params, "levelMax"),
    priceMin: pick(params, "priceMin"),
    priceMax: pick(params, "priceMax"),
    status: params.status === "available" ? ("available" as const) : ("all" as const),
    q: pick(params, "q"),
    sort,
    page,
  };
  const result = await listPublishedAccounts(filters);
  const hasFilters = Object.entries(params).some(([key, value]) => key !== "page" && value);
  const basePath = "/accounts";
  const currentParams = Object.fromEntries(Object.entries(params).filter(([, v]) => v)) as SP;

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-10 md:py-14">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-brand-text">فهرست اکانت‌ها</p>
        <h1>اکانت‌های موجود</h1>
        <p className="max-w-prose text-muted">فقط اکانت‌های منتشرشده نمایش داده می‌شوند. مشخصات بر اساس اطلاعات ثبت‌شده توسط فروشگاه است و هر اکانت جزئیات و شرایط خاص خود را دارد.</p>
      </header>

      <form method="get" action={basePath} className="mt-8 grid gap-4 rounded-card border border-line bg-surface p-4 md:grid-cols-3 md:p-5 lg:grid-cols-6" role="search" aria-label="فیلتر اکانت‌ها">
        <Field label="جستجو" htmlFor="q" className="md:col-span-2">
          <Input id="q" name="q" defaultValue={params.q ?? ""} placeholder="عنوان، کلاس یا توضیحات" maxLength={80} />
        </Field>
        <Field label="نسخه" htmlFor="edition">
          <Select id="edition" name="edition" defaultValue={params.edition ?? ""}>
            <option value="">همه</option>
            {result.editions.map((e) => <option key={e.slug} value={e.slug}>{e.name}</option>)}
          </Select>
        </Field>
        <Field label="ریجن" htmlFor="region">
          <Select id="region" name="region" defaultValue={params.region ?? ""}>
            <option value="">همه</option>
            {result.regions.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
          </Select>
        </Field>
        <Field label="کلاس" htmlFor="class">
          <Input id="class" name="class" defaultValue={params.class ?? ""} maxLength={40} />
        </Field>
        <Field label="حداقل لول" htmlFor="levelMin">
          <Input id="levelMin" name="levelMin" inputMode="numeric" dir="ltr" defaultValue={params.levelMin ?? ""} />
        </Field>
        <Field label="حداکثر لول" htmlFor="levelMax">
          <Input id="levelMax" name="levelMax" inputMode="numeric" dir="ltr" defaultValue={params.levelMax ?? ""} />
        </Field>
        <Field label="حداقل قیمت (تومان)" htmlFor="priceMin">
          <Input id="priceMin" name="priceMin" inputMode="numeric" dir="ltr" defaultValue={params.priceMin ?? ""} />
        </Field>
        <Field label="حداکثر قیمت (تومان)" htmlFor="priceMax">
          <Input id="priceMax" name="priceMax" inputMode="numeric" dir="ltr" defaultValue={params.priceMax ?? ""} />
        </Field>
        <Field label="وضعیت" htmlFor="status">
          <Select id="status" name="status" defaultValue={filters.status}>
            <option value="all">همه</option>
            <option value="available">فقط موجود</option>
          </Select>
        </Field>
        <Field label="مرتب‌سازی" htmlFor="sort">
          <Select id="sort" name="sort" defaultValue={sort}>
            <option value="newest">جدیدترین</option>
            <option value="price_asc">ارزان‌ترین</option>
            <option value="price_desc">گران‌ترین</option>
          </Select>
        </Field>
        <div className="flex items-end gap-2 lg:col-span-1">
          <SubmitButton variant="primary" className="w-full">اعمال فیلتر</SubmitButton>
        </div>
        {hasFilters ? (
          <div className="md:col-span-3 lg:col-span-6">
            <Link href={basePath} className="text-sm">پاک کردن فیلترها</Link>
          </div>
        ) : null}
      </form>

      <p className="mt-6 text-sm text-muted" aria-live="polite">{result.total.toLocaleString("fa-IR")} اکانت پیدا شد.</p>

      <div className="mt-4">
        {result.items.length === 0 ? (
          <EmptyState
            title={hasFilters ? "با این فیلترها اکانتی پیدا نشد" : "هنوز اکانتی برای فروش منتشر نشده است"}
            description={hasFilters ? "فیلترها را کم‌تر کنید یا از پشتیبانی بخواهید اکانت مناسب را پیدا کنیم." : "اکانت‌ها فقط پس از بررسی توسط فروشگاه منتشر می‌شوند. می‌توانید از پشتیبانی درخواست بگیرید."}
            actionHref={hasFilters ? basePath : "/support/new"}
            actionLabel={hasFilters ? "نمایش همه اکانت‌ها" : "ثبت تیکت"}
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((item) => (
              <li key={item.id}>
                <AccountCard item={item} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <Pagination basePath={basePath} params={currentParams} page={result.page} totalPages={result.totalPages} />
    </div>
  );
}
