"use client";

import { useI18n } from "@/components/providers/i18n-provider";

/**
 * Kerangka halaman (skeleton) yang disesuaikan dengan bentuk asli masing-masing tampilan
 * (Beranda, Detail Proyek & Kegiatan, Detail Artikel, dan Galeri Kegiatan).
 */

export function HomeSkeleton() {
  return (
    <main aria-busy="true" aria-label="Memuat beranda" className="min-h-svh bg-white">
      {/* 1. Hero Skeleton */}
      <section className="relative min-h-svh overflow-hidden px-6 pt-28 lg:pl-24 lg:pt-24">
        {/* Outline text watermark */}
        <div className="pointer-events-none absolute right-[2vw] top-[10vh] text-[38vw] font-semibold leading-none tracking-[-0.08em] text-line/40 lg:text-[26vw]">
          AI
        </div>

        <div className="mx-auto grid min-h-svh max-w-7xl grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-6">
          {/* Kiri: Foto */}
          <div className="order-2 flex items-end justify-center lg:order-1 lg:justify-start">
            <div className="aspect-4/5 w-full max-w-md animate-pulse rounded-2xl bg-tertiary lg:h-[82svh] lg:max-w-none lg:w-auto" />
          </div>

          {/* Kanan: Teks & Stats */}
          <div className="order-1 flex flex-col justify-center animate-pulse lg:order-2 lg:pb-16">
            {/* Availability Pill */}
            <div className="mb-8 h-8 w-44 rounded-full bg-tertiary" />

            {/* 3 Stats */}
            <div className="mb-8 flex gap-10 lg:mb-10">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-10 w-16 rounded-xl bg-tertiary" />
                  <div className="h-3 w-12 rounded-full bg-tertiary" />
                </div>
              ))}
            </div>

            {/* Giant "Hello" Title */}
            <div className="h-[clamp(5rem,18vw,11rem)] w-4/5 rounded-3xl bg-tertiary" />

            {/* Subtitle & Role */}
            <div className="mt-6 h-5 w-60 rounded-full bg-tertiary" />
            <div className="mt-4 space-y-2.5">
              <div className="h-4 w-full max-w-md rounded-full bg-tertiary" />
              <div className="h-4 w-4/5 max-w-sm rounded-full bg-tertiary" />
            </div>

            {/* CTA Buttons */}
            <div className="mt-10 flex gap-4">
              <div className="h-11 w-36 rounded-full bg-tertiary" />
              <div className="h-11 w-28 rounded-full bg-tertiary" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Statement Skeleton */}
      <section className="bg-white py-32 md:py-48">
        <div className="mx-auto max-w-7xl animate-pulse px-6 lg:pl-24">
          <div className="h-4 w-28 rounded-full bg-tertiary" />
          <div className="mt-8 space-y-4">
            <div className="h-12 w-full max-w-4xl rounded-2xl bg-tertiary" />
            <div className="h-12 w-5/6 max-w-3xl rounded-2xl bg-tertiary" />
            <div className="h-12 w-2/3 max-w-2xl rounded-2xl bg-tertiary" />
          </div>
        </div>
      </section>

      {/* 3. About Section Skeleton */}
      <section className="bg-tertiary py-28 md:py-40">
        <div className="mx-auto max-w-7xl animate-pulse px-6 lg:pl-24">
          <div className="h-4 w-32 rounded-full bg-white/70" />
          <div className="mt-6 flex justify-between border-b border-line pb-10">
            <div className="h-14 w-64 rounded-2xl bg-white/70" />
            <div className="h-6 w-24 rounded-full bg-white/70" />
          </div>

          <div className="mt-16 grid gap-16 md:grid-cols-12 md:gap-10">
            {/* Story */}
            <div className="space-y-4 md:col-span-7">
              <div className="h-7 w-full rounded-xl bg-white/70" />
              <div className="h-7 w-5/6 rounded-xl bg-white/70" />
              <div className="mt-6 space-y-3">
                <div className="h-4 w-full rounded-full bg-white/60" />
                <div className="h-4 w-full rounded-full bg-white/60" />
                <div className="h-4 w-3/4 rounded-full bg-white/60" />
              </div>
            </div>

            {/* Education & Experience */}
            <div className="space-y-8 md:col-span-5 md:pl-6">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <div className="h-3 w-20 rounded-full bg-tertiary" />
                <div className="mt-4 h-6 w-48 rounded-xl bg-tertiary" />
                <div className="mt-2 h-4 w-36 rounded-full bg-tertiary" />
              </div>
              <div className="space-y-4">
                <div className="h-3 w-24 rounded-full bg-white/70" />
                {[0, 1].map((i) => (
                  <div key={i} className="flex justify-between border-b border-line pb-3">
                    <div className="space-y-1.5">
                      <div className="h-4 w-36 rounded-full bg-white/70" />
                      <div className="h-3 w-24 rounded-full bg-white/60" />
                    </div>
                    <div className="h-3 w-20 rounded-full bg-white/60" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 3 Skill Columns */}
          <div className="mt-24 grid gap-10 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="border-t border-primary/20 pt-5">
                <div className="h-3 w-8 rounded-full bg-white/70" />
                <div className="mt-2 h-6 w-32 rounded-xl bg-white/70" />
                <div className="mt-5 flex flex-wrap gap-2">
                  {[0, 1, 2, 3].map((j) => (
                    <div key={j} className="h-8 w-20 rounded-full bg-white/80" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Projects Section Skeleton */}
      <section className="bg-white py-28 md:py-40">
        <div className="mx-auto max-w-7xl animate-pulse px-6 lg:pl-24">
          <div className="h-4 w-24 rounded-full bg-tertiary" />
          <div className="mt-6 flex justify-between border-b border-line pb-10">
            <div className="h-14 w-52 rounded-2xl bg-tertiary" />
            <div className="h-4 w-40 rounded-full bg-tertiary" />
          </div>

          <div className="mt-16 space-y-12">
            {[0, 1].map((i) => (
              <div key={i} className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
                <div className="aspect-[16/10] rounded-2xl bg-tertiary md:col-span-7" />
                <div className="space-y-4 md:col-span-5">
                  <div className="h-4 w-32 rounded-full bg-tertiary" />
                  <div className="h-8 w-3/4 rounded-xl bg-tertiary" />
                  <div className="h-4 w-full rounded-full bg-tertiary" />
                  <div className="flex gap-2 pt-2">
                    <div className="h-7 w-20 rounded-full bg-tertiary" />
                    <div className="h-7 w-20 rounded-full bg-tertiary" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

/**
 * Kerangka halaman dalam: langsung di atas laut 3D, tanpa latar sendiri supaya tidak ada kilatan warna saat isi datang. Biasanya
 * isinya datang bersama ombak (wave-ride.ts), jadi kerangkanya baru memudar masuk kalau jaringannya lambat (`page-wait`).
 */
function SeaSkeleton({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <main aria-busy="true" aria-label={t.common.loading} className="page-wait sea-ink relative min-h-svh overflow-hidden">
      {children}
    </main>
  );
}

const bar = "rounded-full bg-tertiary";

export function ProjectDetailSkeleton() {
  return (
    <SeaSkeleton>
      <div className="mx-auto max-w-7xl animate-pulse px-6 pb-20 pt-32 md:pt-40 lg:pl-24">
        {/* Navigasi kembali & penghitung */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`size-9 ${bar}`} />
            <div className={`h-4 w-28 ${bar}`} />
          </div>
          <div className={`h-4 w-24 ${bar}`} />
        </div>

        {/* Judul Jepang, judul utama, ringkasan */}
        <div className={`mt-14 h-5 w-40 md:mt-20 ${bar}`} />
        <div className="mt-4 h-[clamp(3.2rem,11vw,9rem)] w-4/5 rounded-3xl bg-tertiary" />
        <div className="mt-8 space-y-3">
          <div className="h-7 w-full max-w-3xl rounded-xl bg-tertiary" />
          <div className="h-7 w-2/3 max-w-2xl rounded-xl bg-tertiary" />
        </div>

        {/* Panel fakta */}
        <div className="sea-glass mt-12 grid grid-cols-2 gap-6 rounded-[2rem] px-7 py-6 md:mt-14 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-3">
              <div className={`h-3 w-16 ${bar}`} />
              <div className={`h-4 w-24 ${bar}`} />
            </div>
          ))}
        </div>

        {/* Jendela cover */}
        <div className="sea-glass mt-14 h-[50svh] rounded-[2.25rem] md:mt-20 md:h-[76svh] md:rounded-[3rem]" />
      </div>
    </SeaSkeleton>
  );
}

export function BlogDetailSkeleton() {
  return (
    <SeaSkeleton>
      <div className="animate-pulse pb-20 pt-32 md:pt-40">
        <div className="mx-auto max-w-4xl px-6 lg:max-w-3xl xl:max-w-4xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`size-9 ${bar}`} />
              <div className={`h-4 w-28 ${bar}`} />
            </div>
            <div className={`h-4 w-32 ${bar}`} />
          </div>

          {/* Kategori, judul, penulis & tanggal */}
          <div className={`mt-14 h-3 w-32 md:mt-20 ${bar}`} />
          <div className="mt-5 h-[clamp(2.4rem,6vw,4.6rem)] w-full rounded-2xl bg-tertiary" />
          <div className="mt-3 h-[clamp(2.4rem,6vw,4.6rem)] w-3/5 rounded-2xl bg-tertiary" />
          <span aria-hidden className="tide mt-9" />
          <div className="mt-5 flex gap-8">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-4 w-24 ${bar}`} />
            ))}
          </div>
        </div>

        {/* Jendela cover */}
        <div className="mx-auto mt-12 max-w-7xl px-6 md:mt-16 lg:px-24">
          <div className="sea-glass aspect-[4/3] rounded-[2.25rem] sm:aspect-[16/9] md:aspect-[21/9] md:rounded-[3rem]" />
        </div>
      </div>
    </SeaSkeleton>
  );
}

export function GallerySkeleton() {
  return (
    <SeaSkeleton>
      <div className="mx-auto max-w-7xl animate-pulse px-6 pb-24 pt-32 md:pt-40 lg:pl-24">
        <div className="gap-6 sm:columns-2 md:gap-8 lg:columns-3">
          {/* Kotak pembuka, lalu foto-foto */}
          <div className="mb-14 break-inside-avoid space-y-5">
            <div className={`h-3 w-36 ${bar}`} />
            <div className="h-24 w-4/5 rounded-2xl bg-tertiary" />
            <div className={`h-4 w-full max-w-sm ${bar}`} />
            <div className={`h-4 w-2/3 max-w-xs ${bar}`} />
          </div>
          {["aspect-[4/5]", "aspect-[3/2]", "aspect-square", "aspect-[3/4]", "aspect-[4/3]"].map((shape) => (
            <div key={shape} className={`sea-glass mb-9 break-inside-avoid rounded-[2rem] md:mb-11 ${shape}`} />
          ))}
        </div>
      </div>
    </SeaSkeleton>
  );
}

// Kompatibilitas default ke HomeSkeleton
export const PageSkeleton = HomeSkeleton;
