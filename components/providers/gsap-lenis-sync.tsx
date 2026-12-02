"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";
import { ScrollTrigger } from "@/lib/gsap";

/** Lenis menggerakkan scroll lewat RAF-nya sendiri; ScrollTrigger dikabari tiap frame supaya pin & scrub tidak telat. */
export function GsapLenisSync() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    lenis.on("scroll", ScrollTrigger.update);
    return () => lenis.off("scroll", ScrollTrigger.update);
  }, [lenis]);
  return null;
}
