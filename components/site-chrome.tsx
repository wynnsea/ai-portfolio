import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { IntroProvider, introScript } from "@/components/providers/intro-provider";
import { seaModeScript } from "@/components/ocean/sea-mode";
import { SeaBackdrop } from "@/components/ocean/sea-backdrop";
import { Navbar } from "@/components/navbar";
import { ChatLauncher } from "@/components/chat-launcher";
import { InlineScript } from "@/components/inline-script";
import { CommandPalette } from "@/components/ai/command-palette";
import { VisitTracker } from "@/components/visit-tracker";
import { IdleLoops } from "@/components/motion/idle-loops";
import { WaterCursor } from "@/components/water-cursor";
import { MusicEngine } from "@/components/music/music-engine";
import { buildSearchIndex } from "@/lib/ai/search-index";
import { SiteSettingsProvider } from "@/components/providers/site-settings-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
import type { Locale } from "@/lib/i18n/config";

/**
 * Semua elemen khas website portfolio: laut 3D, preloader, smooth scroll, navbar, SEA AI, dan pencarian.
 * Dipakai oleh layout (site)/[lang] dan halaman 404. Halaman admin tidak memakai ini.
 * `lang` kosong (halaman 404 root) = bahasa dibaca dari URL di browser.
 * `diveStart` = kedalaman awal laut (y); kosong = mengikuti jenis halaman.
 */
export function SiteChrome({ children, lang, diveStart }: { children: React.ReactNode; lang?: Locale; diveStart?: number }) {
  return (
    <I18nProvider lang={lang}>
    <SiteSettingsProvider>
      {/* data-site: penanda tipografi website publik (lihat globals.css); `contents` = tanpa kotak layout */}
      <div data-site className="contents">
        {/* Set status intro di <html> sebelum preloader dirender (kunci scroll / lewati preloader) */}
        <InlineScript html={introScript} />
        {/* Mode laut (malam/siang) dipasang sebelum paint supaya warna laut & preloader tidak berkedip */}
        <InlineScript html={seaModeScript} />
        {/* <html lang> ada di root layout (dipakai bersama admin), jadi disetel ulang sesuai bahasa halaman */}
        {lang && <InlineScript html={`document.documentElement.lang=${JSON.stringify(lang)}`} />}
        <SmoothScroll>
          <IntroProvider>
            <SeaBackdrop start={diveStart} />
            <Navbar />
            {children}
            <ChatLauncher />
            <CommandPalette items={buildSearchIndex([], [], lang)} />
            <VisitTracker />
            <IdleLoops />
            <WaterCursor />
            <MusicEngine />
          </IntroProvider>
        </SmoothScroll>
      </div>
    </SiteSettingsProvider>
    </I18nProvider>
  );
}
