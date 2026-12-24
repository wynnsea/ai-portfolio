"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
}

/**
 * Pengunjung meminta gerak dikurangi? Pengganti `useReducedMotion` dari motion yang aman untuk hydration: render pertama
 * di browser selalu `false` (sama dengan HTML dari server), lalu langsung disesuaikan. Tanpa ini, komponen yang HTML-nya
 * berbeda saat reduced motion (mis. projects-pinned.tsx) memicu error hydration.
 */
export function useReduced(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
