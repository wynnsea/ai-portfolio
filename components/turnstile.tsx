"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

// Widget Cloudflare Turnstile (pengganti CAPTCHA). Tidak dirender kalau site key belum diisi.
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Gagal memuat Turnstile"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export type TurnstileHandle = { reset: () => void };

export const Turnstile = forwardRef<TurnstileHandle, { onToken: (token: string | null) => void }>(
  function Turnstile({ onToken }, ref) {
    const containerRef = useRef<HTMLDivElement>(null);
    const widgetId = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);

    useEffect(() => {
      onTokenRef.current = onToken;
    });

    useImperativeHandle(ref, () => ({
      reset: () => {
        onTokenRef.current(null);
        if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!TURNSTILE_SITE_KEY || !container) return;
      let cancelled = false;

      const load = () =>
        loadScript()
          .then(() => {
            if (cancelled || !window.turnstile) return;
            widgetId.current = window.turnstile.render(container, {
              sitekey: TURNSTILE_SITE_KEY,
              theme: "dark",
              callback: (token: string) => onTokenRef.current(token),
              "expired-callback": () => onTokenRef.current(null),
              "error-callback": () => onTokenRef.current(null),
            });
          })
          .catch(() => onTokenRef.current(null));

      // Skrip pihak ketiga ini berat, jadi baru dimuat saat formulirnya tinggal sekitar dua layar lagi
      const near = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          near.disconnect();
          load();
        },
        { rootMargin: "200% 0px" },
      );
      near.observe(container);

      return () => {
        cancelled = true;
        near.disconnect();
        if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      };
    }, []);

    if (!TURNSTILE_SITE_KEY) return null;
    return <div ref={containerRef} className="min-h-[65px]" />;
  },
);
