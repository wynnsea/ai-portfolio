"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { site } from "@/lib/site";
import type { SiteSettings } from "@/lib/public-api";
import { useI18n } from "@/components/providers/i18n-provider";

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

export const useSiteSettings = () => useContext(SiteSettingsContext);

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState(defaultSettings);
  const { lang } = useI18n();

  useEffect(() => {
    let active = true;
    // Klien Supabase (±60 KB) dimuat terpisah setelah halaman tampil, bukan di bundle awal
    import("@/lib/public-api")
      .then(({ getPublicSettings }) => getPublicSettings(lang))
      .then((result) => {
        if (active) setSettings(result);
      })
      .catch((error: unknown) => {
        console.error("Gagal memuat pengaturan portfolio dari API.", error);
      });

    return () => {
      active = false;
    };
  }, [lang]);

  return <SiteSettingsContext.Provider value={settings}>{children}</SiteSettingsContext.Provider>;
}
