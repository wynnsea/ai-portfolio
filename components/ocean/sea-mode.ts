"use client";

import { useSyncExternalStore } from "react";
import { seaThemeColor } from "@/lib/site";

/*
 * Mode laut homepage: "night" (default) atau "day".
 * Disimpan di <html data-sea> supaya CSS (varian `night:`) dan shader laut membaca sumber yang sama,
 * dan di localStorage supaya pilihan pengunjung bertahan antar kunjungan.
 */

export type SeaMode = "night" | "day";

const STORAGE_KEY = "sea-mode";
const EVENT = "sea-mode:change";

// Dijalankan di <head> sebelum paint pertama, jadi warna hero & preloader tidak berkedip
export const seaModeScript = `(function(){var m="night";try{if(localStorage.getItem("${STORAGE_KEY}")==="day")m="day"}catch(e){}document.documentElement.setAttribute("data-sea",m);var t=document.querySelector('meta[name="theme-color"]');if(t&&m==="day")t.content="${seaThemeColor.day}"})()`;

function read(): SeaMode {
  return document.documentElement.dataset.sea === "day" ? "day" : "night";
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function setSeaMode(mode: SeaMode) {
  document.documentElement.dataset.sea = mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", seaThemeColor[mode]);
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

/** Mode saat ini. Server selalu "night" (sama dengan default script di <head>). */
export function useSeaMode(): SeaMode {
  return useSyncExternalStore(subscribe, read, () => "night");
}
