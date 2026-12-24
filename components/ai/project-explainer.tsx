"use client";

import { Collapse, Swap } from "@/components/motion/presence";

import { useState } from "react";
import type { ExplainLevel } from "@/lib/ai/types";
import { AiBadge, ThinkingDots, Typewriter } from "@/components/ai/typewriter";
import { Caustics } from "@/components/ocean/sea-fx";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";

const LEVEL_IDS: ExplainLevel[] = ["recruiter", "engineer", "awam"];

/** AI menjelaskan ulang project sesuai siapa yang baca (dari /api/explain). */
export function ProjectExplainer({ slug }: { slug: string }) {
  const [active, setActive] = useState<ExplainLevel | null>(null);
  // Penjelasan yang sudah dibuat disimpan per level
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { lang, t: dict } = useI18n();
  const t = dict.explain;
  const levels = LEVEL_IDS.map((id) => ({ id, label: t.levels[id] }));

  async function choose(level: ExplainLevel) {
    setActive(level);
    setError(null);
    if (texts[level]) return;
    setLoading(true);
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, level, lang }),
      });
      const data = await res.json();
      if (res.ok && data.text) {
        setTexts((prev) => ({ ...prev, [level]: data.text }));
      } else {
        // Jangan disimpan ke cache supaya bisa dicoba lagi
        setError(data.error ?? t.failed);
      }
    } catch {
      setError(dict.common.connectionError);
    } finally {
      setLoading(false);
    }
  }

  const text = active ? texts[active] : undefined;

  return (
    <div className="sea-glass relative overflow-hidden rounded-[2rem] p-6 md:rounded-[2.5rem] md:p-9">
      <Caustics className="opacity-15" />
      <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base font-medium md:text-lg">{t.prompt}</p>
        <AiBadge className="text-secondary" />
      </div>
      <div role="tablist" aria-label={t.tablist} className="mt-5 flex flex-wrap gap-2">
        {levels.map((l) => (
          <button
            key={l.id}
            type="button"
            role="tab"
            aria-selected={active === l.id}
            onClick={() => choose(l.id)}
            disabled={loading}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              active === l.id ? "border-primary bg-primary text-white" : "border-line bg-white hover:border-primary"
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>
      {/* Panel penjelasan membuka halus; isinya berganti (memuat → teks) dengan fade silang */}
      <Collapse open={!!active} className="pt-6">
        <div aria-live="polite" className="min-h-16 border-t border-line pt-6 text-base leading-relaxed md:text-lg">
          <Swap id={loading && !text ? "loading" : text ? `text-${active}` : error ? "error" : "empty"}>
          {loading && !text ? (
            <div className="space-y-3 animate-pulse" aria-busy="true" aria-label={t.preparing}>
              <div className="flex items-center gap-2 text-xs text-secondary">
                <ThinkingDots label={t.preparing} />
                <span>{fmt(t.preparingStyle, { style: (levels.find((l) => l.id === active)?.label ?? "").toLowerCase() })}</span>
              </div>
              <div className="h-4 w-full rounded-full bg-primary/10" />
              <div className="h-4 w-5/6 rounded-full bg-primary/10" />
              <div className="h-4 w-3/4 rounded-full bg-primary/10" />
            </div>
          ) : text ? (
            <Typewriter key={active} text={text} />
          ) : error ? (
            <p className="text-sm text-secondary">{error}</p>
          ) : null}
          </Swap>
        </div>
      </Collapse>
      </div>
    </div>
  );
}
