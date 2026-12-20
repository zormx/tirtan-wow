import "server-only";
import { db } from "@/lib/db";

/** Confirms that an edition and a region are active, and returns their display names. */
export async function getActiveEditionAndRegion(editionSlug: string, regionCode: string) {
  const [edition, region] = await Promise.all([
    db.gameEdition.findFirst({ where: { slug: editionSlug, isActive: true, game: { isActive: true } } }),
    db.region.findFirst({ where: { code: regionCode, isActive: true, game: { isActive: true } } }),
  ]);
  if (!edition || !region) return null;
  return { editionName: edition.name, regionCode: region.code, regionName: region.name };
}
