"use client";

/**
 * Script inline yang dijalankan browser saat HTML diparsing (sebelum paint).
 * Di client dirender sebagai type="text/plain" supaya React tidak memperingatkan tag <script>
 * dan script tidak dijalankan ulang (pola dari panduan "Preventing flash before hydration").
 * Harus Client Component: kalau dirender sebagai Server Component, versi "text/javascript" ikut terkirim
 * ke client dan React memberi error "Encountered a script tag while rendering React component".
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
