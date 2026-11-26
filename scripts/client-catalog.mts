/**
 * The client's REAL products (photos received 2026-11-26) — single source of truth for
 * `prepare-client-media.mts` (local image processing) and `seed-client-products.mts` (Shopify).
 *
 * Source photos live OUTSIDE the repo in "../world asthetic product images" (WhatsApp exports).
 * Processed 4:5 files are written to scripts/assets/client-products/ (git-ignored).
 *
 * ⚠️ Prices / INCI / sizes marked TBC must be confirmed by the client. All copy stays within
 * US cosmetic claims (CLAUDE.md §9) even where the packaging says more (e.g. "heals", "hair growth").
 */

export const SOURCE_DIR = "../world asthetic product images";
export const OUT_DIR = "scripts/assets/client-products";

/**
 * How to fit a source photo into the site's 4:5 product frame:
 *  - `pad-white`: studio packshot on white → extend with white (nothing cropped)
 *  - `pad-edge`:  infographic/photo with text near the edges → extend with the edge colour
 *  - `crop`:      photo whose subject is centred → centre-crop to 4:5
 */
export type Fit = "pad-white" | "pad-edge" | "crop";
export type MediaSeed = { src: string; out: string; fit: Fit; alt: string };

const W = (n: string) => `WhatsApp Image 2026-11-26 at ${n}.jpeg`;

export type ProductSeed = {
  handle: string;
  /** true = product already exists in Shopify (created by seed-products.mts) — only media/title/meta are refreshed. */
  existing: boolean;
  title: string;
  productType: string;
  tags: string[];
  price: string; // placeholder until the client confirms (tag `tbc`)
  descriptionHtml: string;
  meta: Record<string, string | string[] | undefined>;
  ingredients?: string[];
  media: MediaSeed[];
};

const howTo = (text: string) =>
  JSON.stringify({ type: "root", children: [{ type: "paragraph", children: [{ type: "text", value: text }] }] });

export const CLIENT_PRODUCTS: ProductSeed[] = [
  {
    handle: "snap-8-ghk-cu-face-serum",
    existing: true,
    title: "Snap-8 + GHK-Cu Serum",
    productType: "Serum",
    tags: ["bestseller", "concern:wrinkles", "concern:firmness", "tbc"],
    price: "68.00",
    descriptionHtml:
      "<p>A concentrated multi-peptide serum pairing Snap-8 with copper tripeptide. Lightweight and fast-absorbing, it helps soften the look of expression lines and supports firmer, smoother-looking skin. Suitable for all skin types.</p>",
    meta: { size_label: "30 ML / 1.0 FL. OZ." },
    media: [
      { src: "WhatsApp Image .jpeg", out: "snap-8-serum-01.jpg", fit: "pad-white", alt: "Worth Aesthetics Snap-8 + GHK-Cu Serum amber dropper bottle with its carton" },
    ],
  },
  {
    handle: "nad-pdrn-serum",
    existing: true,
    title: "NAD+ PDRN Serum",
    productType: "Serum",
    tags: ["new", "bestseller", "concern:dullness", "concern:texture", "tbc"],
    price: "88.00",
    descriptionHtml:
      "<p>An airless-pump serum uniting NAD+ with PDRN for a revitalised, bouncier-looking complexion. Silky and quick to absorb, it layers beautifully beneath your cream.</p>",
    meta: { size_label: "50 ML / 1.75 FL. OZ." },
    media: [
      { src: "WhatsApp Image 2026-11-.jpeg", out: "nad-pdrn-serum-01.jpg", fit: "crop", alt: "Worth Aesthetics NAD+ PDRN Serum chrome-capped airless bottle beside its carton on marble" },
    ],
  },
  {
    handle: "ghk-cu-snap-8-firming-cream",
    existing: true,
    title: "Snap-8 + GHK-Cu Face Cream",
    productType: "Cream",
    tags: ["bestseller", "concern:firmness", "concern:wrinkles", "concern:hydration", "tbc"],
    price: "78.00",
    descriptionHtml:
      "<p>A cushioning face cream with Snap-8 and copper tripeptide. It melts into skin, leaving it feeling deeply hydrated and looking firmer and smoother.</p>",
    meta: { size_label: "50 G / 1.69 OZ." },
    media: [
      { src: W("1.24.06 AM (4)"), out: "face-cream-01.jpg", fit: "pad-white", alt: "Worth Aesthetics Snap-8 + GHK-Cu Face Cream amber jar with gold lid and carton" },
    ],
  },
  {
    handle: "ghk-cu-peptide-regenerate-toner",
    existing: false,
    title: "GHK-Cu Peptide Regenerate Toner",
    productType: "Toner",
    tags: ["new", "concern:firmness", "concern:hydration", "concern:wrinkles", "tbc"],
    price: "54.00",
    descriptionHtml:
      "<p>A copper-peptide toner that preps freshly cleansed skin for your serum. It helps skin look more elastic and radiant while leaving it feeling hydrated and refreshed.</p>",
    meta: {
      subtitle: "Copper peptide prep toner",
      active_complex: "Copper Tripeptide-1",
      size_label: "100 ML / 3.38 FL. OZ.",
      badge: "New",
      routine_step: "2",
      benefits: ["Helps skin look more elastic and radiant", "Firmer, smoother-looking skin", "Hydrates and preps skin for serum"],
      skin_concerns: ["Firmness", "Hydration", "Wrinkles"],
      skin_types: ["All skin types"],
      how_to_use: howTo(
        "Morning and evening after cleansing, apply to a cotton pad or your palms and press gently over face and neck. Follow with serum and cream.",
      ),
    },
    ingredients: ["ghk-cu"],
    media: [
      { src: W("1.24.06 AM (3)"), out: "toner-01.jpg", fit: "pad-white", alt: "Worth Aesthetics GHK-Cu Peptide Regenerate Toner amber bottle with its carton" },
    ],
  },
  {
    handle: "ghk-cu-copper-peptide-soap",
    existing: false,
    title: "GHK-Cu Copper Peptide Soap",
    productType: "Cleanser",
    tags: ["new", "concern:texture", "concern:hydration", "tbc"],
    price: "28.00",
    descriptionHtml:
      "<p>A gentle copper-peptide cleansing bar for face and body. It lifts away the day without stripping, leaving skin feeling soft, comfortable and refreshed.</p>",
    meta: {
      subtitle: "Gentle copper peptide cleansing bar",
      active_complex: "Copper Tripeptide-1",
      size_label: "90 G / 3.17 OZ.", // TBC: packaging says "3 fl oz" — confirm the label
      badge: "New",
      routine_step: "1",
      benefits: ["Deep yet gentle cleansing", "Soothing and skin-friendly", "Leaves skin feeling soft and smooth"],
      skin_concerns: ["Texture", "Hydration"],
      skin_types: ["All skin types"],
      how_to_use: howTo("Work the bar into a lather between wet hands, massage over damp skin, then rinse thoroughly. Let the bar dry between uses."),
    },
    ingredients: ["ghk-cu"],
    media: [
      { src: W("1.24.06 AM (1)"), out: "soap-01.jpg", fit: "pad-white", alt: "Worth Aesthetics GHK-Cu Copper Peptide Soap blue bar beside its black and gold box" },
    ],
  },
  {
    handle: "hair-scalp-serum",
    existing: false,
    title: "Hair & Scalp Serum",
    productType: "Hair & Scalp",
    tags: ["new", "featured", "tbc"],
    price: "64.00",
    descriptionHtml:
      "<p>A lightweight, leave-in scalp serum built around GHK-Cu copper peptide therapy, with biotinoyl tripeptide-1, biotin, caffeine and botanical extracts. It supports a healthy-looking scalp and leaves hair looking visibly thicker and fuller — without greasy residue.</p>",
    meta: {
      subtitle: "Copper peptide scalp serum",
      active_complex: "Copper Tripeptide-1 + Biotinoyl Tripeptide-1",
      size_label: "30 ML / 1.0 FL. OZ.",
      badge: "New",
      benefits: [
        "Hair looks visibly thicker and fuller",
        "Supports a healthy-looking, nourished scalp",
        "Lightweight leave-in — no greasy residue",
      ],
      skin_types: ["All hair types"],
      how_to_use: howTo(
        "Apply 1–2 droppers directly to a clean, dry scalp, focusing on the part line. Massage gently with fingertips until absorbed. Leave in — use daily.",
      ),
    },
    media: [
      { src: W("1.24.07 AM (5)"), out: "hair-serum-01.jpg", fit: "crop", alt: "Worth Aesthetics Hair & Scalp Serum frosted blue dropper bottle and gold carton on marble" },
      { src: W("1.24.07 AM (3)"), out: "hair-serum-02.jpg", fit: "crop", alt: "Hair & Scalp Serum bottle and gold carton on a dark stone plinth" },
      { src: W("1.24.07 AM (2)"), out: "hair-serum-03.jpg", fit: "crop", alt: "Woman applying Hair & Scalp Serum to her part line with the dropper" },
      { src: W("1.24.07 AM (7)"), out: "hair-serum-04.jpg", fit: "pad-edge", alt: "Key peptides: Copper Tripeptide-1, Biotinoyl Tripeptide-1 and Biotin" },
      { src: W("1.24.07 AM (4)"), out: "hair-serum-05.jpg", fit: "pad-edge", alt: "Niacinamide and panthenol for a soothed, hydrated scalp" },
      { src: W("1.24.07 AM (6)"), out: "hair-serum-06.jpg", fit: "pad-edge", alt: "Botanical blend: caffeine, rosemary and camellia leaf extracts" },
      { src: W("1.24.07 AM"), out: "hair-serum-07.jpg", fit: "pad-edge", alt: "How to apply: dropper to scalp, massage in, leave in daily" },
      { src: W("1.24.07 AM (1)"), out: "hair-serum-08.jpg", fit: "pad-edge", alt: "Formulation standards: lab-tested, botanical actives, made for daily use" },
      // 09–11 carry strong claims (see CLAIM_REVIEW) — uploaded at the owner's request (2026-11-26).
      { src: W("1.24.06 AM (6)"), out: "hair-serum-09.jpg", fit: "pad-edge", alt: "Woman holding the Hair & Scalp Serum dropper bottle beside its gold carton" },
      { src: W("1.24.06 AM (8)"), out: "hair-serum-10.jpg", fit: "pad-edge", alt: "Illustration of the hair cycle: resting, awakening and active phases" },
      { src: W("1.24.06 AM (7)"), out: "hair-serum-11.jpg", fit: "pad-edge", alt: "Part line before and after 90 days of daily Hair & Scalp Serum use" },
    ],
  },
];

/**
 * Images whose claims need client substantiation (CLAUDE.md §9). The owner chose to publish them
 * anyway (2026-11-26); listed so they are easy to pull if the client cannot back them up.
 */
export const CLAIM_REVIEW = [
  { out: "hair-serum-09.jpg", claim: '"Dermatologist Recommended" + "clinically formulated … restore hair density"' },
  { out: "hair-serum-10.jpg", claim: '"Reactivating the hair growth cycle … continuous regrowth" — reads as a drug claim in the US' },
  { out: "hair-serum-11.jpg", claim: 'Before/after "real results over 90 days" — needs a real study' },
];

/** Group renderings — for a home "collection" band, not product galleries. */
export const COMBO_MEDIA = [
  { src: W("1.24.06 AM (2)"), out: "combo-champagne.jpg", note: "Serum + Face Cream + Toner (champagne)" },
  { src: W("1.24.06 AM"), out: "combo-black-4.jpg", note: "Soap + Serum + Face Cream + Toner (black)" },
  { src: W("1.24.06 AM (5)"), out: "combo-black-6.jpg", note: "+ Body Lotion + Eye Masks (not on hand?)" },
];
