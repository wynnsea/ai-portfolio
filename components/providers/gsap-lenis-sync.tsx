"use client";

import { useEffect } from "react";
import { useLenis } from "lenis/react";
import { ScrollTrigger } from "@/lib/gsap";
import { followLenis } from "@/lib/scroll";

/** Lenis menggerakkan scroll lewat RAF-nya sendiri; ScrollTrigger dikabari tiap frame supaya pin & scrub tidak telat. */
export function GsapLenisSync() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const unfollow = followLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    return () => {
      unfollow();
      lenis.off("scroll", ScrollTrigger.update);
    };
  }, [lenis]);
  return null;
}
