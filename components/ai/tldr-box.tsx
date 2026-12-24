"use client";

import { Collapse, useLastValue } from "@/components/motion/presence";

import { useState } from "react";
import { motion } from "motion/react";
import { AiBadge, ThinkingDots } from "@/components/ai/typewriter";
import { Caustics } from "@/components/ocean/sea-fx";
import { useI18n } from "@/components/providers/i18n-provider";

/** Ringkasan artikel buatan AI (dari /api/tldr). */
export function TldrBox({ slug }: { slug: string }) {
  const [points, setPoints] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shownError = useLastValue(error);
  const { lang, t: dict } = useI18n();
  const t = dict.tldr;

  async function summarize() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/tldr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, lang }),
      });
      const data = await res.json();
      if (res.ok && data.points) {
        setPoints(data.points);
      } else {
        setError(data.error ?? t.failed);
      }
    } catch {
      setError(dict.common.connectionError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] bg-foam/[0.05] p-6 ring-1 ring-foam/10 md:p-7">
      <Caustics className="opacity-15" />
      <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.25em] text-accent">TL;DR</p>
        <AiBadge className="text-secondary" />
      </div>

      {/* Tiap bagian muncul/hilang dengan animasi tinggi + fade */}
      <Collapse open={!points} className="pt-4">
        <div className="flex flex-wrap items-center gap-4">
          <p className="text-sm text-secondary">{t.prompt}</p>
          <button
            type="button"
            onClick={summarize}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm text-white disabled:opacity-60"
          >
            {loading ? <ThinkingDots label={t.loading} /> : t.button}
          </button>
        </div>
      </Collapse>

      <Collapse open={!!error && !loading && !points} className="pt-4">
        <p className="text-sm text-secondary">{shownError}</p>
      </Collapse>

      <Collapse open={loading && !points} className="pt-6">
        <div className="space-y-3 animate-pulse" aria-busy="true" aria-label={t.preparing}>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="bead" />
              <div
                style={{ width: i === 0 ? "90%" : i === 1 ? "80%" : "65%" }}
                className="h-4 rounded-full bg-primary/15"
              />
            </div>
          ))}
        </div>
      </Collapse>

      <Collapse open={!!points} className="pt-4">
        <ul className="space-y-3">
          {(points ?? []).map((p, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.25, duration: 0.5 }}
              className="flex gap-3 text-sm leading-relaxed md:text-base"
            >
              <span aria-hidden className="bead mt-[0.45em]" />
              {p}
            </motion.li>
          ))}
        </ul>
      </Collapse>
      </div>
    </div>
  );
}
