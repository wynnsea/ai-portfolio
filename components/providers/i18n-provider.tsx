"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { usePathname } from "next/navigation";
import { getDictionary, localeMeta, localePath, splitLocale, type Dictionary, type Locale } from "@/lib/i18n";

type I18nValue = {
  lang: Locale;
  t: Dictionary;
  /** Path internal → path dengan prefix bahasa aktif, mis. href("/projects/x") → "/en/projects/x" */
  href: (path: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

/**
 * Bahasa aktif untuk komponen client. Di layout [lang] diisi dari params;
 * di halaman 404 root (tanpa params) bahasa dibaca dari URL browser.
 */
export function I18nProvider({ lang, children }: { lang?: Locale; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = lang ?? splitLocale(pathname ?? "/").lang;
  const value = useMemo<I18nValue>(
    () => ({ lang: active, t: getDictionary(active), href: (path) => localePath(active, path) }),
    [active],
  );
  // Navigasi client antar bahasa tidak memuat ulang <html>, jadi atribut lang diperbarui di sini
  useEffect(() => {
    document.documentElement.lang = localeMeta[active].html;
  }, [active]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n harus dipakai di dalam <I18nProvider>");
  return value;
}
