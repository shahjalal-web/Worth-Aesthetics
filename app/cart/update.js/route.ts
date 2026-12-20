import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { affiliateFromForm } from "@/lib/affiliate/goaffpro";
import { addCartDiscountCode, updateCartAttributes } from "@/lib/shopify";
import { CART_COOKIE } from "@/lib/shopify/constants";

/**
 * Shopify-theme-compatible endpoint for GoAffPro's loader.js, which posts the referral
 * (`attributes[__ref]`, …) or an affiliate discount (`discount`) here. Only GoAffPro's own
 * attribute names are accepted; everything else in the body is ignored.
 */
export async function POST(request: NextRequest) {
  const cartId = (await cookies()).get(CART_COOKIE)?.value;
  // No bag yet: nothing to update. The referral is applied when the bag is created.
  if (!cartId) return NextResponse.json({});

  let form: URLSearchParams;
  try {
    form = new URLSearchParams(await request.text());
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const { attributes, discountCode } = affiliateFromForm(form);
  try {
    if (attributes.length) await updateCartAttributes(cartId, attributes);
    if (discountCode) await addCartDiscountCode(cartId, discountCode);
  } catch (e) {
    console.error("cart/update.js", e);
  }
  return NextResponse.json({});
}
