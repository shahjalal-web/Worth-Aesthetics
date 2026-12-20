import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartProvider } from "@/components/cart/cart-context";
import { AnalyticsLoader } from "@/components/consent/analytics-loader";
import { ConsentBanner } from "@/components/consent/consent-banner";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Footer } from "@/components/layout/footer";
import { Header, HeaderShell } from "@/components/layout/header";
import { ThemeScript } from "@/components/theme/theme-script";
import { getAnnouncements, getCart, getProducts } from "@/lib/shopify";
import { CART_COOKIE } from "@/lib/shopify/constants";
import { jsonLd, organizationJsonLd } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import "./globals.css";

// Self-hosted (Google Fonts, SIL OFL) so builds never depend on fetching fonts at build time.
const inter = localFont({
  src: [{ path: "./fonts/inter-latin-var.woff2", weight: "300 500", style: "normal" }],
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "Helvetica Neue", "Arial", "sans-serif"],
});

const montserrat = localFont({
  src: [{ path: "./fonts/montserrat-latin-var.woff2", weight: "500 600", style: "normal" }],
  variable: "--font-montserrat",
  display: "swap",
  fallback: ["system-ui", "Arial", "sans-serif"],
});

const cormorant = localFont({
  src: [{ path: "./fonts/cormorant-garamond-italic-latin-var.woff2", weight: "400 500", style: "italic" }],
  variable: "--font-cormorant",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: `${siteConfig.name} — Peptide Skincare`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: { siteName: siteConfig.name, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#141312" },
  ],
};

async function readCart() {
  const cartId = (await cookies()).get(CART_COOKIE)?.value;
  return getCart(cartId);
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Not awaited: cart streams in behind Suspense boundaries.
  const cartPromise = readCart();
  const upsellPromise = getProducts({ sortKey: "BEST_SELLING", first: 6 });
  const announcements = await getAnnouncements();

  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${inter.variable} ${montserrat.variable} ${cormorant.variable}`}
    >
      <head>
        <ThemeScript />
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(organizationJsonLd())} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-bg focus:px-4 focus:py-2 focus:text-sm"
        >
          Skip to content
        </a>
        <CartProvider cartPromise={cartPromise}>
          <AnnouncementBar
            messages={announcements.length ? announcements : [...siteConfig.announcements]}
          />
          <Suspense fallback={<HeaderShell />}>
            <Header />
          </Suspense>
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <CartDrawer upsellPromise={upsellPromise} />
        </CartProvider>
        <ConsentBanner />
        <Suspense fallback={null}>
          <AnalyticsLoader />
        </Suspense>
      </body>
    </html>
  );
}
