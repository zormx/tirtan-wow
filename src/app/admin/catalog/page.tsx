import { requireStaff } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { formatNumber, formatToman } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { Alert } from "@/components/ui/alert";

export const metadata = { title: "کاتالوگ" };
export const dynamic = "force-dynamic";

export default async function AdminCatalogPage() {
  await requireStaff("/admin/catalog", "catalog");
  const [offers, products] = await Promise.all([
    db.goldOffer.findMany({
      orderBy: { createdAt: "asc" },
      include: { game: true, edition: true, region: true },
    }),
    db.accountProduct.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { game: true, edition: true, region: true },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl">کاتالوگ</h1>
      <Alert tone="info" title="فقط نمایش">
        ساخت و ویرایش پیشنهادهای گلد و اکانت از داخل پنل هنوز فعال نشده است. مقادیر زیر از پایگاه داده خوانده می‌شوند و همان چیزی است که در سایت نمایش داده می‌شود.
      </Alert>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg">پیشنهادهای گلد</h2>
        {offers.length === 0 ? (
          <EmptyState title="پیشنهاد گلدی ثبت نشده است" description="تا زمانی که پیشنهادی فعال نشود، صفحه خرید گلد موجودی نشان نمی‌دهد." />
        ) : (
          <div className="overflow-x-auto rounded-card border border-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-surface text-muted">
                <tr>
                  <th className="p-3 text-start font-semibold">بازی / نسخه</th>
                  <th className="p-3 text-start font-semibold">ریجن</th>
                  <th className="p-3 text-start font-semibold">قیمت هر واحد</th>
                  <th className="p-3 text-start font-semibold">موجودی / رزرو</th>
                  <th className="p-3 text-start font-semibold">فعال</th>
                </tr>
              </thead>
              <tbody>
                {offers.map((offer) => (
                  <tr key={offer.id} className="border-t border-line">
                    <td className="p-3">{offer.game.name} · {offer.edition.name}</td>
                    <td className="p-3">{offer.region.name}</td>
                    <td className="p-3">{offer.requiresInquiry ? "استعلام" : `${formatToman(offer.unitPriceToman ?? 0)} / ${formatNumber(offer.unitAmount)} G`}</td>
                    <td className="p-3">{formatNumber(offer.stockAmount)} / {formatNumber(offer.reservedAmount)}</td>
                    <td className="p-3">{offer.isActive ? "بله" : "خیر"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg">اکانت‌ها</h2>
        {products.length === 0 ? (
          <EmptyState title="اکانتی ثبت نشده است" description="اکانت‌ها پس از ثبت و انتشار در صفحه اکانت‌ها نمایش داده می‌شوند." />
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {products.map((product) => (
              <li key={product.id} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface p-3">
                <span>{product.title} · {product.edition.name} · {product.region.name}</span>
                <span className="text-muted">{product.publishStatus} · {product.saleStatus}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
