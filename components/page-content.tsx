import { Suspense, type ReactNode } from "react";
import { AutoTranslate } from "@/components/auto-translate";
import { Arrival, Pending } from "@/components/motion/arrival";
import { IdleLoops } from "@/components/motion/idle-loops";

/**
 * Kerangka semua halaman publik: isinya dikirim di dalam <Suspense>, `fallback` tampil selama belum datang.
 *
 * Yang mengubah elemen isi halaman dari luar React (IdleLoops, dan Arrival untuk ombak pindah halaman) harus ikut di dalam <Suspense> yang sama. React menghidupkan tiap
 * <Suspense> sendiri-sendiri, dan efek di dalamnya baru berjalan setelah seluruh isinya hidup. Dari layout, efeknya berjalan
 * selagi isinya masih HTML kiriman server, lalu React menemukan atribut yang tidak ia kenal (error hydration).
 */
export function PageContent({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return (
    <>
      <Suspense
        fallback={
          <>
            {fallback}
            <Pending />
          </>
        }
      >
        {children}
        <IdleLoops />
        <Arrival />
      </Suspense>
      <Suspense fallback={null}>
        <AutoTranslate />
      </Suspense>
    </>
  );
}
