import type { NextConfig } from "next";

// Foto & cover yang diunggah lewat admin disimpan di Supabase Storage (bucket "media").
// next/image hanya mau memuat gambar luar dari alamat yang didaftarkan di sini.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");

const isDev = process.env.NODE_ENV !== "production";
const supabaseWs = supabaseUrl?.replace(/^http/, "ws") ?? "";
const turnstile = "https://challenges.cloudflare.com";
// Admin → Shop shows template screenshots that live on the shop domain (e.g. /templates/a.webp)
const shopUrl = (process.env.NEXT_PUBLIC_SHOP_URL || "https://templates.wynnsea.my.id").replace(/\/+$/, "");

// CSP tanpa nonce: nonce butuh render dinamis dan tidak cocok dengan Partial Prerendering
// (lihat node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md),
// jadi script inline Next.js tetap diizinkan lewat 'unsafe-inline'.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${turnstile}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabaseUrl ?? ""} ${shopUrl}`,
  "font-src 'self' data:",
  `connect-src 'self' ${supabaseUrl ?? ""} ${supabaseWs} ${turnstile}${isDev ? " ws: http://localhost:*" : ""}`,
  `frame-src ${turnstile}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  images: {
    // Hanya WebP: AVIF lebih kecil, tapi waktu buka di browser 1,2–2× lebih lama (terasa saat gambar masuk layar)
    formats: ["image/webp"],
    // Bawaan Next + 512: tanpa itu foto selebar ±400 px dikirim 640 px
    imageSizes: [32, 48, 64, 96, 128, 256, 384, 512],
    minimumCacheTTL: 2678400, // 31 hari untuk hasil optimasi /_next/image
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/media/**`)] : [],
  },
  async headers() {
    const assetCacheHeaders = [
      { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
    ];
    return [
      { source: "/:path*", headers: securityHeaders },
      ...(!isDev
        ? [
            // Hanya file gambar statis (bukan halaman HTML /activities atau /activities/[slug])
            {
              source: "/:folder(images|activities|certifications|brand|cursors)/:file(.+\\.(?:avif|webp|jpg|jpeg|png|gif|svg|ico))",
              headers: assetCacheHeaders,
            },
          ]
        : []),
    ];
  },
  // Sembunyikan logo/indikator Next.js di pojok kiri bawah saat development
  devIndicators: false,
  // Panel admin di subdomain: saat development dibuka lewat http://admin.localhost:3000
  allowedDevOrigins: ["admin.localhost"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
