"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useLenis } from "lenis/react";
import type { SearchItem } from "@/lib/ai/types";
import { AiBadge } from "@/components/ai/typewriter";
import { rideTo } from "@/components/motion/wave-ride";
import { buildSearchIndex } from "@/lib/ai/search-index";
import { useI18n } from "@/components/providers/i18n-provider";
import { isHomePath, localePath, splitLocale } from "@/lib/i18n/config";
import { glideTo } from "@/lib/scroll";

// Pencarian lokal instan + pencarian semantik RAG berbasis embeddings (/api/search).
const SYNONYMS: Record<string, string[]> = {
  chatbot: ["llm", "chat", "tutor", "rag"],
  chat: ["llm", "tutor"],
  gambar: ["vision", "kamera", "foto"],
  foto: ["vision", "kamera", "wajah"],
  kamera: ["vision", "face"],
  wajah: ["face", "vision"],
  jepang: ["japan", "kanji", "nihongo", "sakura", "ramen", "anime", "kaizen"],
  japan: ["jepang", "kanji", "nihongo"],
  cari: ["search", "embeddings"],
  rekomendasi: ["recommendation", "match", "search"],
  review: ["sentimen", "insight"],
  karier: ["career", "kerja", "coordinator"],
  kerja: ["pengalaman", "coordinator", "karier"],
  prompt: ["json", "structured"],
  ringkas: ["summary", "tl;dr"],
  tulisan: ["blog", "artikel"],
  artikel: ["blog"],
  proyek: ["project"],
};


// Kata sambung yang diabaikan supaya kalimat bebas tetap bisa dicari
const STOPWORDS = new Set(["yang", "pakai", "pake", "soal", "tentang", "dan", "di", "ke", "buat", "untuk", "dengan", "ada", "aja", "apa", "gimana", "the", "a"]);

function score(item: SearchItem, query: string) {
  const title = item.title.toLowerCase();
  const hay = `${item.type} ${title} ${item.subtitle} ${item.keywords}`.toLowerCase();
  const words = query.toLowerCase().split(/\s+/).filter((w) => w && !STOPWORDS.has(w));
  if (!words.length) return 0;
  let total = 0;
  for (const word of words) {
    const variants = [word, ...(SYNONYMS[word] ?? [])];
    let best = 0;
    for (const v of variants) {
      if (title.includes(v)) best = Math.max(best, v === word ? 5 : 3);
      else if (hay.includes(v)) best = Math.max(best, v === word ? 2 : 1);
    }
    if (best === 0) return 0; // semua kata harus nyambung
    total += best;
  }
  return total;
}

/** Pencarian ⌘K / Ctrl+K untuk project, artikel, dan section (Hybrid Local + RAG Embeddings). */
export function CommandPalette({ items }: { items: SearchItem[] }) {
  const [searchItems, setSearchItems] = useState(items);
  // Dipakai di callback fetch semantik tanpa membuat efeknya ikut jalan ulang saat indeks berubah
  const searchItemsRef = useRef(items);
  useEffect(() => {
    searchItemsRef.current = searchItems;
  }, [searchItems]);
  // Hasil semantik disimpan bersama query-nya, jadi hasil lama otomatis diabaikan saat query berubah
  const [semantic, setSemantic] = useState<{ query: string; items: SearchItem[] } | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();
  const { lang, t } = useI18n();

  // Proyek & artikel untuk pencarian baru diambil saat palette pertama kali dibuka,
  // supaya klien Supabase tidak ikut dimuat di awal halaman
  const loadedLang = useRef<string | null>(null);

  useEffect(() => {
    if (!open || loadedLang.current === lang) return;
    loadedLang.current = lang;
    let activeFlag = true;
    let finished = false;
    import("@/lib/public-api")
      .then(({ getPublicPosts, getPublicProjects }) => Promise.all([getPublicProjects(lang), getPublicPosts(lang)]))
      .then(([projects, posts]) => {
        finished = true;
        if (activeFlag) setSearchItems(buildSearchIndex(projects, posts, lang));
      })
      .catch((error: unknown) => {
        console.error("Gagal memuat indeks pencarian portfolio dari API.", error);
      });
    return () => {
      activeFlag = false;
      // Ditutup sebelum data datang: coba lagi saat dibuka berikutnya
      if (!finished) loadedLang.current = null;
    };
  }, [lang, open]);

  // Panggil pencarian semantik RAG di server saat user mengetik
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { items?: SearchItem[] } | null) => {
          if (data?.items) {
            // Hasil semantik dari server berbahasa Indonesia & tanpa prefix: samakan dengan item lokal
            // yang sudah diterjemahkan (berdasarkan href), atau setidaknya beri prefix bahasa.
            const localized = data.items.map((item) => {
              const href = localePath(lang, item.href);
              return searchItemsRef.current.find((local) => local.href === href) ?? { ...item, href };
            });
            setSemantic({ query: trimmed, items: localized });
          }
        })
        .catch(() => {
          // Abaikan abort atau fallback ke hasil lokal
        });
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, lang]);

  const semanticResults = semantic && semantic.query === query.trim() ? semantic.items : null;

  const results = useMemo(() => {
    if (!query.trim()) return searchItems.filter((i) => i.type !== "Blog").slice(0, 6);
    const local = searchItems
      .map((item) => ({ item, s: score(item, query) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 8)
      .map((r) => r.item);

    if (!semanticResults || semanticResults.length === 0) return local;

    // Gabungkan hasil instan lokal dengan hasil semantik RAG tanpa duplikat href
    const merged: SearchItem[] = [];
    const seen = new Set<string>();
    for (const item of [...local, ...semanticResults]) {
      if (seen.has(item.href)) continue;
      seen.add(item.href);
      merged.push(item);
    }
    return merged.slice(0, 8);
  }, [searchItems, semanticResults, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setSemantic(null);
    setActive(0);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("search:open", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("search:open", onOpen);
    };
  }, []);

  // Kunci scroll saat terbuka. start() hanya dipanggil saat menutup,
  // supaya tidak membuka kunci scroll milik layar intro.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      lenis?.stop();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (wasOpen.current) {
      lenis?.start();
    }
    wasOpen.current = open;
  }, [open, lenis]);

  function go(item: SearchItem) {
    close();
    const { path } = splitLocale(item.href.split("#")[0] || "/");
    const hash = item.href.includes("#") && path === "/" ? `#${item.href.split("#")[1]}` : null;
    if (!hash || !isHomePath(pathname)) rideTo(item.href, () => router.push(item.href));
    else if (lenis) glideTo(lenis, hash, { offset: -24 });
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="sea-ink fixed inset-0 z-[90] flex items-start justify-center bg-abyss/60 px-4 pt-[14vh] backdrop-blur-sm"
          onMouseDown={(e) => e.target === e.currentTarget && close()}
        >
          <motion.div
            role="dialog"
            aria-label={t.search.aria}
            data-lenis-prevent
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="sea-panel w-full max-w-xl overflow-hidden rounded-[1.75rem]"
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              {/* Mencari = memindai dengan sonar */}
              <span aria-hidden className="relative grid size-4 shrink-0 place-items-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-accent/40 motion-reduce:animate-none" />
                <span className="size-1.5 rounded-full bg-accent" />
              </span>
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") close();
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, results.length - 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  }
                  if (e.key === "Enter" && results[active]) go(results[active]);
                }}
                placeholder={t.search.placeholder}
                aria-label={t.search.inputAria}
                className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-secondary"
              />
              <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-secondary">ESC</kbd>
            </div>

            <ul className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && <li className="px-4 py-8 text-center text-sm text-secondary">{t.search.empty}</li>}
              {results.map((item, i) => (
                <li key={item.href}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(item)}
                    className={`flex w-full items-start gap-4 rounded-xl px-4 py-3 text-left transition-colors ${i === active ? "bg-tertiary" : ""}`}
                  >
                    <span className="mt-0.5 w-14 shrink-0 text-[10px] uppercase tracking-[0.15em] text-secondary">{t.search.types[item.type]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{item.title}</span>
                      <span className="block truncate text-xs text-secondary">{item.subtitle}</span>
                    </span>
                    {i === active && <span aria-hidden className="text-accent">↵</span>}
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-secondary">
              <span>{t.search.hint}</span>
              <AiBadge className="text-secondary" />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
