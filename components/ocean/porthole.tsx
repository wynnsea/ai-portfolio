import type { ReactNode } from "react";
import { Caustics } from "@/components/ocean/sea-fx";

/**
 * Jendela kapal selam untuk gambar besar: bingkai kaca tebal, cahaya air di atas gambar, bayangan di tepi dalam.
 * `className` = ukuran isi (tinggi atau rasio).
 */
export function Porthole({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className="rounded-[2.25rem] bg-gradient-to-b from-foam/25 via-foam/[0.07] to-foam/[0.03] p-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.75),0_0_60px_-20px_rgba(167,216,242,0.35)] md:rounded-[3rem] md:p-3">
      <div className={`relative w-full overflow-hidden rounded-[1.75rem] md:rounded-[2.35rem] ${className}`}>
        {children}
        <Caustics className="z-10 opacity-40" />
        <span aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] shadow-[inset_0_0_60px_rgba(3,15,26,0.65)]" />
      </div>
    </div>
  );
}

/**
 * Bingkai kaca tipis untuk foto & gambar kecil. `tint`: rona air di atas foto yang hilang saat di-hover, seperti foto
 * yang diangkat ke permukaan (elemen induk perlu kelas `group`).
 */
export function GlassFrame({ children, className = "", tint = false }: { children: ReactNode; className?: string; tint?: boolean }) {
  return (
    <div className="sea-glass rounded-[2rem] p-2">
      <div className={`relative w-full overflow-hidden rounded-[1.6rem] ${className}`}>
        {children}
        {tint && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep/75 via-lagoon/20 to-transparent transition-opacity duration-700 group-hover:opacity-0"
          />
        )}
        <Caustics className="opacity-20 transition-opacity duration-700 group-hover:opacity-50" />
      </div>
    </div>
  );
}
