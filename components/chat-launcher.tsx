"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, ArrowUpRight, ExternalLink, Music2, Pause, Play, X } from "lucide-react";
import { useLenis } from "lenis/react";
import { useSiteSettings } from "@/components/providers/site-settings-provider";
import type { SeaAction, SeaReply } from "@/lib/ai/types";
import { useIntro } from "@/components/providers/intro-provider";
import { AiBadge, ThinkingDots, Typewriter } from "@/components/ai/typewriter";
import { Bubbles } from "@/components/ocean/sea-fx";
import { FreeJelly } from "@/components/ocean/free-jelly";
import { site } from "@/lib/site";
import { detectMusicIntent, pauseMusic, playMusic, toggleMusic, useMusicState } from "@/lib/music/control";
import { useI18n } from "@/components/providers/i18n-provider";
import { fmt } from "@/lib/i18n/format";
import { isHomePath, localePath, splitLocale } from "@/lib/i18n/config";

const ease = [0.16, 1, 0.3, 1] as const;
const panelTransition = { duration: 0.45, ease };

// Sudah melewati hero homepage atau belum: di hero, lumba-lumba & tombol "Tanya SEA AI" sudah jadi pintu ke chat
function subscribeScroll(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}
const isPastHero = () => window.scrollY > window.innerHeight * 0.8;

type Message = {
  id: number;
  role: "user" | "assistant";
  text: string;
  action?: SeaAction;
  /** Balasan perintah musik: tampilkan kartu lagu dengan tombol putar/jeda */
  music?: boolean;
  typed?: boolean;
};

/** Kartu lagu di balasan SEA AI: putar/jeda musik latar tanpa video. */
function MusicCard() {
  const music = useMusicState();
  const t = useI18n().t.chat.music;
  return (
    <div className="flex w-64 max-w-full items-center gap-3 rounded-2xl bg-foam/[0.08] p-2.5 pr-3 ring-1 ring-foam/10">
      <button
        type="button"
        onClick={toggleMusic}
        aria-label={music.playing ? t.pause : t.play}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-abyss transition hover:brightness-110"
      >
        {music.playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-foam/55">
          <Music2 className={`size-3 ${music.playing ? "animate-pulse text-accent" : ""}`} />
          {music.loading ? t.loading : music.playing ? t.playing : t.paused}
        </p>
        {music.error && <p className="text-[11px] text-rose-300">{t.failed}</p>}
        <p className="truncate text-sm font-medium leading-tight">{site.music.title}</p>
        <p className="truncate text-xs text-foam/55">{site.music.artist}</p>
      </div>
      <a
        href={site.music.appUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t.openApp}
        title={t.openApp}
        className="grid size-8 shrink-0 place-items-center rounded-full text-foam/55 transition-colors hover:bg-foam/10 hover:text-foam"
      >
        <ExternalLink className="size-4" />
      </a>
    </div>
  );
}

const greeting: Message = { id: 0, role: "assistant", text: "", typed: true };

/** Ubur-ubur yang berenang bebas di layar (free-jelly.tsx) + jendela chat SEA AI yang terbuka saat ia diklik. */
export function ChatLauncher() {
  const { done } = useIntro();
  const settings = useSiteSettings();
  const { lang, t: dict } = useI18n();
  const t = dict.chat;
  const suggestions = [
    ...t.suggestions.map((q) => fmt(q, { name: settings.name })),
    ...(site.music.src ? [t.playMusicSuggestion] : []),
  ];
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const music = useMusicState();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Kotak input ikut membesar sesuai isi (maks ±5 baris), kembali kecil setelah pesan terkirim
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input, open]);
  const nextId = useRef(1);
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();

  const pastHero = useSyncExternalStore(subscribeScroll, isPastHero, () => false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  /** Tempat ubur-ubur berlabuh di kepala jendela chat */
  const slotRef = useRef<HTMLSpanElement>(null);
  const [origin, setOrigin] = useState("100% 100%");

  /** Jendela chat mekar dari arah ubur-ubur; posisinya dihitung dari sudut kanan bawah layar, tempat jendela itu menempel */
  function openPanel(from: { x: number; y: number }) {
    const margin = window.innerWidth < 768 ? 16 : 28;
    const right = Math.round(document.documentElement.clientWidth - margin - from.x);
    const bottom = Math.round(window.innerHeight - margin - from.y);
    setOrigin(`calc(100% - ${right}px) calc(100% - ${bottom}px)`);
    setOpen(true);
  }

  // Di perangkat ber-mouse kursor langsung ada di kotak pesan (di HP tidak, supaya keyboard tidak menutupi chat)
  useEffect(() => {
    if (open && window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  function markAllTyped() {
    setMessages((prev) => (prev.some((m) => !m.typed) ? prev.map((m) => (m.typed ? m : { ...m, typed: true })) : prev));
  }

  function markMessageTyped(id: number) {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, typed: true } : m)));
  }

  function closePanel() {
    markAllTyped();
    setOpen(false);
  }

  const onEscape = useEffectEvent(() => {
    closePanel();
    requestAnimationFrame(() => launcherRef.current?.focus({ preventScroll: true }));
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Komponen lain bisa membuka chat lewat event "sea:open"
  useEffect(() => {
    const onOpen = () => {
      setOrigin("100% 100%");
      setOpen(true);
    };
    window.addEventListener("sea:open", onOpen);
    return () => window.removeEventListener("sea:open", onOpen);
  }, []);

  // Ikuti pesan terbaru (juga saat teks sedang "diketik")
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const observer = new MutationObserver(() => (el.scrollTop = el.scrollHeight));
    observer.observe(el, { childList: true, subtree: true, characterData: true });
    el.scrollTop = el.scrollHeight;
    return () => observer.disconnect();
  }, [open]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setInput("");

    // Perintah musik ("putar musik", "matiin lagu", dll.) ditangani langsung tanpa memanggil AI.
    // play/pause dipanggil di dalam aksi pengguna ini supaya browser mengizinkan audio diputar.
    const intent = detectMusicIntent(message);
    if (intent) {
      let reply: string;
      if (!site.music.src) reply = t.music.notSet;
      else if (intent === "play") {
        playMusic();
        reply = fmt(t.music.started, { title: site.music.title, artist: site.music.artist });
      } else {
        pauseMusic();
        reply = t.music.stopped;
      }
      setMessages((m) => [
        ...m.map((item) => (item.typed ? item : { ...item, typed: true })),
        { id: nextId.current++, role: "user", text: message, typed: true },
        { id: nextId.current++, role: "assistant", text: reply, music: Boolean(site.music.src), typed: false },
      ]);
      return;
    }
    const history = messages
      .filter((m) => m.id !== 0 && m.text.trim().length > 0)
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((m) => [
      ...m.map((item) => (item.typed ? item : { ...item, typed: true })),
      { id: nextId.current++, role: "user", text: message, typed: true },
    ]);
    setLoading(true);
    try {
      const res = await fetch("/api/sea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, lang }),
      });
      const data: Partial<SeaReply> & { error?: string } = await res.json();
      const text = res.ok && data.reply ? data.reply : data.error || t.error;
      setMessages((m) => [
        ...m,
        { id: nextId.current++, role: "assistant", text, action: res.ok ? data.action : undefined, typed: false },
      ]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          id: nextId.current++,
          role: "assistant",
          text: t.offline,
          typed: false,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function runAction(action: SeaAction) {
    // Tautan dari SEA AI tidak berprefix bahasa: tambahkan prefix bahasa aktif
    const target = localePath(lang, splitLocale(action.href).path);
    const hash = action.href.startsWith("/#") ? action.href.slice(1) : null;
    if (hash && isHomePath(pathname ?? "/")) {
      lenis?.scrollTo(hash, { offset: -24, duration: 1.4 });
    } else {
      router.push(target);
    }
    // Di layar kecil, tutup panel supaya halaman tujuan kelihatan
    if (window.innerWidth < 768) closePanel();
  }

  if (!settings.features.chatbot) return null;

  return (
    <div data-chat-launcher className="pointer-events-none fixed inset-0 z-60">
      <AnimatePresence>
        {open && (
          <motion.div
            id="sea-ai-panel"
            role="dialog"
            aria-label="Chat SEA AI"
            data-lenis-prevent
            initial={{ opacity: 0, scale: 0.82 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.82 }}
            transition={panelTransition}
            style={{ transformOrigin: origin }}
            className="sea-panel pointer-events-auto absolute bottom-4 right-4 flex h-[min(640px,calc(100svh-2.5rem))] w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[2rem] text-foam md:bottom-7 md:right-7"
          >
            <div className="relative flex items-center gap-3 px-4 pb-3 pt-4">
              {/* Dibiarkan kosong: ubur-ubur yang tadi berenang di halaman masuk ke sini */}
              <span ref={slotRef} aria-hidden className="h-12 w-10 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-heading text-lg leading-tight">SEA AI</p>
                <p className="flex items-center gap-1.5 text-xs text-foam/55">
                  <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_2px_rgb(167_216_242/0.7)]" /> {t.online}
                </p>
              </div>
              <button
                type="button"
                onClick={closePanel}
                aria-label={t.close}
                className="grid size-9 shrink-0 place-items-center rounded-full text-foam/55 transition-colors hover:bg-foam/10 hover:text-foam"
              >
                <X className="size-4" />
              </button>
            </div>
            {/* Garis air sebagai pemisah kepala & percakapan */}
            <svg aria-hidden viewBox="0 0 400 8" preserveAspectRatio="none" className="h-2 w-full shrink-0 text-accent/35">
              <path
                d="M0 4q12.5-4 25 0t25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0 25 0"
                fill="none"
                stroke="currentColor"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div className="relative min-h-0 flex-1">
              <Bubbles count={4} height="520px" className="opacity-40" />
              <div ref={listRef} aria-live="polite" className="relative h-full space-y-3 overflow-y-auto overscroll-contain px-4 py-4">
                {messages.map((m) =>
                  m.role === "user" ? (
                    <div key={m.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap wrap-break-word rounded-3xl rounded-br-lg bg-accent px-4 py-2.5 text-sm leading-relaxed text-abyss">
                      {m.text}
                    </div>
                  ) : (
                    <div key={m.id} className="w-fit max-w-[88%] space-y-2">
                      <div className="w-fit wrap-break-word rounded-3xl rounded-tl-lg bg-foam/[0.08] px-4 py-3 text-sm leading-relaxed text-foam/90 ring-1 ring-foam/10">
                        {m.id === 0 ? (
                          fmt(t.greeting, { name: settings.name })
                        ) : m.typed ? (
                          m.text
                        ) : (
                          <Typewriter text={m.text} onDone={() => markMessageTyped(m.id)} />
                        )}
                      </div>
                      {m.music && <MusicCard />}
                      {m.action && (
                        <button
                          type="button"
                          onClick={() => runAction(m.action!)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 px-3.5 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent hover:text-abyss"
                        >
                          {m.action.label} <span aria-hidden>→</span>
                        </button>
                      )}
                    </div>
                  ),
                )}
                {loading && (
                  <div className="flex w-fit items-center gap-2.5 rounded-3xl rounded-tl-lg bg-foam/[0.08] px-4 py-3 text-accent ring-1 ring-foam/10">
                    <ThinkingDots />
                    <span className="text-[11px] text-foam/55">{t.typing}</span>
                  </div>
                )}
                {messages.length === 1 && (
                  <ul className="space-y-1.5 pt-2">
                    {suggestions.map((q, i) => (
                      <motion.li key={q} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease, delay: 0.15 + i * 0.05 }}>
                        <button
                          type="button"
                          onClick={() => send(q)}
                          className="group/tip flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left text-[13px] text-foam/75 ring-1 ring-foam/10 transition-colors hover:bg-foam/[0.08] hover:text-foam hover:ring-accent/40"
                        >
                          <span>{q}</span>
                          <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-accent transition-transform group-hover/tip:-translate-y-0.5 group-hover/tip:translate-x-0.5" />
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="relative px-3 pb-3 pt-2"
            >
              <div className="flex items-end gap-2 rounded-[1.75rem] bg-foam/[0.07] p-1.5 pl-4 ring-1 ring-foam/15 transition-shadow focus-within:ring-2 focus-within:ring-accent/60">
                <textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter = kirim, Shift+Enter = baris baru (abaikan saat sedang mengetik dengan IME)
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  placeholder={fmt(t.placeholder, { name: settings.name })}
                  aria-label={t.inputAria}
                  maxLength={500}
                  className="max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-base leading-relaxed text-foam outline-none placeholder:text-foam/40 sm:text-sm"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label={t.send}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-abyss transition-[filter,transform,opacity] hover:brightness-110 active:scale-95 disabled:pointer-events-none disabled:opacity-25"
                >
                  <ArrowUp className="size-4" strokeWidth={2.4} />
                </button>
              </div>
              {/* <div className="mt-2 flex items-center justify-between gap-2 px-1 text-[10px] text-secondary/70">
                <span className="hidden sm:inline">Enter untuk kirim · Shift+Enter baris baru</span>
                <span className="ml-auto flex items-center gap-2">
                  {input.length > 400 && <span className="tabular-nums">{input.length}/500</span>}
                  <AiBadge className="text-secondary" />
                </span>
              </div> */}
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Musik sedang jalan & chat tertutup: tombol jeda kecil di pojok */}
      <AnimatePresence>
        {music.playing && !open && (
          <motion.button
            type="button"
            onClick={pauseMusic}
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            aria-label={fmt(t.music.pauseTrack, { title: site.music.title })}
            title={`${site.music.title} · ${site.music.artist}`}
            className="pointer-events-auto absolute bottom-4 right-4 flex items-center gap-2 rounded-full bg-abyss/85 py-2 pl-2 pr-3.5 text-xs font-medium text-foam shadow-[0_12px_30px_-12px_rgb(0_0_0/0.7)] ring-1 ring-foam/15 backdrop-blur-md md:bottom-7 md:right-7"
          >
            <span className="grid size-7 place-items-center rounded-full bg-accent text-abyss">
              <Pause className="size-3.5" />
            </span>
            {/* Bar ekualizer kecil sebagai tanda musik sedang diputar */}
            <span aria-hidden className="flex h-3 items-end gap-0.5">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="w-0.5 rounded-full bg-accent"
                  animate={{ height: ["30%", "100%", "45%", "80%", "30%"] }}
                  transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.18, ease: "easeInOut" }}
                />
              ))}
            </span>
            <span className="max-w-32 truncate">{site.music.title}</span>
          </motion.button>
        )}
      </AnimatePresence>

      <FreeJelly
        away={!done || (isHomePath(pathname ?? "/") && !pastHero)}
        docked={open}
        busy={loading}
        label={t.open}
        onOpen={openPanel}
        buttonRef={launcherRef}
        slot={slotRef}
      />
    </div>
  );
}
