"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import { InlineScript } from "@/components/inline-script";
import { Preloader } from "@/components/preloader";
import { isHomePath, locales } from "@/lib/i18n/config";

/*
 * Adegan pembuka (preloader.tsx) hanya untuk yang mendarat di homepage, sekali per sesi. Tidak diputar di halaman lain, saat
 * tautannya menuju satu section (/#job-match), atau saat pengunjung meminta gerak dikurangi.
 */

const SEEN_KEY = "intro-seen";

/*
 * Diputuskan sebelum cat pertama, jadi tidak ada yang berkedip:
 * - data-intro="playing" = adegan pembuka diputar. Kalau skrip halamannya belum juga jalan setelah 8 detik (koneksi lambat atau
 *   gagal dimuat), preloadernya dilepas supaya isi halaman tetap bisa dibaca
 * - data-landing = tautan ke satu section; isi halaman baru terlihat setelah sampai di sana (scroll-manager.tsx)
 */
const introScript = (enabled: boolean) =>
  `(function(){var h=document.documentElement,a="data-intro",m="skip";try{if(/^\\/(?:${locales.join("|")})?\\/?$/.test(location.pathname)){if(location.hash.length>1)h.setAttribute("data-landing","");else if(${enabled}&&sessionStorage.getItem("${SEEN_KEY}")!=="1"&&!matchMedia("(prefers-reduced-motion: reduce)").matches)m="playing"}}catch(e){}h.setAttribute(a,m);if(m==="playing")setTimeout(function(){if(!window.__introLive&&h.getAttribute(a)===m)h.setAttribute(a,"skip")},8000)})()`;

/** Dipasang paling atas di SiteChrome */
export function IntroScript({ enabled }: { enabled: boolean }) {
  return <InlineScript html={introScript(enabled)} />;
}

declare global {
  interface Window {
    /** Preloader sudah diambil alih React */
    __introLive?: boolean;
  }
}

/** Keputusan introScript, dibaca sekali: atributnya sendiri berubah selama adegannya berjalan */
let plays: boolean | null = null;
const readPlays = () => (plays ??= document.documentElement.dataset.intro === "playing");
const noopSubscribe = () => () => {};

const IntroContext = createContext({ done: false });

/** `done` = hero boleh masuk (adegan pembuka tidak diputar, atau kameranya sudah sampai di permukaan) */
export const useIntro = () => useContext(IntroContext);

export function IntroProvider({
  enabled,
  children,
}: {
  /** Saklar "Animasi intro" di pengaturan admin */
  enabled: boolean;
  children: React.ReactNode;
}) {
  const home = isHomePath(usePathname() ?? "/");
  // Pindah halaman ke homepage tidak memutarnya: di sana kamera lautnya sendiri yang berenang naik
  const [landed] = useState(home);
  const chosen = useSyncExternalStore(noopSubscribe, readPlays, () => true);
  const [stage, setStage] = useState<"playing" | "arrived" | "over">("playing");
  const on = enabled && landed && chosen;
  const done = !on || stage !== "playing";
  const lenis = useLenis();

  const arrive = useCallback(() => setStage("arrived"), []);
  // Ditandai setelah selesai: kalau halaman dimuat ulang di tengah jalan, adegannya diputar lagi dari awal
  const finish = useCallback(() => {
    plays = false;
    setStage("over");
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
  }, []);

  useEffect(() => {
    // Render pertama masih mengikuti HTML dari server, yang belum tahu keputusan introScript
    if (!done && !readPlays()) return;
    window.__introLive = true;
    document.documentElement.setAttribute("data-intro", done ? "done" : "playing");
    if (done) lenis?.start();
    else {
      window.scrollTo(0, 0);
      lenis?.stop();
    }
  }, [done, lenis]);

  return (
    <IntroContext.Provider value={{ done }}>
      {on && stage !== "over" && <Preloader onArrive={arrive} onOver={finish} />}
      {children}
    </IntroContext.Provider>
  );
}
