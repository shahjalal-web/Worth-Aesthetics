/**
 * Sister brands sold alongside Worth Aesthetics (client request 2026-11-27).
 * A product belongs to one when it carries the tag `brand:<slug>` in Shopify; its vendor is the
 * brand name too. Sister-brand products live on their own collection page and are kept out of
 * Worth Aesthetics' own rails, quiz and upsells.
 */
export type SisterBrand = { slug: string; name: string; collection: string };

export const SISTER_BRANDS: SisterBrand[] = [
  { slug: "treasure-coast", name: "Treasure Coast Peptides", collection: "/collections/treasure-coast-peptides" },
];

export function sisterBrand(tags: readonly string[]): SisterBrand | undefined {
  return SISTER_BRANDS.find((b) => tags.includes(`brand:${b.slug}`));
}

export const isHouseBrand = (p: { tags: readonly string[] }) => !sisterBrand(p.tags);

/** Storefront search syntax that excludes every sister-brand product. */
export const HOUSE_BRAND_QUERY = SISTER_BRANDS.map((b) => `-tag:'brand:${b.slug}'`).join(" ");
