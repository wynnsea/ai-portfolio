"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { site } from "@/lib/site";
import type { SiteSettings } from "@/lib/public-api";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Locale } from "@/lib/i18n/config";

const defaultSettings: SiteSettings = {
  brand: site.brand,
  name: site.name,
  nameJp: site.nameJp,
  role: site.role,
  description: site.description,
  location: site.location,
  email: site.email,
  photoUrl: site.photo,
  cvUrl: site.cv || null,
  availability: site.availability,
  socials: [...site.socials],
  features: { chatbot: true, preloader: true },
};

const SiteSettingsContext = createContext<SiteSettings>(defaultSettings);
// Cache per bahasa supaya pindah halaman tidak memicu import/fetch Supabase berulang
const settingsCache = new Map<Locale, SiteSettings>();

export const useSiteSettings = () => useContext(SiteSettingsContext);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useI18n();
  const [loaded, setLoaded] = useState<{ lang: Locale; data: SiteSettings } | null>(() => {
    const cached = settingsCache.get(lang);
    return cached ? { lang, data: cached } : null;
  });

  useEffect(() => {
    if (settingsCache.has(lang)) return;
    let active = true;
    const load = () => {
      if (!active) return;
      import("@/lib/public-api")
        .then(({ getPublicSettings }) => getPublicSettings(lang))
        .then((result) => {
          settingsCache.set(lang, result);
          if (active) setLoaded({ lang, data: result });
        })
        .catch((error: unknown) => {
          console.error("Gagal memuat pengaturan portfolio dari API.", error);
        });
    };
    // Klien Supabase (±60 KB) dimuat terpisah saat browser senggang, jadi tidak berebut dengan animasi pembuka
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 3000 });
    else setTimeout(load, 1500);

    return () => {
      active = false;
    };
  }, [lang]);

  const settings = settingsCache.get(lang) ?? (loaded?.lang === lang ? loaded.data : defaultSettings);

  return <SiteSettingsContext.Provider value={settings}>{children}</SiteSettingsContext.Provider>;
}
