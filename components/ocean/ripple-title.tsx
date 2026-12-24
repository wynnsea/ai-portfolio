"use client";

import { useCallback, useEffect, useId, useRef, type ReactNode } from "react";
import { animate, type AnimationPlaybackControls } from "motion/react";
import { useReduced } from "@/components/motion/use-reduced";
import { useIntro } from "@/components/providers/intro-provider";

/**
 * Judul halaman yang terlihat lewat permukaan air: saat halaman terbuka hurufnya beriak lalu menenang, dan beriak kecil
 * lagi saat kursor melintas. Teks sudah tampil sejak HTML pertama; filter SVG hanya menempel selama riak berjalan,
 * jadi setelahnya judul kembali menjadi teks biasa tanpa beban.
 */
export function RippleTitle({ children, className = "" }: { children: ReactNode; className?: string }) {
  const id = `riak-${useId().replace(/[^\w-]/g, "")}`;
  const title = useRef<HTMLHeadingElement>(null);
  const map = useRef<SVGFEDisplacementMapElement>(null);
  const running = useRef<AnimationPlaybackControls | null>(null);
  const { done } = useIntro();
  const reduce = useReduced();

  const stop = useCallback(() => {
    running.current?.stop();
    running.current = null;
    if (title.current) title.current.style.filter = "";
  }, []);

  /** `strength`: pergeseran huruf relatif terhadap ukuran font */
  const ripple = useCallback(
    (strength: number) => {
      const el = title.current;
      if (reduce || running.current || !el) return;
      const scale = parseFloat(getComputedStyle(el).fontSize) * strength;
      // Mulai dari 0: browser yang tidak menggambar ulang filter tetap menampilkan judul utuh
      map.current?.setAttribute("scale", "0");
      el.style.filter = `url(#${id})`;
      // Ayunan yang meredam, seperti air yang baru disentuh
      running.current = animate(0, 1, {
        duration: 2.6,
        ease: "linear",
        onUpdate: (t) => map.current?.setAttribute("scale", (scale * Math.exp(-4 * t) * Math.sin(t * 17 + 0.6)).toFixed(2)),
        onComplete: stop,
      });
    },
    [id, reduce, stop],
  );

  useEffect(() => {
    if (done) ripple(0.7);
    return stop;
  }, [done, ripple, stop]);

  return (
    <h1 ref={title} onPointerEnter={(e) => e.pointerType === "mouse" && ripple(0.28)} className={className}>
      <svg aria-hidden focusable="false" className="absolute size-0">
        <filter id={id} x="-8%" y="-15%" width="116%" height="130%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.005 0.03" numOctaves={2} seed={4} result="air" />
          <feDisplacementMap ref={map} in="SourceGraphic" in2="air" scale={0} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      {children}
    </h1>
  );
}
