"use client";

import { useSyncExternalStore } from "react";
import { ErrorContent } from "@/components/error-content";
import { fontVariables } from "@/app/fonts";
import { defaultLocale, getDictionary, localeMeta, localePath, splitLocale } from "@/lib/i18n";
import { site } from "@/lib/site";
import "./globals.css";

const noopSubscribe = () => () => {};

/**
 * Jaring terakhir: kerangka situsnya sendiri yang gagal, jadi laut 3D, navbar, dan kamus dari layout tidak ada. Halaman ini membawa
 * semuanya sendiri dan bahasanya dibaca dari alamat. Latarnya air gelap yang sama dengan preloader.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const lang = useSyncExternalStore(noopSubscribe, () => splitLocale(window.location.pathname).lang, () => defaultLocale);
  const t = getDictionary(lang);
  return (
    <html lang={localeMeta[lang].html} className={fontVariables}>
      <body>
        <title>{`${t.error.label} | ${site.brand}`}</title>
        <div data-site className="contents">
          <div aria-hidden className="abyss-water fixed inset-0" />
          <ErrorContent t={t} home={localePath(lang, "/")} onRetry={retry} />
        </div>
      </body>
    </html>
  );
}
