import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { cleanDiscountCode } from "@/lib/affiliate/goaffpro";
import { addCartDiscountCode } from "@/lib/shopify";
import { CART_COOKIE } from "@/lib/shopify/constants";

/**
 * Shopify-style discount links: /discount/CODE?redirect=/products/x.
 * Used by GoAffPro's loader (fetch) and by shared affiliate/coupon links (navigation).
 * The code is stored in the `dcode` cookie so a bag created later still gets it, and is
 * applied to the current bag right away. Shopify decides at checkout whether it is valid.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = cleanDiscountCode(decodeURIComponent((await params).code));
  const jar = await cookies();
  const cartId = jar.get(CART_COOKIE)?.value;
  if (code && cartId) await addCartDiscountCode(cartId, code).catch((e) => console.error("discount", e));

  const navigating = request.headers.get("sec-fetch-mode") === "navigate";
  const redirect = request.nextUrl.searchParams.get("redirect") ?? "/";
  const target = redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/";
  const res = navigating ? NextResponse.redirect(new URL(target, request.url)) : new NextResponse(null, { status: 204 });
  if (code) {
    res.cookies.set("dcode", code, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 7 });
  }
  return res;
}
