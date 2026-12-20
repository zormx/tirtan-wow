import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { PAGE_SIZE } from "@/lib/domain/constants";
import { toLatinDigits } from "@/lib/normalize";
import { getSiteSettings } from "@/features/settings/service";
import { goldOfferStatus, type GoldOfferStatus } from "@/features/catalog/gold-rules";

export type GoldOfferView = {
  id: string;
  gameName: string;
  editionSlug: string;
  editionName: string;
  regionCode: string;
  regionName: string;
  unitAmount: number;
  unitPriceToman: number | null;
  requiresInquiry: boolean;
  requiresRealm: boolean;
  requiresFaction: boolean;
  requiresCharacterName: boolean;
  minAmount: number;
  maxAmount: number;
  stepAmount: number;
  availableAmount: number;
  status: GoldOfferStatus;
  deliveryNote: string | null;
  realms: { id: string; name: string }[];
  factions: { id: string; name: string }[];
};

/** Active gold offers. Inactive offers and offers in inactive editions/regions are never returned. */
export async function listActiveGoldOffers(): Promise<GoldOfferView[]> {
  const rows = await db.goldOffer.findMany({
    where: { isActive: true, edition: { isActive: true }, region: { isActive: true }, game: { isActive: true } },
    include: {
      game: true,
      edition: true,
      region: { include: { realms: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] } } },
    },
    orderBy: [{ edition: { sortOrder: "asc" } }, { region: { sortOrder: "asc" } }],
  });
  const factionRows = await db.faction.findMany({ where: { isActive: true, gameId: { in: [...new Set(rows.map((r) => r.gameId))] } }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return rows.map((row) => toGoldView(row, factionRows.filter((f) => f.gameId === row.gameId), row.region.realms));
}

type GoldRow = Prisma.GoldOfferGetPayload<{ include: { game: true; edition: true; region: true } }>;

function toGoldView(
  row: GoldRow,
  factions: { id: string; name: string }[],
  realms: { id: string; name: string }[],
): GoldOfferView {
  return {
    id: row.id,
    gameName: row.game.name,
    editionSlug: row.edition.slug,
    editionName: row.edition.name,
    regionCode: row.region.code,
    regionName: row.region.name,
    unitAmount: row.unitAmount,
    unitPriceToman: row.requiresInquiry ? null : row.unitPriceToman,
    requiresInquiry: row.requiresInquiry,
    requiresRealm: row.requiresRealm,
    requiresFaction: row.requiresFaction,
    requiresCharacterName: row.requiresCharacterName,
    minAmount: row.minAmount,
    maxAmount: row.maxAmount,
    stepAmount: row.stepAmount,
    availableAmount: Math.max(0, row.stockAmount - row.reservedAmount),
    status: goldOfferStatus({ ...row, unitPriceToman: row.requiresInquiry ? null : row.unitPriceToman }),
    deliveryNote: row.deliveryNote,
    realms: row.requiresRealm ? realms : [],
    factions: row.requiresFaction ? factions : [],
  };
}

export async function getGoldOfferBySelection(editionSlug: string, regionCode: string): Promise<GoldOfferView | null> {
  const offers = await listActiveGoldOffers();
  return offers.find((o) => o.editionSlug === editionSlug && o.regionCode === regionCode) ?? null;
}

export async function getGoldOfferById(id: string): Promise<GoldOfferView | null> {
  const offers = await listActiveGoldOffers();
  return offers.find((o) => o.id === id) ?? null;
}

// ---------- Accounts ----------

export type AccountSort = "newest" | "price_asc" | "price_desc";

export type AccountFilters = {
  edition?: string;
  region?: string;
  class?: string;
  levelMin?: string;
  levelMax?: string;
  priceMin?: string;
  priceMax?: string;
  status?: "available" | "all";
  q?: string;
  sort?: AccountSort;
  page?: number;
};

function intOrUndefined(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(toLatinDigits(value).replace(/[,٬]/g, "").trim());
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

export type AccountCardView = {
  id: string;
  slug: string;
  title: string;
  editionName: string;
  regionName: string;
  realmName: string | null;
  characterClass: string | null;
  level: number | null;
  itemLevel: number | null;
  charactersCount: number | null;
  priceToman: number | null;
  requiresInquiry: boolean;
  saleStatus: "AVAILABLE" | "RESERVED" | "SOLD";
  imageUploadId: string | null;
  imageAlt: string | null;
};

export async function listPublishedAccounts(filters: AccountFilters): Promise<{
  items: AccountCardView[];
  total: number;
  totalPages: number;
  page: number;
  editions: { slug: string; name: string }[];
  regions: { code: string; name: string }[];
}> {
  const settings = await getSiteSettings();
  const where: Prisma.AccountProductWhereInput = { publishStatus: "PUBLISHED" };
  const statuses: ("AVAILABLE" | "RESERVED" | "SOLD")[] = filters.status === "available" ? ["AVAILABLE"] : ["AVAILABLE", "RESERVED"];
  if (settings["accounts.showSold"] && filters.status !== "available") statuses.push("SOLD");
  where.saleStatus = { in: statuses };
  if (filters.edition) where.edition = { slug: filters.edition, isActive: true };
  if (filters.region) where.region = { code: filters.region, isActive: true };
  if (filters.class) where.characterClass = filters.class;
  const levelMin = intOrUndefined(filters.levelMin);
  const levelMax = intOrUndefined(filters.levelMax);
  if (levelMin !== undefined || levelMax !== undefined) {
    where.level = { gte: levelMin, lte: levelMax };
  }
  const priceMin = intOrUndefined(filters.priceMin);
  const priceMax = intOrUndefined(filters.priceMax);
  if (priceMin !== undefined || priceMax !== undefined) {
    where.priceToman = { gte: priceMin, lte: priceMax };
  }
  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().slice(0, 80);
    where.OR = [
      { title: { contains: q } },
      { characterClass: { contains: q } },
      { description: { contains: q } },
    ];
  }

  const orderBy: Prisma.AccountProductOrderByWithRelationInput[] =
    filters.sort === "price_asc"
      ? [{ priceToman: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }]
      : filters.sort === "price_desc"
        ? [{ priceToman: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }]
        : [{ createdAt: "desc" }];

  const page = Math.max(1, filters.page ?? 1);
  const [total, rows, editions, regions] = await Promise.all([
    db.accountProduct.count({ where }),
    db.accountProduct.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { edition: true, region: true, realm: true, images: { orderBy: { sortOrder: "asc" }, take: 1, include: { upload: true } } },
    }),
    db.gameEdition.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }], select: { slug: true, name: true } }),
    db.region.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }], select: { code: true, name: true } }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      editionName: row.edition.name,
      regionName: row.region.name,
      realmName: row.realm?.name ?? null,
      characterClass: row.characterClass,
      level: row.level,
      itemLevel: row.itemLevel,
      charactersCount: row.charactersCount,
      priceToman: row.requiresInquiry ? null : row.priceToman,
      requiresInquiry: row.requiresInquiry || row.priceToman === null,
      saleStatus: row.saleStatus as "AVAILABLE" | "RESERVED" | "SOLD",
      imageUploadId: row.images[0]?.uploadId ?? null,
      imageAlt: row.images[0]?.altText ?? null,
    })),
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    page,
    editions,
    regions,
  };
}

export async function getPublishedAccountBySlug(slug: string) {
  const settings = await getSiteSettings();
  const product = await db.accountProduct.findFirst({
    where: { slug, publishStatus: "PUBLISHED" },
    include: {
      game: true,
      edition: true,
      region: true,
      realm: true,
      images: { orderBy: { sortOrder: "asc" }, include: { upload: true } },
    },
  });
  if (!product) return null;
  if (product.saleStatus === "SOLD" && !settings["accounts.showSold"]) return null;
  return { product, settings };
}
