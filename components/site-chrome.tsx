import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { IntroProvider, introScript } from "@/components/providers/intro-provider";
import { Navbar } from "@/components/navbar";
import { ChatLauncher } from "@/components/chat-launcher";
import { InlineScript } from "@/components/inline-script";
import { CommandPalette } from "@/components/ai/command-palette";
import { VisitTracker } from "@/components/visit-tracker";
import { WaterCursor } from "@/components/water-cursor";
import { MusicEngine } from "@/components/music/music-engine";
import { buildSearchIndex } from "@/lib/ai/search-index";
import { SiteSettingsProvider } from "@/components/providers/site-settings-provider";
import { I18nProvider } from "@/components/providers/i18n-provider";
import type { Locale } from "@/lib/i18n/config";

/**
 * Semua elemen khas website portfolio: preloader, smooth scroll, navbar, SEA AI, dan pencarian.
 * Dipakai oleh layout (site)/[lang] dan halaman 404. Halaman admin tidak memakai ini.
 * `lang` kosong (halaman 404 root) = bahasa dibaca dari URL di browser.
 */
export function SiteChrome({ children, lang }: { children: React.ReactNode; lang?: Locale }) {
  return (
    <I18nProvider lang={lang}>
    <SiteSettingsProvider>
      {/* data-site: penanda tipografi website publik (lihat globals.css); `contents` = tanpa kotak layout */}
      <div data-site className="contents">
        {/* Set status intro di <html> sebelum preloader dirender (kunci scroll / lewati preloader) */}
        <InlineScript html={introScript} />
        {/* <html lang> ada di root layout (dipakai bersama admin), jadi disetel ulang sesuai bahasa halaman */}
        {lang && <InlineScript html={`document.documentElement.lang=${JSON.stringify(lang)}`} />}
        <SmoothScroll>
          <IntroProvider>
            <Navbar />
            {children}
            <ChatLauncher />
            <CommandPalette items={buildSearchIndex([], [], lang)} />
            <VisitTracker />
            <WaterCursor />
            <MusicEngine />
          </IntroProvider>
        </SmoothScroll>
      </div>
    </SiteSettingsProvider>
    </I18nProvider>
  );
}
