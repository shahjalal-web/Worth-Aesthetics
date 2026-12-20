import "server-only";

import type { CartAttribute } from "@/lib/shopify";

/**
 * GoAffPro on a headless storefront.
 *
 * GoAffPro's loader.js (loaded after marketing consent, see components/consent/analytics-loader.tsx)
 * stores the affiliate's referral in first-party cookies (`ref`, `gfp_v_id`, `source`, `dcode`) and
 * then tries to copy it onto the cart the way a Shopify theme would: POST /cart/update.js and
 * GET /discount/<code>. We serve those two paths (app/cart/update.js, app/discount/[code]) and
 * write the values to the Storefront API cart. Shopify copies cart attributes onto the order as
 * note attributes, which is where the GoAffPro Shopify app reads `__ref` to credit the affiliate.
 */

/** Cart attribute names GoAffPro reads from the order (its loader's defaults). */
export const GOAFFPRO_ATTRIBUTES = ["__ref", "__visit_id", "__sub_id"] as const;

const MAX = 255;
const clean = (v: string | undefined) => (v ?? "").trim().slice(0, MAX);
/** Discount codes: letters, digits and a few separators only. */
export const cleanDiscountCode = (v: string | undefined) => {
  const code = clean(v);
  return /^[\p{L}\p{N}_\-.$% ]{1,64}$/u.test(code) ? code : "";
};

type CookieReader = { get(name: string): { value: string } | undefined };

/** Referral data the loader left in cookies, ready for `cartCreate`. */
export function affiliateFromCookies(jar: CookieReader): { attributes: CartAttribute[]; discountCodes: string[] } {
  const ref = clean(jar.get("ref")?.value);
  const attributes: CartAttribute[] = [];
  if (ref) {
    attributes.push({ key: "__ref", value: ref });
    const visit = clean(jar.get("gfp_v_id")?.value);
    if (visit) attributes.push({ key: "__visit_id", value: visit });
    const sub = clean(jar.get("source")?.value);
    if (sub) attributes.push({ key: "__sub_id", value: sub });
  }
  const code = cleanDiscountCode(jar.get("dcode")?.value);
  return { attributes, discountCodes: code ? [code] : [] };
}

/** Reads the `attributes[...]` / `discount` fields GoAffPro posts to /cart/update.js. */
export function affiliateFromForm(form: URLSearchParams): { attributes: CartAttribute[]; discountCode: string } {
  const attributes: CartAttribute[] = [];
  for (const key of GOAFFPRO_ATTRIBUTES) {
    const value = form.get(`attributes[${key}]`);
    if (value !== null) attributes.push({ key, value: clean(value) });
  }
  return { attributes, discountCode: cleanDiscountCode(form.get("discount") ?? undefined) };
}
