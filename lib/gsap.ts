"use client";

// Satu tempat untuk mendaftarkan plugin GSAP. Komponen cukup import dari sini.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, DrawSVGPlugin, useGSAP);

/** Easing standar situs (setara cubic-bezier(0.16, 1, 0.3, 1) / ease-expo) */
export const EASE = "expo.out";

/** Animasi hanya dijalankan kalau pengguna tidak meminta reduce motion */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
