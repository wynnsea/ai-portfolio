"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";

/**
 * Pengatur posisi scroll antar halaman.
 *
 * Lenis menyimpan posisi scroll sendiri, jadi scroll bawaan Next.js/browser saat pindah halaman
 * sering "ditarik balik" ke posisi lama (mis. buka artikel malah mendarat di footer).
 * Komponen ini mengambil alih semuanya lewat Lenis:
 * - Navigasi biasa ke halaman lain → mulai dari atas.
 * - Navigasi ke "/#section", atau membuka tautan itu dari luar → langsung ke section itu.
 * - Tombol back/forward browser & reload → kembali ke posisi terakhir di halaman itu.
 */

const STORAGE_KEY = "wynnsea-scroll-positions";
export const PREV_PATH_KEY = "wynnsea-prev-path";

function readPositions(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function savePosition(path: string, y: number) {
  try {
    const positions = readPositions();
    positions[path] = Math.max(0, Math.round(y));
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
  } catch {
    // sessionStorage diblokir: posisi tidak diingat, tidak masalah
  }
}

/** Ulangi scroll sampai target tersedia (section beranda dirender bertahap), maks ±3 detik. */
function scrollWhenReady(
  getTarget: () => number | HTMLElement | null,
  canReach: (y: number) => boolean,
  scroll: (target: number | HTMLElement) => void,
  giveUp: () => void,
) {
  let frame = 0;
  let tries = 0;
  const attempt = () => {
    const target = getTarget();
    const ready = target instanceof HTMLElement ? true : typeof target === "number" && canReach(target);
    if ((ready || tries > 180) && target !== null) {
      scroll(target);
      return;
    }
    tries++;
    if (tries > 180) return giveUp();
    frame = requestAnimationFrame(attempt);
  };
  attempt();
  return () => cancelAnimationFrame(frame);
}

/** Id section yang dituju alamat ini. Hash yang cacat (mis. "#100%") dipakai apa adanya: tidak ketemu, halaman dibuka dari atas */
function hashId() {
  const raw = window.location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/** Isi halaman ditahan (data-landing, lihat intro-provider.tsx) sampai posisinya benar */
const reveal = () => document.documentElement.removeAttribute("data-landing");

/** Tanda pengunjung mulai menggulir sendiri */
const TAKEOVER = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

/**
 * Tautan langsung ke satu section (mis. /#job-match dibuka dari WhatsApp). Halamannya masih memanjang selama dimuat (section
 * Proyek disematkan GSAP, gambar & font menyusul), jadi posisinya dicocokkan ulang setiap tingginya berubah, sampai
 * pengunjung menggulir sendiri atau empat detik berlalu.
 */
function landOn(id: string, scroll: (target: HTMLElement) => void) {
  const place = () => {
    const el = document.getElementById(id);
    if (el) scroll(el);
    // Section homepage datang sekaligus: kalau <main> sudah ada tapi sectionnya tidak, tautannya memang salah
    else if (document.querySelector("main")) reveal();
  };
  const watch = new ResizeObserver(place);
  const stop = () => {
    clearTimeout(timer);
    watch.disconnect();
    TAKEOVER.forEach((type) => window.removeEventListener(type, stop));
  };
  const timer = setTimeout(stop, 4000);
  watch.observe(document.body);
  TAKEOVER.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  return stop;
}

export function ScrollManager() {
  const pathname = usePathname();
  const lenis = useLenis();
  const isPop = useRef(false);
  // Selama pindah halaman, jangan simpan posisi (bisa menimpa posisi halaman lama dengan 0)
  const frozen = useRef(false);
  const firstRun = useRef(true);
  const prevPath = useRef<string | null>(null);

  // Browser jangan memulihkan scroll sendiri; kita yang mengatur
  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.history.scrollRestoration = previous;
    };
  }, []);

  // Catat posisi scroll halaman yang sedang dibuka
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      if (frozen.current) return;
      clearTimeout(timer);
      timer = setTimeout(() => !frozen.current && savePosition(window.location.pathname, window.scrollY), 120);
    };
    const onPop = () => {
      isPop.current = true;
      frozen.current = true;
    };
    // Klik link internal ke halaman lain: simpan posisi sekarang SEBELUM Next.js mengubah scroll
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.origin !== window.location.origin) return;
      if (link.pathname === window.location.pathname) return; // cuma pindah section di halaman yang sama
      savePosition(window.location.pathname, window.scrollY);
      frozen.current = true;
    };
    const onHide = () => savePosition(window.location.pathname, window.scrollY);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    window.addEventListener("pagehide", onHide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("popstate", onPop);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", onHide);
    };
  }, []);

  // Atur posisi setiap kali halaman berganti
  useEffect(() => {
    if (!lenis) return;

    // Halaman sebelumnya di situs ini (dipakai BackLink). Muat pertama = tidak ada halaman sebelumnya.
    try {
      if (prevPath.current) sessionStorage.setItem(PREV_PATH_KEY, prevPath.current);
      else sessionStorage.removeItem(PREV_PATH_KEY);
    } catch {}
    prevPath.current = pathname;

    // Lenis menyimpan tinggi halaman dan baru memperbaruinya 250 ms setelah berubah, sementara
    // scrollTo memotong target ke tinggi lama itu. Setelah pindah dari halaman pendek (artikel) ke
    // halaman panjang (beranda), target jadi terpotong ke dekat hero. Jadi: ukur ulang dulu.
    const canReach = (y: number) => {
      lenis.resize();
      return lenis.limit >= y - 1;
    };
    const to = (target: number | HTMLElement) => {
      lenis.resize();
      lenis.scrollTo(target, { immediate: true, force: true, offset: target instanceof HTMLElement ? -24 : 0 });
      frozen.current = false;
      reveal();
    };

    const unfreeze = () => {
      frozen.current = false;
    };
    let cancel = () => {};
    if (firstRun.current) {
      firstRun.current = false;
      // Muat pertama: dimuat ulang atau kembali dari situs lain = posisi terakhir, tautan ke section = mendarat di section itu
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const saved = nav?.type === "reload" || nav?.type === "back_forward" ? readPositions()[pathname] : undefined;
      if (saved) cancel = scrollWhenReady(() => saved, canReach, to, unfreeze);
      else if (hashId()) cancel = landOn(hashId(), to);
      unfreeze();
    } else {
      // Tunda satu frame: saat tombol back ditekan, Next.js merender halaman di dalam listener
      // popstate-nya sendiri (terdaftar lebih dulu), jadi effect ini jalan SEBELUM listener popstate
      // kita sempat menandai isPop. Setelah satu frame, tandanya pasti sudah terpasang.
      const frame = requestAnimationFrame(() => {
        if (isPop.current) {
          // Back/forward: kembali ke posisi terakhir di halaman ini
          isPop.current = false;
          const saved = readPositions()[pathname] ?? 0;
          cancel = scrollWhenReady(() => saved, canReach, to, unfreeze);
        } else if (hashId()) {
          const id = hashId();
          cancel = scrollWhenReady(() => document.getElementById(id), canReach, to, unfreeze);
        } else {
          to(0);
        }
      });
      cancel = () => cancelAnimationFrame(frame);
    }
    return () => {
      cancel();
      unfreeze();
    };
  }, [pathname, lenis]);

  return null;
}
