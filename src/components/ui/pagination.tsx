import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";

/** Builds a same-page URL with the given page number, keeping the other query parameters. */
export function pageHref(basePath: string, params: Record<string, string | undefined>, page: number): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && key !== "page") search.set(key, value);
  }
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function Pagination({ basePath, params, page, totalPages }: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="صفحه‌بندی" className="flex items-center justify-between gap-3 pt-6">
      {page > 1 ? (
        <Link href={pageHref(basePath, params, page - 1)} className={buttonClasses("secondary")}>
          صفحه قبل
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-muted" aria-current="page">
        صفحه {formatNumber(page)} از {formatNumber(totalPages)}
      </p>
      {page < totalPages ? (
        <Link href={pageHref(basePath, params, page + 1)} className={buttonClasses("secondary")}>
          صفحه بعد
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
