/**
 * Site-wide configuration. Anything marked TBC is a placeholder awaiting
 * client confirmation — see docs/OPEN_QUESTIONS.md. Do not present TBC
 * items as facts in production.
 */
export const siteConfig = {
  name: "Worth Aesthetics",
  tagline: "Clinical peptide science. Understated luxury.",
  description:
    "Peptide skincare formulated with clinical precision — Snap-8, GHK-Cu, NAD+ and PDRN serums and creams for visibly firmer, smoother-looking skin.",
  /**
   * Free-shipping threshold in USD, or null = no free shipping (client's rates have none, 2026-11-27).
   * A number brings back the cart progress bar and "free over $X" messaging everywhere —
   * add the matching free rate in Shopify → Settings → Shipping and delivery first.
   */
  freeShippingThreshold: null as number | null,
  /** Client's flat rates (2026-11-27). Must mirror Shopify → Settings → Shipping and delivery. */
  shippingRates: [
    { name: "USPS", time: "3–8 days", price: 9.99 },
    { name: "FedEx 2nd Day Air", time: "2–3 days", price: 14.99 },
    { name: "Overnight", time: "1–2 days", price: 49.99 },
  ],
  internationalShipping: 49.99,
  /** Fallback announcement lines until an `announcement` metaobject exists. */
  announcements: [
    "US shipping from $9.99 · Express available",
    "Secure checkout with Shop Pay, Apple Pay & Google Pay",
  ],
  social: {
    instagram: "", // TBC
    tiktok: "", // TBC
    facebook: "", // TBC
  },
  contactEmail: "", // TBC
  /** Shopify blog handle used for the Journal. */
  journalHandle: "journal",
  /** TBC: confirm fulfilment times with client. */
  dispatchText: "Orders placed before 1pm ET ship the same business day.",
  /** TBC: confirm returns window with client. */
  returnsText: "Unopened products may be returned within 30 days of delivery.",
};

const usd = (n: number) => `$${n.toFixed(2)}`;

/** One-line shipping message: the free-shipping line when a threshold is set, else "from $9.99". */
export function shippingSummary(): string {
  const t = siteConfig.freeShippingThreshold;
  if (t) return `Free US shipping on orders over $${t}`;
  return `US shipping from ${usd(Math.min(...siteConfig.shippingRates.map((r) => r.price)))}`;
}

/** "USPS (3–8 days) $9.99 · FedEx 2nd Day Air (2–3 days) $14.99 · …" */
export function shippingRateList(): string {
  return siteConfig.shippingRates.map((r) => `${r.name} (${r.time}) ${usd(r.price)}`).join(" · ");
}

export type NavLink = { label: string; href: string; description?: string };
export type NavGroup = { title: string; links: NavLink[] };
export type NavItem = {
  label: string;
  href: string;
  mega?: { groups: NavGroup[]; feature?: { eyebrow: string; title: string; href: string; image: string } };
};

/**
 * Primary navigation. Collection handles match CLAUDE.md §5 — create these in
 * Shopify admin. TBC: move to a Shopify menu (`main-menu`) once content is final.
 */
export const mainNav: NavItem[] = [
  {
    label: "Shop",
    href: "/collections/shop-all",
    mega: {
      groups: [
        {
          title: "Category",
          links: [
            { label: "Shop All", href: "/collections/shop-all" },
            { label: "Cleansers", href: "/collections/cleansers" },
            { label: "Toners", href: "/collections/toners" },
            { label: "Serums", href: "/collections/serums" },
            { label: "Creams & Moisturizers", href: "/collections/creams-moisturizers" },
            { label: "Hair & Scalp", href: "/collections/hair-scalp" },
            { label: "Accessories", href: "/collections/accessories" },
          ],
        },
        {
          title: "Discover",
          links: [
            { label: "Bestsellers", href: "/collections/bestsellers" },
            { label: "New Arrivals", href: "/collections/new" },
            { label: "Build Your Routine", href: "/pages/routine" },
            { label: "Ingredient Glossary", href: "/pages/ingredients" },
            { label: "The Journal", href: "/blogs/journal" },
            { label: "Treasure Coast Peptides", href: "/collections/treasure-coast-peptides" },
          ],
        },
      ],
      feature: {
        eyebrow: "New arrival",
        title: "Hair & Scalp Serum",
        href: "/products/hair-scalp-serum",
        image: "/placeholder/hair-scalp-serum.jpg",
      },
    },
  },
  {
    label: "Concerns",
    href: "/collections/shop-all",
    mega: {
      groups: [
        {
          title: "Shop by concern",
          links: [
            { label: "Fine Lines & Wrinkles", href: "/collections/anti-wrinkle" },
            { label: "Firmness", href: "/collections/firming" },
            { label: "Texture", href: "/collections/texture" },
            { label: "Dullness", href: "/collections/radiance" },
            { label: "Hydration", href: "/collections/hydration" },
          ],
        },
      ],
      feature: {
        eyebrow: "Concern",
        title: "The Firming Edit",
        href: "/collections/firming",
        image: "/placeholder/firming-cream.jpg",
      },
    },
  },
  // "Sets" returns here once real sets exist (the demo sets were hidden 2026-11-26).
  { label: "New", href: "/collections/new" },
  { label: "Science", href: "/pages/science" },
  { label: "About", href: "/pages/about" },
];

export const footerNav: NavGroup[] = [
  {
    title: "Shop",
    links: [
      { label: "Shop All", href: "/collections/shop-all" },
      { label: "Cleansers", href: "/collections/cleansers" },
      { label: "Toners", href: "/collections/toners" },
      { label: "Serums", href: "/collections/serums" },
      { label: "Creams", href: "/collections/creams-moisturizers" },
      { label: "Hair & Scalp", href: "/collections/hair-scalp" },
      { label: "Treasure Coast Peptides", href: "/collections/treasure-coast-peptides" },
      { label: "Accessories", href: "/collections/accessories" },
    ],
  },
  {
    title: "Discover",
    links: [
      { label: "The Science", href: "/pages/science" },
      { label: "Ingredients", href: "/pages/ingredients" },
      { label: "Build Your Routine", href: "/pages/routine" },
      { label: "Our Story", href: "/pages/about" },
      { label: "Journal", href: "/blogs/journal" },
    ],
  },
  {
    title: "Care",
    links: [
      { label: "Help & FAQ", href: "/pages/faq" },
      { label: "Shipping", href: "/policies/shipping-policy" },
      { label: "Returns", href: "/policies/refund-policy" },
      { label: "Contact", href: "/pages/contact" },
      { label: "Accessibility", href: "/pages/accessibility" },
    ],
  },
];

export const legalNav: NavLink[] = [
  { label: "Privacy", href: "/policies/privacy-policy" },
  { label: "Terms", href: "/policies/terms-of-service" },
];
