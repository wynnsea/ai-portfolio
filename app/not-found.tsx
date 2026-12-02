import type { Metadata } from "next";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { NotFoundActions, NotFoundText } from "@/components/not-found-actions";
import { SiteChrome } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

export default function NotFound() {
  return (
    <SiteChrome>
    <main className="relative flex min-h-svh items-center overflow-hidden bg-white pb-24 pt-32">
      {/* Kanji 迷 ("tersesat") di latar belakang */}
      <Parallax
        offset={120}
        className="text-outline pointer-events-none absolute -right-[6vw] top-[8%] select-none font-jp text-[60vw] leading-none md:text-[42vw]"
      >
        <span aria-hidden>迷</span>
      </Parallax>

      {/* Ombak di bagian bawah */}
      <svg aria-hidden viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full md:h-56">
        <path d="M0 120 C 240 70, 480 170, 720 120 S 1200 70, 1440 120 L1440 220 L0 220 Z" className="fill-accent/25" />
        <path d="M0 160 C 300 120, 560 210, 860 160 S 1260 120, 1440 160 L1440 220 L0 220 Z" className="fill-accent/40" />
      </svg>

      <div className="relative mx-auto w-full max-w-7xl px-6 lg:pl-24">
        <NotFoundText />
        <Reveal delay={0.3}>
          <NotFoundActions />
        </Reveal>
      </div>
    </main>
    </SiteChrome>
  );
}
