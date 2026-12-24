/*
 * Ubur-ubur SVG: pengganti ubur-ubur 3D SEA AI (free-jelly.tsx) di browser tanpa WebGL. Kubah tembus pandang berusuk,
 * lengan berumbai, dan tentakel tipis panjang. Denyutnya diatur CSS (.jelly-*) dan diam saat reduced motion.
 */

import { useId } from "react";

// Rusuk kubah: makin ke tepi makin melengkung
const RIBS = [-34, -23, -12, 0, 12, 23, 34];
const TENTACLES = [
  "M9 48C2 78 17 98 8 132S15 182 7 214",
  "M20 53C13 84 28 108 18 142S24 190 17 230",
  "M33 55C27 88 39 112 31 150S36 200 29 224",
  "M50 56C46 92 56 116 49 156S54 208 47 238",
  "M67 55C73 88 61 112 69 150S64 200 71 224",
  "M80 53C87 84 72 108 82 142S76 190 83 230",
  "M91 48C98 78 83 98 92 132S85 182 93 214",
];
// Lengan mulut: pita berumbai yang meruncing
const ARMS = [
  "M41 50c-8 9 3 15-5 24s4 14-4 24 3 14-5 23 2 14-5 25c9-8 7-14 13-23s1-13 9-23 0-14 7-24 0-15 4-26z",
  "M48 50c-5 12 5 17-1 29s6 17 0 29 4 17-1 30c8-11 5-18 10-29s-2-17 3-29-3-18 2-30z",
  "M59 50c8 9-3 15 5 24s-4 14 4 24-3 14 5 23-2 14 5 25c-9-8-7-14-13-23s-1-13-9-23 0-14-7-24 0-15-4-26z",
];

export function SeaJelly({ className = "" }: { className?: string }) {
  const id = useId();
  const bell = `${id}-bell`;
  const core = `${id}-core`;
  const arm = `${id}-arm`;
  const tail = `${id}-tail`;

  return (
    <svg viewBox="0 0 100 240" aria-hidden className={`overflow-visible ${className}`}>
      <defs>
        <radialGradient id={bell} cx="50%" cy="62%" r="72%">
          <stop offset="0" stopColor="#2b7fe6" stopOpacity="0.28" />
          <stop offset="0.62" stopColor="#3f8df0" stopOpacity="0.5" />
          <stop offset="1" stopColor="#c4ecff" stopOpacity="0.95" />
        </radialGradient>
        <radialGradient id={core}>
          <stop offset="0" stopColor="#ffd9ee" stopOpacity="0.95" />
          <stop offset="0.45" stopColor="#ffa9d8" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffa9d8" stopOpacity="0" />
        </radialGradient>
        {/* userSpaceOnUse: tentakel yang nyaris lurus tetap kebagian gradasi */}
        <linearGradient id={arm} gradientUnits="userSpaceOnUse" x1="0" y1="50" x2="0" y2="150">
          <stop offset="0" stopColor="#dfe6ff" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#8fb8ff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#3f8df0" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={tail} gradientUnits="userSpaceOnUse" x1="0" y1="48" x2="0" y2="236">
          <stop offset="0" stopColor="#c4ecff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#74c4ff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g className="jelly-tail" fill="none" stroke={`url(#${tail})`} strokeWidth="0.9" strokeLinecap="round">
        {TENTACLES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className="jelly-tail jelly-arms" fill={`url(#${arm})`} stroke="#eaf4ff" strokeOpacity="0.35" strokeWidth="0.6">
        {ARMS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      <g className="jelly-bell">
        <path
          d="M4 48C3 20 24 3 50 3s47 17 46 45c-3 5-7 6-11 3-4 4-9 4-12 1-4 4-9 4-12 1-4 3-8 3-11 0-3 3-7 3-11 0-3 3-8 3-12-1-3 3-8 3-12-1-4 3-8 2-11-3z"
          fill={`url(#${bell})`}
          stroke="#d9f3ff"
          strokeOpacity="0.9"
          strokeWidth="1.2"
        />
        <g fill="none" stroke="#e6f7ff" strokeOpacity="0.4" strokeWidth="0.8">
          {RIBS.map((x) => (
            <path key={x} d={`M50 5C${50 + x * 0.9} 11 ${50 + x * 1.25} 28 ${50 + x * 1.2} 51`} />
          ))}
        </g>
        <ellipse cx="50" cy="36" rx="26" ry="22" fill={`url(#${core})`} />
        <path d="M15 37C17 21 27 12 40 9" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
