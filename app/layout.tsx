import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/app/fonts";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";
import { defaultLocale, fmt, getDictionary } from "@/lib/i18n";
import { shareCard } from "@/lib/i18n/seo";
import "./globals.css";

const seoName = "Wayan Deva Adhisthanaya";
// Bahasa default situs; halaman per bahasa menimpanya di app/(site)/[lang]/layout.tsx
const meta = getDictionary(defaultLocale).meta;

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    // Judul tab browser cukup nama brand; halaman lain jadi "Judul | Wynnsea"
    default: site.brand,
    template: `%s | ${site.brand}`,
  },
  description: fmt(meta.description, { seoName, brand: site.brand }),
  applicationName: site.brand,
  keywords: [
    seoName,
    "Wayan Deva",
    "Wayan Adhisthanaya",
    "Wynnsea",
    "Wynnsea portfolio",
    "portfolio Wayan Deva Adhisthanaya",
    "website resmi Wayan Deva Adhisthanaya",
  ],
  authors: [{ name: seoName, url: siteUrl.toString() }],
  creator: seoName,
  publisher: site.brand,
  alternates: { canonical: "/" },
  ...shareCard({
    lang: defaultLocale,
    path: "/",
    title: `${seoName} (${site.brand}) | ${site.role}`,
    description: fmt(meta.ogDescription, { seoName, brand: site.brand }),
  }),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

// Layout root: hanya <html>, font, dan metadata. Dipakai bersama oleh website (site) dan admin.
// Elemen khas website (preloader, navbar, SEA AI) ada di app/(site)/layout.tsx.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
