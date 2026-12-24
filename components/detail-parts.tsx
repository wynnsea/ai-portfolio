import type { ReactNode } from "react";
import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { Reveal } from "@/components/motion/reveal";
import { Porthole } from "@/components/ocean/porthole";
import { Caustics } from "@/components/ocean/sea-fx";

/*
 * Bagian yang sama di halaman detail (proyek, kegiatan, artikel): navigasi kembali, panel fakta, label section,
 * dan tautan ke konten berikutnya. Dipakai di dalam `.sea-ink`.
 */

/** Label section bernomor, mis. "01 Gambaran umum" */
export function SectionLabel({ n, children }: { n?: string; children: ReactNode }) {
  return (
    <p className="flex items-baseline gap-3 text-xs uppercase leading-[15px] tracking-[0.25em] text-secondary">
      {n && <span className="tabular-nums text-accent">{n}</span>}
      {children}
    </p>
  );
}

/** Baris paling atas: tombol kembali di kiri, keterangan kecil di kanan */
export function DetailNav({ href, back, children }: { href: string; back: string; children?: ReactNode }) {
  return (
    <Reveal className="flex items-center justify-between gap-6 text-sm">
      <BackLink href={href} className="group inline-flex shrink-0 items-center gap-3 text-secondary transition-colors hover:text-primary day:text-primary/90">
        <span
          aria-hidden
          className="grid size-9 place-items-center rounded-full bg-white ring-1 ring-line transition-[translate,background-color,color] duration-500 ease-expo group-hover:-translate-x-1 group-hover:bg-primary group-hover:text-white"
        >
          ←
        </span>
        {back}
      </BackLink>
      <div className="text-right text-secondary day:text-primary/90">{children}</div>
    </Reveal>
  );
}

/** Fakta singkat dalam satu panel, seperti pembacaan alat di kapal selam. 2 kolom di HP, sebaris di layar lebar. */
export function MetaPanel({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="sea-glass relative grid grid-cols-2 overflow-hidden rounded-[1.75rem] md:grid-flow-col md:grid-cols-none md:auto-cols-fr md:rounded-[2rem]">
      <Caustics className="opacity-15" />
      {items.map((m, i) => (
        <div
          key={m.label}
          className={`relative border-line px-5 py-5 last:odd:col-span-2 last:odd:border-r-0 md:border-t-0 md:border-r-0 md:px-7 md:py-6 md:last:odd:col-span-1 ${
            i % 2 === 0 ? "border-r" : ""
          } ${i > 1 ? "border-t" : ""} ${i > 0 ? "md:border-l" : ""}`}
        >
          <dt className="text-[11px] uppercase tracking-[0.2em] text-accent">{m.label}</dt>
          <dd className="mt-2 text-sm leading-snug md:text-base">{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Tautan ke konten berikutnya di akhir halaman: judul besar + gambar di balik jendela kapal */
export function NextDive({ href, label, title, children }: { href: string; label: string; title: string; children: ReactNode }) {
  return (
    <Link href={href} className="group relative block">
      <div className="mx-auto max-w-7xl px-6 lg:pl-24">
        <span aria-hidden className="tide" />
        <div className="grid items-center gap-10 py-20 md:grid-cols-12 md:gap-12 md:py-28">
          <div className="md:col-span-7">
            <p className="text-xs uppercase tracking-[0.25em] text-secondary">{label}</p>
            <p className="mt-5 font-display text-[clamp(2.8rem,7.4vw,6.4rem)] leading-[0.98] tracking-[-0.015em] transition-transform duration-700 ease-expo group-hover:translate-x-3">
              {title}
              {/* Spasi tak terputus: panah tidak turun sendirian ke baris baru */}
              {"\u00a0"}
              <span aria-hidden className="inline-block text-accent transition-transform duration-700 ease-expo group-hover:rotate-45">
                ↗
              </span>
            </p>
          </div>
          <div className="md:col-span-5">
            <Porthole className="aspect-[4/3]">
              <div className="absolute inset-0 transition-transform duration-[1200ms] ease-expo group-hover:scale-105">{children}</div>
            </Porthole>
          </div>
        </div>
      </div>
    </Link>
  );
}
