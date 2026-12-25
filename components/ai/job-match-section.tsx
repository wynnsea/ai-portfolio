"use client";

import { useRef, useState } from "react";
import { useLenis } from "lenis/react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check, ClipboardPaste, Loader2, Sparkles, TriangleAlert, X } from "lucide-react";
import type { JobMatchResult } from "@/lib/ai/types";
import { SAMPLE_JOBS } from "@/lib/ai/samples";
import { Caustics } from "@/components/ocean/sea-fx";
import { SCORE_CENTER, Sonar, type SonarHandle } from "@/components/ai/sonar";
import { Swap } from "@/components/motion/presence";
import { useReduced } from "@/components/motion/use-reduced";
import { Reveal } from "@/components/motion/reveal";
import { SampleJobPicker } from "@/components/ai/sample-job-picker";
import { Typewriter } from "@/components/ai/typewriter";
import { JobMatchHeader } from "@/components/section-headers";
import { useI18n } from "@/components/providers/i18n-provider";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { fmt, fmtCount } from "@/lib/i18n/format";
import type { Dictionary } from "@/lib/i18n";

type JmText = Dictionary["jobMatch"];

const ease = [0.16, 1, 0.3, 1] as const;

// Analisis Gemini butuh sekitar 3–6 detik, jadi tiap langkah (t.steps, 4 langkah) tampil 1,5 detik
const STEP_COUNT = 4;
const STEP_MS = 1500;
const MAX_CHARS = 6000; // sama dengan batas di /api/job-match

// Contoh yang langsung tampil sebagai tombol cepat (sisanya lewat "Contoh lain")
const QUICK_SAMPLE_IDS = ["junior-ai", "fullstack-ai", "senior-ml", "perawat"];

function verdict(score: number, t: JmText): string {
  if (score >= 75) return t.verdictHigh;
  if (score >= 50) return t.verdictMid;
  return t.verdictLow;
}

function ScoreRing({ score, label }: { score: number; label: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90">
        <defs>
          <linearGradient id="jm-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="var(--color-accent)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeOpacity="0.12" strokeWidth="7" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#jm-ring)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 100) }}
          transition={{ duration: 1.4, ease }}
        />
      </svg>
      {/* Titik merah dari sonar kini menandai ujung skor */}
      <motion.span aria-hidden className="absolute inset-0" initial={{ rotate: 0 }} animate={{ rotate: score * 3.6 }} transition={{ duration: 1.4, ease }}>
        <span className="absolute left-1/2 top-[9.6px] size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-buoy shadow-[0_0_14px_2px_var(--color-buoy)]" />
      </motion.span>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-4xl font-[250] tracking-tight">
            {score}
            <span className="text-xl text-white/70">%</span>
          </p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/70">{label}</p>
        </div>
      </div>
    </div>
  );
}

/** Pengganti ScoreRing saat lowongan tidak dinilai (data kurang / beda bidang): skor sengaja tidak ditampilkan. */
function UnsureRing({ label }: { label: string }) {
  return (
    <div className="grid size-36 shrink-0 place-items-center rounded-full border-[7px] border-dashed border-white/15 text-center">
      <div>
        <p className="text-4xl font-[250] tracking-tight">?</p>
        <p className="text-[10px] uppercase tracking-[0.2em] text-white/70">{label}</p>
      </div>
    </div>
  );
}

/** Pratinjau samar bentuk hasil, tampil sebelum ada analisis. */
/** Tampilan sebelum ada analisis: cukup ikon + ajakan, tanpa kerangka (skeleton) hasil. */
function IdlePreview({ t }: { t: JmText }) {
  return (
    <motion.div
      key="idle"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="grid h-full min-h-105 place-items-center p-6 text-center"
    >
      <div className="max-w-xs">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
          <Sparkles className="size-5 text-accent" />
        </span>
        <p className="mt-4 text-lg font-light">{t.idleTitle}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/70">{t.idleBody}</p>
      </div>
    </motion.div>
  );
}

/** Recruiter menempel deskripsi lowongan, Gemini mengekstrak syaratnya, skor dihitung dari profil skill. */
export function JobMatchSection() {
  const [jd, setJd] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<JobMatchResult | null>(null);
  const [error, setError] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Jumlah syarat cocok; terisi begitu jawaban datang, saat titik merah sedang dimunculkan
  const [found, setFound] = useState(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const sonarRef = useRef<SonarHandle>(null);
  const lenis = useLenis();
  const { lang, t: dict, href } = useI18n();
  const t = dict.jobMatch;
  const ownerName = useSiteSettings().name;
  const steps = t.steps;
  const quickSamples = SAMPLE_JOBS[lang].filter((job) => QUICK_SAMPLE_IDS.includes(job.id));
  const howItWorks = t.howItWorks.map((item, i) => ({ ...item, no: String(i + 1).padStart(2, "0") }));

  // Rincian (skill cocok, gap, project) hanya untuk lowongan yang dinilai: sebidang dan datanya cukup
  const judged = !!result && !result.outOfField && !result.lowConfidence;
  // Hasil "keluar" dari titik merah hanya kalau memang ada yang ketemu
  const reduced = useReduced();
  const fromDot = !reduced && judged && result.matched.length > 0;
  const canAnalyze = jd.trim().length >= 20 && status !== "loading";

  async function analyze() {
    if (!canAnalyze) return;
    setStatus("loading");
    setStep(0);
    setFound(0);
    setError("");
    // Layar sempit: panel hasil ada di bawah input, jadi bawa pengunjung ke sana
    if (resultRef.current && !window.matchMedia("(min-width: 1024px)").matches) {
      // Posisi dihitung manual (bukan target elemen) supaya jaraknya pas di bawah navbar
      const y = window.scrollY + resultRef.current.getBoundingClientRect().top - 88;
      lenis?.scrollTo(y, { duration: 1.1 });
    }
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEP_COUNT - 1)), STEP_MS);
    try {
      const res = await fetch("/api/job-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jd, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t.failed);
        setStatus("error");
        return;
      }
      // Titik merah per syarat yang cocok, lalu zoom ke titik terakhir (lihat sonar.tsx). Tidak ada yang cocok = tanpa titik
      const matched: string[] = data.outOfField || data.lowConfidence ? [] : data.matched;
      setFound(matched.length);
      // Label titik cukup nama pendeknya ("RAG", bukan "RAG (Retrieval-…)"); rinciannya ada di hasil
      await sonarRef.current?.reveal(matched.map((label) => label.replace(/\s*[（(].*$/, "")));
      setResult(data);
      setStatus("done");
    } catch {
      // Jaringan putus: pesan bawaan browser ("Failed to fetch") tidak ditampilkan
      setError(dict.common.connectionError);
      setStatus("error");
    } finally {
      clearInterval(timer);
    }
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setJd(text.slice(0, MAX_CHARS));
        setPickedId(null);
      }
    } catch {
      // Izin clipboard ditolak / tidak didukung: pengguna tetap bisa Ctrl+V manual
    }
  }

  return (
    <section id="job-match" className="sea-ink relative overflow-hidden py-28 md:py-40">
      {/* Kanji 適合 ("cocok") di latar */}
      <span
        aria-hidden
        className="text-outline pointer-events-none absolute -right-[6vw] top-[6%] select-none font-jp text-[34vw] leading-none md:text-[22vw]"
      >
        適合
      </span>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <JobMatchHeader
          label={t.label}
          left={t.left}
          right={t.right}
          description={t.description}
        />

        {/* Cara kerja: tiga pelampung yang dihubungkan satu arus */}
        <Reveal delay={0.15}>
          <ol className="relative mt-16 grid gap-10 sm:grid-cols-3 sm:gap-6">
            <svg aria-hidden viewBox="0 0 900 60" preserveAspectRatio="none" className="absolute inset-x-[10%] top-2 hidden h-12 w-[80%] text-accent/40 sm:block">
              <path d="M0 30 C 75 0, 150 60, 225 30 S 375 0, 450 30 S 600 60, 675 30 S 825 0, 900 30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="6 8" vectorEffect="non-scaling-stroke" />
            </svg>
            {howItWorks.map((item, i) => (
              <li key={item.no} className="relative flex flex-col items-center text-center">
                <span
                  className="sea-float grid size-16 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_28%,rgb(167_216_242/0.4),rgb(8_24_38/0.9)_68%)] font-jp text-sm text-foam shadow-[0_0_30px_-6px_rgba(167,216,242,0.5)] ring-1 ring-foam/25"
                  style={{ animationDelay: `${-i * 2}s` }}
                >
                  {item.no}
                </span>
                <p className="mt-5 text-base font-medium tracking-tight">{item.title}</p>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-secondary">{item.desc}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Meja kerja: input kiri, hasil kanan */}
        <Reveal delay={0.2}>
          <div className="sea-glass mt-14 grid overflow-hidden rounded-[2.5rem] p-2 lg:grid-cols-12">
            {/* Input */}
            <div className="flex flex-col p-4 sm:p-6 lg:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="jd" className="text-xs uppercase tracking-[0.2em] text-secondary">
                  {t.inputLabel}
                </label>
                <div className="flex items-center gap-1">
                  {jd ? (
                    <button
                      type="button"
                      onClick={() => {
                        setJd("");
                        setPickedId(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-secondary transition-colors hover:bg-white hover:text-primary"
                    >
                      <X className="size-3.5" /> {t.clear}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={pasteFromClipboard}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-secondary transition-colors hover:bg-white hover:text-primary"
                    >
                      <ClipboardPaste className="size-3.5" /> {t.paste}
                    </button>
                  )}
                </div>
              </div>

              <div className="relative mt-3 flex-1 rounded-2xl bg-white ring-1 ring-line transition-shadow focus-within:shadow-[0_12px_30px_-18px_rgba(42,86,119,0.6)] focus-within:ring-2 focus-within:ring-primary/30">
                <textarea
                  id="jd"
                  data-lenis-prevent
                  value={jd}
                  onChange={(e) => {
                    setJd(e.target.value);
                    setPickedId(null);
                  }}
                  onKeyDown={(e) => {
                    // Ctrl/⌘ + Enter = langsung cek
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void analyze();
                    }
                  }}
                  maxLength={MAX_CHARS}
                  placeholder={t.placeholder}
                  rows={10}
                  className="block h-full min-h-60 w-full resize-none rounded-2xl bg-transparent p-4 pb-9 text-sm leading-relaxed outline-none placeholder:text-secondary/50"
                />
                <span className="pointer-events-none absolute bottom-3 right-4 text-[10px] tabular-nums text-secondary">
                  {jd.length.toLocaleString(lang)} / {MAX_CHARS.toLocaleString(lang)}
                </span>
              </div>

              {/* Contoh cepat */}
              <div className="mt-4">
                <p className="text-[10px] uppercase tracking-[0.2em] text-secondary">{t.tryExample}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {quickSamples.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setJd(job.text);
                        setPickedId(job.id);
                      }}
                      title={job.hint}
                      className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                        pickedId === job.id
                          ? "bg-primary text-white"
                          : "bg-white text-secondary ring-1 ring-line hover:text-primary hover:ring-primary/40"
                      }`}
                    >
                      {job.title}
                    </button>
                  ))}
                  <SampleJobPicker
                    onPick={(job) => {
                      setJd(job.text);
                      setPickedId(job.id);
                    }}
                    className="rounded-full px-3 py-1.5 text-xs text-secondary underline-offset-4 hover:text-primary hover:underline"
                  >
                    {t.moreExamples}
                  </SampleJobPicker>
                </div>
              </div>

              <button
                type="button"
                onClick={analyze}
                disabled={!canAnalyze}
                className="sea-keep group mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-br from-primary to-[#1d4260] text-sm font-medium text-white shadow-[0_14px_30px_-14px_rgba(29,66,96,0.9)] transition-[filter,transform,opacity] hover:brightness-110 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-35 disabled:shadow-none"
              >
                {status === "loading" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> {t.analyzing}
                  </>
                ) : (
                  <>
                    {t.check}
                    <ArrowRight className="size-4 transition-transform duration-500 ease-expo group-hover:translate-x-1" />
                  </>
                )}
              </button>
              <p className="mt-3 text-center text-[11px] text-secondary">
                {t.hint}
              </p>
            </div>

            {/* Hasil */}
            <div ref={resultRef} className="sea-keep relative overflow-hidden rounded-[2.1rem] sonar-screen p-5 text-white ring-1 ring-white/10 sm:p-8 lg:col-span-7">
              {/* Layar sonar: menyapu saat mencari, titik merah saat ketemu, lalu zoom ke hasil */}
              <Sonar ref={sonarRef} state={status === "loading" ? "scan" : status === "idle" ? "idle" : "rest"} />
              <Caustics className={`transition-opacity duration-700 ${status === "idle" ? "opacity-20" : "opacity-10"}`} />

              <div className="relative h-full" aria-live="polite">
                <AnimatePresence mode="wait">
                  {status === "idle" && <IdlePreview t={t} />}

                  {status === "loading" && (
                    <motion.div
                      key="loading"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="flex h-full min-h-105 flex-col justify-between"
                    >
                      <Swap id={found ? "found" : "scan"}>
                        <p className="flex items-center gap-2.5 text-xs uppercase tracking-[0.2em] text-white/80">
                          <span
                            aria-hidden
                            className={`size-2 rounded-full ${found ? "bg-buoy shadow-[0_0_12px_2px_var(--color-buoy)]" : "animate-pulse bg-accent"}`}
                          />
                          {found ? fmtCount(t.found, found) : t.working}
                        </p>
                      </Swap>
                      {/* Langkah yang sedang berjalan cukup satu baris, supaya layar sonar tetap terlihat */}
                      <motion.div animate={{ opacity: found ? 0 : 1 }} transition={{ duration: 0.3 }}>
                        <Swap id={String(step)}>
                          <p className="flex items-baseline gap-3 text-sm md:text-base">
                            <span className="font-sans text-xs tabular-nums text-white/70">
                              {step + 1}/{STEP_COUNT}
                            </span>
                            {steps[step]}
                          </p>
                        </Swap>
                        <div aria-hidden className="mt-4 flex gap-1.5">
                          {steps.map((label, i) => (
                            <span key={label} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                              <motion.span
                                className="block h-full origin-left rounded-full bg-accent"
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: i <= step ? 1 : 0 }}
                                // Langkah terakhir menunggu jawaban, jadi terisi lebih pelan
                                transition={{ duration: i === STEP_COUNT - 1 ? 5 : STEP_MS / 1000, ease: "easeOut" }}
                              />
                            </span>
                          ))}
                        </div>
                      </motion.div>
                    </motion.div>
                  )}

                  {status === "error" && (
                    <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid min-h-105 place-items-center text-center">
                      <div className="max-w-sm">
                        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                          <TriangleAlert className="size-5 text-accent" />
                        </span>
                        <p className="mt-4 text-sm leading-relaxed text-white/80">{error}</p>
                        <button type="button" onClick={analyze} className="mt-5 rounded-full bg-white px-4 py-2 text-xs font-medium text-primary">
                          {t.retry}
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {status === "done" && result && (
                    // Ada yang ketemu: hasil terbuka melingkar dari titik merah yang baru di-zoom (pusat lingkaran skor)
                    <motion.div
                      key="done"
                      initial={fromDot ? { opacity: 0, clipPath: `circle(${SCORE_CENTER - 8}px at ${SCORE_CENTER}px ${SCORE_CENTER}px)` } : { opacity: 0, y: 12 }}
                      animate={
                        fromDot
                          ? { opacity: 1, clipPath: `circle(1600px at ${SCORE_CENTER}px ${SCORE_CENTER}px)`, transitionEnd: { clipPath: "none" } }
                          : { opacity: 1, y: 0 }
                      }
                      transition={fromDot ? { opacity: { duration: 0.35 }, clipPath: { duration: 1.5, ease: [0.5, 0, 0.3, 1] } } : { duration: 0.5, ease }}
                      className="space-y-7"
                    >
                      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                        {result.outOfField ? (
                          <UnsureRing label={t.outOfField} />
                        ) : result.lowConfidence ? (
                          <UnsureRing label={t.lowData} />
                        ) : (
                          <ScoreRing score={result.score} label={t.match} />
                        )}
                        <div className="space-y-3">
                          {judged && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-accent ring-1 ring-white/15">
                              <Sparkles className="size-3.5" /> {verdict(result.score, t)}
                            </span>
                          )}
                          <p className="text-base leading-relaxed text-white/90">
                            <Typewriter key={result.summary} text={result.summary} />
                          </p>
                          {result.seniorityNote && (
                            <p className="flex gap-2 rounded-xl bg-amber-300/10 px-3 py-2 text-sm text-amber-100 ring-1 ring-amber-200/25">
                              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                              {result.seniorityNote}
                            </p>
                          )}
                        </div>
                      </div>

                      {judged && (
                        <div className="grid gap-6 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 sm:grid-cols-2">
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-white/70">{t.matched}</p>
                            <ul className="mt-3 flex flex-wrap gap-2">
                              {result.matched.length ? (
                                result.matched.map((s) => (
                                  <li key={s} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs text-primary">
                                    <Check className="size-3" strokeWidth={3} /> {s}
                                  </li>
                                ))
                              ) : (
                                <li className="text-sm text-white/70">{t.none}</li>
                              )}
                            </ul>
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-[0.2em] text-white/70">{t.missing}</p>
                            <ul className="mt-3 flex flex-wrap gap-2">
                              {result.missing.length ? (
                                result.missing.map((s) => (
                                  <li key={s} className="rounded-full border border-dashed border-white/30 px-3 py-1 text-xs text-white/75">
                                    {s}
                                  </li>
                                ))
                              ) : (
                                <li className="text-sm text-white/70">{t.noneMissing}</li>
                              )}
                            </ul>
                          </div>
                        </div>
                      )}

                      {result.projects.length > 0 && (
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] text-white/70">{t.relevant}</p>
                          <ul className="mt-3 grid gap-2">
                            {result.projects.map((p) => (
                              <li key={p.slug}>
                                <Link
                                  href={href(`/projects/${p.slug}`)}
                                  prefetch
                                  className="group flex items-center justify-between gap-4 rounded-xl bg-white/5 px-4 py-3 ring-1 ring-white/10 transition-colors hover:bg-white/10"
                                >
                                  <span>
                                    <span className="block text-sm">{p.title}</span>
                                    <span className="block text-xs text-white/70">{p.reason}</span>
                                  </span>
                                  <ArrowUpRight className="size-4 shrink-0 text-white/70 transition-transform duration-500 ease-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <p className="text-xs text-white/65">
                        {result.source === "ai"
                          ? fmt(t.sourceAi, { name: ownerName })
                          : t.sourceFallback}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
