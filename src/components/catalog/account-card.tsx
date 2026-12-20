import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatNumber, formatToman } from "@/lib/format";
import { SALE_STATUS_LABELS } from "@/lib/domain/labels";
import type { AccountCardView } from "@/features/catalog/service";

export function AccountCard({ item }: { item: AccountCardView }) {
  const saleTone = item.saleStatus === "AVAILABLE" ? "success" : item.saleStatus === "RESERVED" ? "brand" : "danger";
  return (
    <Card as="article" className="flex h-full flex-col gap-4 p-4">
      <div className="relative aspect-[16/10] overflow-hidden rounded-control border border-line bg-elevated">
        {item.imageUploadId ? (
          <Image
            src={`/files/${item.imageUploadId}`}
            alt={item.imageAlt ?? `تصویر ${item.title}`}
            fill
            sizes="(max-width: 768px) 100vw, 380px"
            className="object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">بدون تصویر</div>
        )}
      </div>
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg leading-7">{item.title}</h2>
        <Badge tone={saleTone}>{SALE_STATUS_LABELS[item.saleStatus]}</Badge>
      </div>
      <p className="text-sm text-muted">
        {item.editionName} · {item.regionName}
        {item.realmName ? ` · ${item.realmName}` : ""}
      </p>
      <ul className="flex flex-wrap gap-2 text-xs">
        {item.characterClass ? <li className="rounded-control border border-line px-2 py-1">{item.characterClass}</li> : null}
        {item.level !== null ? <li className="rounded-control border border-line px-2 py-1">لول {formatNumber(item.level)}</li> : null}
        {item.charactersCount !== null ? <li className="rounded-control border border-line px-2 py-1">{formatNumber(item.charactersCount)} کاراکتر</li> : null}
      </ul>
      <div className="mt-auto flex items-end justify-between gap-3 pt-2">
        <p className="font-bold">{item.requiresInquiry || item.priceToman === null ? "استعلام قیمت" : formatToman(item.priceToman)}</p>
        <Link href={`/accounts/${item.slug}`} className={buttonClasses("secondary", "md")}>
          مشاهده جزئیات
        </Link>
      </div>
    </Card>
  );
}
