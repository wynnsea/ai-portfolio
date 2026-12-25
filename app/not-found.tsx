import type { Metadata, Viewport } from "next";
import { IdleLoops } from "@/components/motion/idle-loops";
import { Parallax } from "@/components/motion/parallax";
import { NotFoundContent } from "@/components/not-found-content";
import { BOTTOM_Y } from "@/components/ocean/dive";
import { Bubbles } from "@/components/ocean/sea-fx";
import { SiteChrome } from "@/components/site-chrome";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { seaThemeColor } from "@/lib/site";

export const metadata: Metadata = {
  title: getDictionary(defaultLocale).meta.notFoundTitle,
};
export const viewport: Viewport = { themeColor: seaThemeColor.night };

/** Halaman yang tenggelam: kamera laut langsung berada di dasar palung, di depan lentera batu */
export default function NotFound() {
  return (
    <SiteChrome diveStart={BOTTOM_Y}>
      <main className="sea-ink relative flex min-h-svh items-center overflow-hidden pb-24 pt-32">
        <Bubbles height="110vh" />
        {/* Kanji 迷 ("tersesat") di latar belakang */}
        <Parallax
          offset={120}
          className="text-outline pointer-events-none absolute -right-[6vw] top-[8%] select-none font-jp text-[60vw] leading-none md:text-[42vw]"
        >
          <span aria-hidden>迷</span>
        </Parallax>

        <div className="relative mx-auto w-full max-w-7xl px-6 lg:pl-24">
          <NotFoundContent />
        </div>
      </main>
      <IdleLoops />
    </SiteChrome>
  );
}
