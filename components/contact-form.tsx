"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { CheckCircle2, Clock, Loader2, Mail, Send } from "lucide-react";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { Collapse, Swap, useLastValue } from "@/components/motion/presence";
import { fmt } from "@/lib/i18n/format";
import {
  Turnstile,
  TURNSTILE_SITE_KEY,
  type TurnstileHandle,
} from "@/components/turnstile";

const MAX_DAILY_MESSAGES = 2;
const STORAGE_KEY = "wynnsea_contact_daily_limit_v1";

/** Kode penolakan dari /api/contact → teks di kamus, supaya pesannya mengikuti bahasa pengunjung */
const API_ERRORS = {
  name: "errorName",
  email: "errorEmail",
  message: "errorMessage",
  verify: "errorVerify",
  server: "errorServer",
} as const;

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Kuota harian disimpan di localStorage dan dibaca lewat useSyncExternalStore
// (bukan setState di dalam effect). Cadangan di memori kalau localStorage diblokir.
let memoryCount = { date: "", count: 0 };
const countListeners = new Set<() => void>();

function readStoredCount(): number {
  const today = getTodayString();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.date === today && typeof parsed.count === "number")
        return parsed.count;
    }
    return 0;
  } catch {
    return memoryCount.date === today ? memoryCount.count : 0;
  }
}

function writeStoredCount(count: number) {
  const entry = { date: getTodayString(), count };
  memoryCount = entry;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // localStorage diblokir: cukup simpan di memori
  }
  countListeners.forEach((listener) => listener());
}

function subscribeCount(listener: () => void) {
  countListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    countListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function ContactForm() {
  const settings = useSiteSettings();
  const t = useI18n().t.contact.form;
  const [error, setError] = useState<string | null>(null);
  // Teks error terakhir tetap tampil selama kotak error menutup
  const shownError = useLastValue(error);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  // null saat render di server, supaya HTML server dan client sama
  const storedCount = useSyncExternalStore(
    subscribeCount,
    readStoredCount,
    () => null,
  );
  const loaded = storedCount !== null;
  const dailyCount = storedCount ?? 0;
  const [website, setWebsite] = useState(""); // honeypot
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);

  const updateStoredCount = (newCount: number) => writeStoredCount(newCount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (dailyCount >= MAX_DAILY_MESSAGES) {
      setError(fmt(t.errorLimit, { max: MAX_DAILY_MESSAGES }));
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError(t.errorTurnstile);
      return;
    }

    setBusy(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          website,
          turnstileToken,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        if (res.status === 429) {
          updateStoredCount(MAX_DAILY_MESSAGES);
          setError(fmt(t.errorLimit, { max: MAX_DAILY_MESSAGES }));
          return;
        }
        const key = API_ERRORS[data?.code as keyof typeof API_ERRORS];
        setError(key ? t[key] : t.errorSend);
        return;
      }

      const nextCount = dailyCount + 1;
      updateStoredCount(nextCount);

      setSuccess(true);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    } catch {
      // Jaringan putus: pesan bawaan browser ("Failed to fetch") tidak ditampilkan
      setError(t.errorGeneric);
    } finally {
      // Token Turnstile hanya bisa dipakai sekali
      turnstileRef.current?.reset();
      setBusy(false);
    }
  };

  const isLimitReached = loaded && dailyCount >= MAX_DAILY_MESSAGES;
  const remaining = Math.max(0, MAX_DAILY_MESSAGES - dailyCount);

  // Pergantian tampilan (form ↔ berhasil ↔ batas harian) memakai fade silang lewat <Swap>
  if (success) {
    return (
      <Swap id="success">
      <div className="rounded-3xl border border-white/20 bg-white/5 p-8 text-center">
        <CheckCircle2 className="mx-auto size-12 text-accent" />
        <h3 className="mt-4 text-xl font-light tracking-tight text-white">
          {t.successTitle}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          {t.successBody}
        </p>
        <p className="mt-3 text-xs text-white/65">
          {dailyCount >= MAX_DAILY_MESSAGES
            ? fmt(t.quotaUsed, { max: MAX_DAILY_MESSAGES })
            : fmt(t.quotaLeft, { n: remaining })}
        </p>
        {dailyCount < MAX_DAILY_MESSAGES && (
          <button
            type="button"
            onClick={() => setSuccess(false)}
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-2 text-xs font-medium text-white transition hover:bg-white hover:text-primary">
            {t.another}
          </button>
        )}
      </div>
      </Swap>
    );
  }

  if (isLimitReached) {
    return (
      <Swap id="limit">
      <div className="space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-6 md:p-8">
        <div className="flex items-center gap-3 text-accent">
          <Clock className="size-6 shrink-0" />
          <h3 className="text-lg font-light tracking-tight text-white">
            {t.limitTitle}
          </h3>
        </div>
        <p className="text-sm leading-relaxed text-white/75">
          {fmt(t.limitBody, { max: MAX_DAILY_MESSAGES })}
        </p>
        <p className="text-sm leading-relaxed text-white/70">
          {t.limitBody2}
        </p>
        <div className="pt-2">
          <a
            href={`mailto:${settings.email}`}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-primary transition hover:bg-white/90">
            <Mail className="size-4" /> {t.emailButton}
          </a>
        </div>
      </div>
      </Swap>
    );
  }

  return (
    <Swap id="form">
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-6 md:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-xs font-medium text-white/70">
            {t.name}
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.namePlaceholder}
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none transition focus:border-white/60 focus:bg-white/10"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-xs font-medium text-white/70">
            {t.email}
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none transition focus:border-white/60 focus:bg-white/10"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="mb-1.5 block text-xs font-medium text-white/70">
          {t.subject}
        </label>
        <input
          id="contact-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={t.subjectPlaceholder}
          className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none transition focus:border-white/60 focus:bg-white/10"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="mb-1.5 block text-xs font-medium text-white/70">
          {t.message}
        </label>
        <textarea
          id="contact-message"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t.messagePlaceholder}
          className="w-full resize-none rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none transition focus:border-white/60 focus:bg-white/10"
        />
      </div>

      {/* Honeypot: disembunyikan dari pengguna & pembaca layar, biasanya diisi bot */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <Turnstile ref={turnstileRef} onToken={setTurnstileToken} />

      {/* Pesan error membuka/menutup halus; jaraknya lewat padding supaya tidak melompat */}
      <Collapse open={!!error} outerClassName="!mt-0" className="pt-4">
        <div role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          {shownError}
        </div>
      </Collapse>

      <div className="flex flex-col items-start justify-between gap-3 pt-2 sm:flex-row sm:items-center">
        <span className="text-xs text-white/65">
          {fmt(t.quota, { n: remaining, max: MAX_DAILY_MESSAGES })}
        </span>

        <button
          type="submit"
          disabled={
            busy ||
            isLimitReached ||
            Boolean(TURNSTILE_SITE_KEY && !turnstileToken)
          }
          className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-medium text-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" /> {t.sending}
            </>
          ) : (
            <>
              {t.send} <Send className="size-3.5" />
            </>
          )}
        </button>
      </div>
    </form>
    </Swap>
  );
}
