/*
 * Paus bungkuk: bentuk badan & kulitnya. Dibangun oleh cetacean.ts dan digerakkan swimmer.ts, sama seperti lumba-lumba.
 * Ciri yang membuatnya dikenali: sirip dada sepanjang sepertiga badan dengan benjolan di tepi depannya, benjolan di kepala,
 * lipatan memanjang dari dagu sampai pusar, punggung gelap dengan leher & bawah sirip putih, sirip punggung kecil.
 */

import type { BodyPlan } from "@/components/ocean/cetacean";

/** Benjolan di kepala: [s, sudut 0 punggung … 0,5 garis mulut … 1 perut, jari-jari]. Sisi kiri dicerminkan */
const HEAD_KNOBS: [number, number, number][] = [
  // Garis tengah moncong
  [0.026, 0, 0.0115], [0.05, 0, 0.0125], [0.077, 0, 0.012], [0.106, 0, 0.0125], [0.136, 0, 0.0115], [0.166, 0, 0.0105],
  // Di antara garis tengah & bibir
  [0.036, 0.17, 0.0105], [0.064, 0.2, 0.0115], [0.094, 0.215, 0.011], [0.126, 0.22, 0.0105], [0.157, 0.235, 0.0095],
  // Sepanjang bibir atas
  [0.022, 0.33, 0.011], [0.043, 0.37, 0.012], [0.068, 0.395, 0.0125], [0.096, 0.405, 0.012], [0.125, 0.41, 0.0115], [0.154, 0.41, 0.0105], [0.183, 0.405, 0.0095],
  // Ujung dagu & bibir bawah
  [0.01, 0.62, 0.0085], [0.016, 0.76, 0.0075], [0.026, 0.57, 0.0075], [0.045, 0.553, 0.0068], [0.012, 1, 0.0085],
];

export const WHALE: BodyPlan = {
  keys: [
    [0.0, 0.02, -0.06, 0.066, -0.004, 2.3, 2.3],
    [0.03, 0.035, -0.1, 0.1, 0.0, 2.35, 2.3],
    [0.07, 0.052, -0.142, 0.134, 0.008, 2.4, 2.25],
    [0.12, 0.071, -0.182, 0.164, 0.013, 2.4, 2.2],
    [0.17, 0.095, -0.211, 0.187, 0.01, 2.3, 2.2],
    [0.21, 0.121, -0.229, 0.2, -0.004, 2.2, 2.15],
    [0.25, 0.144, -0.24, 0.207, -0.03, 2.1, 2.15],
    [0.3, 0.164, -0.247, 0.212, -0.04, 2.0, 2.1],
    [0.37, 0.181, -0.246, 0.213, -0.032, 2.0, 2.1],
    [0.45, 0.187, -0.231, 0.204, -0.02, 2.0, 2.05],
    [0.54, 0.181, -0.2, 0.182, -0.009, 2.0, 2.0],
    [0.62, 0.164, -0.166, 0.151, 0.0, 1.95, 2.0],
    [0.7, 0.137, -0.133, 0.115, 0.0, 1.9, 1.95],
    [0.78, 0.109, -0.103, 0.08, 0.0, 1.85, 1.9],
    [0.86, 0.082, -0.077, 0.05, 0.0, 1.8, 1.85],
    [0.92, 0.061, -0.057, 0.032, 0.0, 1.8, 1.8],
    [0.97, 0.039, -0.037, 0.022, 0.0, 1.85, 1.85],
    [1.01, 0.02, -0.019, 0.016, 0.0, 1.9, 1.9],
    [1.055, 0.006, -0.006, 0.008, 0.0, 2.0, 2.0],
  ],
  snout: 0.032,
  mouth: 0.246,
  eye: { s: 0.262, y: -0.004, r: 0.0125 },
  belly: [[0.0, 0.6, 0.05], [1.055, 0.6, 0.05]],
  color: {
    back: [0.02, 0.028, 0.038],
    flank: [0.026, 0.036, 0.048],
    belly: [0.6, 0.66, 0.68],
    fin: [0.02, 0.028, 0.038],
  },
  bumps: HEAD_KNOBS,
  dorsal: {
    at: 0.615,
    lead: [[-0.11, -0.05], [-0.02, 0.0], [0.045, 0.026], [0.1, 0.049], [0.146, 0.061], [0.172, 0.057]],
    trail: [[0.27, -0.05], [0.215, 0.0], [0.178, 0.016], [0.163, 0.033], [0.164, 0.049], [0.172, 0.057]],
    thick: [0.12, 0.13],
    fillet: 0.07,
  },
  flipper: {
    at: 0.312,
    y: -0.12,
    droop: 0.82,
    pitch: 0.2,
    lead: [[-0.088, -0.1], [-0.078, 0.0], [-0.058, 0.1], [-0.02, 0.22], [0.036, 0.34], [0.104, 0.455], [0.176, 0.555], [0.243, 0.628], [0.292, 0.655]],
    trail: [[0.078, -0.1], [0.08, 0.0], [0.092, 0.1], [0.116, 0.21], [0.152, 0.32], [0.196, 0.425], [0.244, 0.525], [0.281, 0.605], [0.292, 0.655]],
    thick: [0.105, 0.07],
    fillet: 0.04,
    knobs: [9, 0.0115],
    nicks: [13, 0.0045],
    rows: 46,
  },
  fluke: {
    at: 0.942,
    lead: [[0.0, 0.0], [0.034, 0.06], [0.084, 0.15], [0.146, 0.24], [0.216, 0.32], [0.29, 0.378], [0.342, 0.394]],
    trail: [[0.182, 0.0], [0.232, 0.035], [0.262, 0.1], [0.274, 0.18], [0.29, 0.262], [0.316, 0.34], [0.342, 0.394]],
    thick: [0.07, 0.05],
    fillet: 0.024,
    nicks: [15, 0.006],
    rows: 40,
  },
  skin: {
    id: "whale-v2",
    // vSkin: x = s, y = sudut di badan (0..1); di sirip −1 (gelap) … −2 (putih); di bawah −3 = warna titiknya dipakai apa adanya
    color: /* glsl */ `
float wS = vSkin.x, wQ = vSkin.y;
float wBlot = swNoise(vSwimLocal * vec3(9.0, 9.0, 6.0)) * 0.55 + swNoise(vSwimLocal * vec3(21.0, 21.0, 13.0) + 3.0) * 0.3 + swNoise(vSwimLocal * 47.0 + 7.0) * 0.15;
float wFine = swNoise(vSwimLocal * 58.0) * 0.6 + swNoise(vSwimLocal * 131.0 + 5.0) * 0.4;
float wPleat = 0.0, wPhase = 0.0;
if (wQ > -3.0) {
  float white;
  if (wQ >= 0.0) {
    // Leher putih; di belakang pusar tinggal bercak di bawah badan
    float shoulder = smoothstep(1.0, 0.62, length(vec2((wS - 0.318) / 0.105, (wQ - 0.655) / 0.2)) + (wBlot - 0.5) * 0.35);
    float edge = 0.535 + 0.05 * smoothstep(0.04, 0.26, wS) + 0.42 * smoothstep(0.32, 0.6, wS) + 0.5 * shoulder;
    white = smoothstep(-0.05, 0.06, wQ - edge + (wBlot - 0.5) * 0.3);
    white = max(white, smoothstep(0.5, 0.62, wBlot + 0.5 * (wQ - 0.86)) * smoothstep(0.62, 0.8, wQ) * smoothstep(0.55, 0.68, wS) * 0.9);
    // Lipatan leher: dari dagu sampai pusar, paling panjang di tengah perut
    float end = mix(0.36, 0.57, smoothstep(0.54, 0.95, wQ));
    wPleat = smoothstep(0.506, 0.535, wQ) * smoothstep(end, end - 0.08, wS) * smoothstep(0.004, 0.024, wS) * (1.0 - shoulder);
    wPhase = (wQ + 0.0045 * sin(wS * 29.0 + wQ * 11.0) + 0.012 * (swNoise(vec3(wS * 13.0, wQ * 5.0, vSwimLocal.x > 0.0 ? 1.0 : 8.0)) - 0.5)) * 26.0;
    // Dari jauh lipatannya menyatu, bukan berkedip
    wPleat *= smoothstep(0.42, 0.16, fwidth(wPhase));
  } else white = smoothstep(0.3, 0.72, -1.0 - wQ + (wBlot - 0.5) * 1.1);
  vec3 dark = vec3(0.021, 0.03, 0.041) * (0.55 + 1.0 * wBlot) * (0.8 + 0.4 * wFine);
  // Bekas luka & bintik putih di kulit gelap
  float spot = smoothstep(0.78, 0.88, swNoise(vSwimLocal * 88.0 + 2.0)) * smoothstep(0.42, 0.66, swNoise(vSwimLocal * 7.0 + 4.0));
  float scar = smoothstep(0.8, 0.92, swNoise(vec3(vSwimLocal.xy * 96.0, vSwimLocal.z * 9.0) + 9.0)) * smoothstep(0.42, 0.7, swNoise(vSwimLocal * 5.0 + 1.0));
  dark += vec3(0.16, 0.19, 0.21) * (spot * 0.75 + scar * 0.4);
  vec3 pale = vec3(0.56, 0.62, 0.64) * (0.68 + 0.5 * wFine) * (0.72 + 0.5 * wBlot);
  float groove = 0.5 + 0.5 * cos(wPhase * 6.2832);
  pale *= mix(1.0, 0.2, groove * groove * groove * groove * wPleat);
  dark = mix(dark, dark * 2.4 + 0.012, (1.0 - groove) * wPleat);
  diffuseColor.rgb = mix(dark, pale, white);
}`,
    relief: /* glsl */ `
{
  // Lekuk lipatan (m) sepanjang lingkar badan, lalu kulit yang kasar halus
  vec2 dh = 0.06 * wPleat * 3.1416 * sin(wPhase * 6.2832) * vec2(dFdx(wPhase), dFdy(wPhase));
  dh += 0.02 * vec2(dFdx(wFine), dFdy(wFine)) + 0.05 * vec2(dFdx(wBlot), dFdy(wBlot));
  normal = swTilt(normal, dh);
}`,
  },
};
