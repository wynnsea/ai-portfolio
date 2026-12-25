/*
 * Shader latar laut (three.js ShaderMaterial, satu segitiga layar penuh). Objek 3D (lumba-lumba, ikan, ubur-ubur,
 * dasar laut) digambar three.js di atasnya; shader ini hanya mengurus "dunia" yang tak terhingga:
 *
 * Di atas air:
 *   langit (gradasi, bintang berkelip, awan fbm, bulan bertekstur / matahari), laut dengan 7 gelombang tajam + riak,
 *   pantulan Fresnel, jejak kilau bulan/matahari, lentera kertas (tōrō nagashi) dengan pantulan bergetar, dan satu pulau
 *   kecil dengan pohon kelapa di cakrawala.
 * Di bawah air:
 *   warna badan air menurut kedalaman, permukaan dilihat dari bawah (jendela Snell: langit terlihat di kerucut 48°,
 *   di luarnya pantulan total), berkas cahaya (god rays) yang mengikuti arah bulan/matahari. Cahaya matahari habis di zona
 *   batial (1.000 m); di bawah itu yang ada hanya lampu selam yang dihamburkan air.
 * Saat kamera menembus permukaan, layar terbelah oleh garis air yang bergelombang.
 *
 * Warna keluar dalam ruang linear lalu lewat tone mapping & konversi sRGB bawaan three.js, jadi kabut objek 3D
 * (dihitung di dive.ts → underBase) cocok dengan latar.
 */

export const OCEAN_VERTEX = /* glsl */ `
varying vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`;

/** Warna badan air, dipakai latar di bawah dan kabut dasar laut (seabed.ts) supaya keduanya menyatu tanpa garis tepi */
export const WATER_GLSL = /* glsl */ `
uniform float uDay;
uniform float uLamp;
uniform vec3 uLampDir;

// Sama persis dengan sunAt() & underBase() di dive.ts
float sunAt(float depth) { return exp(-depth * depth / 900.0); }
vec3 underBase(float depth, float up) {
  vec3 deep = vec3(0.0003, 0.0018, 0.0055);
  vec3 midC = mix(vec3(0.001, 0.0065, 0.016), vec3(0.002, 0.024, 0.062), uDay);
  vec3 shallow = mix(vec3(0.002, 0.012, 0.026), vec3(0.008, 0.09, 0.17), uDay);
  vec3 c = deep + (midC - deep) * sunAt(depth) + (shallow - midC) * exp(-depth * 0.07);
  return c * mix(0.45, 1.9, smoothstep(-0.9, 0.9, up));
}

vec3 waterBody(float depth, vec3 rd) {
  // Lampu selam menerangi air di depannya: redup, kebiruan, paling terang di tengah sorot
  float beam = max(dot(rd, uLampDir), 0.0);
  return underBase(depth, rd.y) + vec3(0.12, 0.52, 1.0) * (0.0062 * pow(beam, 6.0) + 0.0042 * pow(beam, 26.0)) * uLamp;
}

// Vinyet lembut di tepi layar
float vignette(vec2 ndc) { return 1.0 - dot(ndc, ndc) * 0.12; }
`;

export const OCEAN_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uDusk;
uniform float uTall;
uniform vec3 uCamPos;
uniform mat4 uCamWorld;
uniform mat4 uInvProj;
uniform vec3 uLightDir;
uniform sampler2D uIsle;
uniform vec4 uIsleAt;
uniform vec2 uIsleView;

varying vec2 vNdc;
${WATER_GLSL}
const int LANTERNS = 14;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = r * p * 2.03;
    a *= 0.5;
  }
  return v;
}

vec3 lightColor() {
  return mix(vec3(0.78, 0.86, 1.0) * 0.9, vec3(1.0, 0.95, 0.86) * 1.5, uDay);
}

// ---------------------------------------------------------------- langit

// Warna udaranya saja, tanpa bintang, awan, dan piringan bulan. Cukup untuk kabut di cakrawala. d = searah cahaya atau tidak
vec3 airColor(vec3 rd, float d) {
  float y = max(rd.y, 0.0);
  vec3 nightZenith = vec3(0.002, 0.005, 0.012);
  vec3 nightHorizon = vec3(0.022, 0.05, 0.09);
  vec3 duskGlow = vec3(0.22, 0.11, 0.075);
  vec3 dayZenith = vec3(0.016, 0.105, 0.33);
  vec3 dayHorizon = vec3(0.13, 0.31, 0.51);

  vec3 col = mix(mix(nightHorizon, dayHorizon, uDay), mix(nightZenith, dayZenith, uDay), pow(y, 0.45));
  col += duskGlow * uDusk * (1.0 - uDay) * exp(-y * 14.0) * 0.55;
  return col + lightColor() * (pow(d, 24.0) * mix(0.035, 0.10, uDay) + pow(d, 2600.0) * mix(0.22, 0.9, uDay));
}

vec3 skyColor(vec3 rd, bool withStars) {
  vec3 ld = uLightDir;
  float d = max(dot(rd, ld), 0.0);
  vec3 col = airColor(rd, d);

  if (withStars && uDay < 0.99) {
    vec2 sp = rd.xz / (rd.y + 0.18) * 90.0;
    vec2 cell = floor(sp);
    vec2 jitter = hash22(cell);
    float star = hash12(cell + 7.1);
    float r = length(fract(sp) - jitter);
    float twinkle = 0.6 + 0.4 * sin(uTime * (1.5 + star * 3.0) + star * 40.0);
    float s = step(0.93, star) * smoothstep(0.09, 0.0, r) * twinkle;
    col += vec3(0.85, 0.9, 1.0) * s * smoothstep(0.02, 0.3, rd.y) * (1.0 - uDay) * 1.4;
  }

  if (rd.y > 0.0) {
    vec2 cp = rd.xz / (rd.y + 0.12) * 1.6 + vec2(uTime * 0.012, -uTime * 0.004);
    float c = fbm(cp);
    // Siang: awan baru menebal agak jauh di atas cakrawala, tempat judul hero berada
    float cover = smoothstep(0.48, 0.82, c) * smoothstep(0.08 * uDay, mix(0.25, 0.42, uDay), rd.y);
    vec3 nightCloud = vec3(0.05, 0.08, 0.12) + lightColor() * pow(d, 6.0) * 0.35;
    vec3 dayCloud = vec3(0.92, 0.95, 1.0) * (0.55 + 0.35 * c) + lightColor() * pow(d, 8.0) * 0.25;
    col = mix(col, mix(nightCloud, dayCloud, uDay), cover * mix(0.75, 0.6, uDay));
  }

  // Piringan bulan (bertekstur maria) / matahari
  float disc = smoothstep(0.99978, 0.99988, d);
  vec3 side = normalize(cross(ld, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(side, ld);
  vec2 mp = vec2(dot(rd, side), dot(rd, up)) * 70.0;
  float maria = smoothstep(0.35, 0.75, fbm(mp * 1.3 + 4.0));
  vec3 moonSurface = vec3(0.95, 0.96, 1.0) * (1.0 - maria * 0.28);
  col = mix(col, mix(moonSurface * 3.2, vec3(1.0, 0.97, 0.9) * 6.0, uDay), disc);
  return col;
}

/*
 * Pulau kelapa di cakrawala: satu bidang tegak di kejauhan. Teksturnya tiga ubin dari atas ke bawah: siang, malam, dan bentuknya.
 * uIsleAt = tengah (x), jarak, setengah lebar, tinggi (m); uIsleView = LOD di layar ini dan seberapa tampak. Garis airnya di y = 0.
 */
vec4 isle(vec3 ro, vec3 rd, float blur) {
  if (uIsleView.y < 0.004 || rd.z > -0.05) return vec4(0.0);
  float t = -(uIsleAt.y + ro.z) / rd.z;
  vec2 p = vec2((ro.x + rd.x * t - uIsleAt.x) / uIsleAt.z, (ro.y + rd.y * t) / uIsleAt.w);
  if (abs(p.x) > 0.99 || p.y < 0.0 || p.y > 0.99) return vec4(0.0);

  // Angin: pucuknya berayun pelan, daunnya bergetar sedikit; pangkal batangnya diam
  float free = smoothstep(0.22, 1.0, p.y);
  p.x += (sin(uTime * 0.7 + p.x * 2.6) * 0.011 + sin(uTime * 2.1 + p.x * 17.0 + p.y * 11.0) * 0.0035) * free;

  float lod = uIsleView.x + blur;
  float edge = 1.5 * exp2(max(lod, 0.0)) / 768.0;
  vec2 uv = vec2(p.x * 0.5 + 0.5, clamp((1.0 - p.y) / 3.0, edge, 1.0 / 3.0 - edge));
  float a = smoothstep(0.03, 0.97, textureLod(uIsle, uv + vec2(0.0, 2.0 / 3.0), lod).r);
  if (a < 0.004) return vec4(0.0);
  vec3 lit = mix(textureLod(uIsle, uv + vec2(0.0, 1.0 / 3.0), lod).rgb, textureLod(uIsle, uv, lod).rgb, uDay);
  // Gambarnya sudah berupa warna di layar: dikembalikan ke cahaya sebelum tone mapping
  vec3 c = -log(1.0 - min(pow(lit, vec3(2.2)), 0.97)) / 1.25;
  // Riak tipis yang naik-turun di tepi pasir
  float swash = 0.012 + 0.007 * sin(uTime * 0.55 + p.x * 9.0) + 0.006 * vnoise(vec2(p.x * 40.0, uTime * 0.25));
  c = mix(c, mix(vec3(0.12, 0.17, 0.23), vec3(1.0, 1.05, 1.05), uDay), 0.6 * smoothstep(swash + 0.008, swash - 0.004, p.y));
  // Jauh, jadi tersaput udara laut: langit di belakangnya sedikit tembus. Jangan memanggil skyColor() di sini, shadernya jadi
  // jauh lebih lama dikompilasi
  return vec4(c, a * uIsleView.y * mix(0.76, 0.7, uDay));
}

// ---------------------------------------------------------------- permukaan laut

float waveHeight(vec2 p) {
  float h = 0.0;
  vec2 dir = normalize(vec2(0.35, 1.0));
  float amp = 0.30;
  float freq = 0.22;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    float ph = dot(dir, p) * freq + uTime * sqrt(9.8 * freq) * 0.55 + float(i) * 1.7;
    float w = 0.5 + 0.5 * sin(ph);
    h += amp * w * w;
    dir = rot * dir;
    freq *= 1.72;
    amp *= 0.56;
  }
  return h - 0.18;
}

// Gradien ketinggian ombak (dh/dx, dh/dz). Ombak jauh dihaluskan supaya tidak aliasing.
vec2 waveGrad(vec2 p, float dist) {
  vec2 g = vec2(0.0);
  vec2 dir = normalize(vec2(0.35, 1.0));
  float amp = 0.30;
  float freq = 0.22;
  mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 7; i++) {
    float ph = dot(dir, p) * freq + uTime * sqrt(9.8 * freq) * 0.55 + float(i) * 1.7;
    float w = 0.5 + 0.5 * sin(ph);
    float dh = amp * w * cos(ph);
    g += dh * freq * dir * exp(-dist * freq * 0.06);
    dir = rot * dir;
    freq *= 1.72;
    amp *= 0.56;
  }
  float detail = exp(-dist * 0.07);
  vec2 q = p * 2.4 + vec2(uTime * 0.35, -uTime * 0.22);
  float n0 = vnoise(q);
  g += vec2(vnoise(q + vec2(0.08, 0.0)) - n0, vnoise(q + vec2(0.0, 0.08)) - n0) * (0.6 * detail);
  return g;
}

// Lentera mengapung di depan kamera (kamera menghadap −z) dan pelan-pelan mendekat
vec3 lanternPos(int i, vec3 cam) {
  float fi = float(i);
  vec2 h = hash22(vec2(fi * 3.1, fi * 7.7 + 1.3));
  float span = 54.0;
  float dist = 5.0 + mod(h.y * span + cam.z * 0.15 - uTime * 0.18, span);
  float x = (h.x - 0.5) * 26.0 + sin(uTime * 0.07 + fi) * 1.2;
  float bob = sin(uTime * 0.9 + fi * 2.3) * 0.04;
  return vec3(x, 0.16 + bob, cam.z - dist);
}

float lanternGlow(vec3 ro, vec3 rd, vec3 lp, float maxT) {
  vec3 v = lp - ro;
  float t = dot(v, rd);
  if (t <= 0.0 || t > maxT) return 0.0;
  float d2 = dot(v, v) - t * t;
  float scale = t * 0.012;
  float core = exp(-d2 / (scale * scale * 0.08 + 0.0006));
  float halo = 0.004 / (d2 + 0.004) * 0.25;
  return (core * 1.5 + halo) * exp(-t * 0.035);
}

vec3 aboveScene(vec3 ro, vec3 rd) {
  ro.y = max(ro.y, 0.03);
  vec3 ld = uLightDir;
  vec3 lc = lightColor();
  vec3 lanternCol = vec3(1.0, 0.62, 0.28);
  float lanternAmt = 1.0 - uDay;
  vec3 col;
  // Pulaunya dilihat langsung, atau lewat pantulan di air yang ada di depannya. seen = terang, pekat, kabur
  vec3 from = ro;
  vec3 to = rd;
  vec3 seen = vec3(1.0, 1.0, 0.0);

  if (rd.y < -0.0005) {
    float t = -ro.y / rd.y;
    vec3 p = ro + rd * t;
    vec2 g = waveGrad(p.xz, t);
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    n = normalize(mix(n, vec3(0.0, 1.0, 0.0), smoothstep(30.0, 140.0, t) * 0.8));

    vec3 refl = reflect(rd, n);
    refl.y = abs(refl.y);
    float cosi = clamp(dot(n, -rd), 0.0, 1.0);
    float fresnel = 0.02 + 0.98 * pow(1.0 - cosi, 5.0);

    vec3 deep = mix(vec3(0.004, 0.014, 0.026), vec3(0.008, 0.05, 0.10), uDay);
    vec3 scatter = mix(vec3(0.02, 0.07, 0.09), vec3(0.03, 0.17, 0.22), uDay);
    float crest = clamp(length(g) * 1.6, 0.0, 1.0);
    vec3 water = deep + scatter * crest * (0.4 + 0.6 * max(dot(ld, n), 0.0));
    col = mix(water, skyColor(refl, false), fresnel);

    float rl = max(dot(refl, ld), 0.0);
    // Layar tegak: teks hero memenuhi lebar layar, jadi jejak kilau diredam makin dekat ke kamera. Di layar lebar
    // kilaunya utuh; mataharinya yang ditempatkan di luar kolom teks (orbDirection di ocean-scene.ts)
    float glint = mix(1.0, 0.025, uTall * smoothstep(0.01, 0.06, -rd.y));
    col += lc * (pow(rl, mix(1400.0, 900.0, uDay)) * mix(2.4, 6.0, uDay) + pow(rl, 60.0) * mix(0.01, 0.05, uDay)) * glint;
    // Air di dekat kamera (dipandang lebih tegak) lebih pekat, termasuk pantulan bulan/matahari: teks hero tetap
    // terbaca tanpa lapisan gelap di atas halaman
    col *= mix(1.0, mix(0.68, 0.45, uDay), smoothstep(0.02, 0.17, -rd.y));

    if (lanternAmt > 0.001) {
      float pool = 0.0;
      float reflGlow = 0.0;
      vec3 rdWobble = normalize(rd + vec3(n.x, 0.0, n.z) * 0.35);
      for (int i = 0; i < LANTERNS; i++) {
        vec3 lp = lanternPos(i, ro);
        vec2 dxz = p.xz - lp.xz;
        pool += exp(-dot(dxz, dxz) * 3.5);
        reflGlow += lanternGlow(ro, rdWobble, vec3(lp.x, -lp.y, lp.z), 200.0);
      }
      col += lanternCol * (pool * 0.12 + reflGlow * 0.35) * lanternAmt;
    }
    vec3 far = normalize(vec3(rd.x, 0.001, rd.z));
    col = mix(col, airColor(far, max(dot(far, ld), 0.0)), 1.0 - exp(-t * 0.012));
    if (p.z > -uIsleAt.y) {
      from = p;
      to = refl;
      seen = vec3(mix(1.0, 0.7, smoothstep(0.02, 0.17, -rd.y)), fresnel * mix(0.82, 0.53, smoothstep(0.012, 0.06, -rd.y)), 0.8);
    }
  } else {
    col = skyColor(rd, true);
  }

  // Setelah kabut: pantulannya justru paling jelas di kaki pulau, lalu pecah oleh ombak yang mendekat
  vec4 land = isle(from, to, seen.z);
  col = mix(col, land.rgb * seen.x, land.a * seen.y);

  if (lanternAmt > 0.001) {
    float maxT = rd.y < 0.0 ? -ro.y / rd.y + 0.5 : 400.0;
    float glow = 0.0;
    for (int i = 0; i < LANTERNS; i++) glow += lanternGlow(ro, rd, lanternPos(i, ro), maxT);
    col += lanternCol * glow * lanternAmt;
  }
  return col;
}

// ---------------------------------------------------------------- bawah air

vec3 underScene(vec3 ro, vec3 rd) {
  ro.y = min(ro.y, -0.03);
  float depth = -ro.y;
  float sun = sunAt(depth) - 0.004;
  vec3 col = waterBody(depth, rd);
  if (sun < 0.0) return col; // laut dalam: tidak ada lagi yang datang dari permukaan
  vec3 ld = uLightDir;
  vec3 lc = lightColor();
  // Cahaya dibelokkan permukaan: di dalam air arahnya lebih tegak
  vec3 lu = normalize(vec3(ld.x * 0.55, 1.0, ld.z * 0.55));
  vec3 tint = vec3(0.32, 0.72, 1.0);

  // Pendar ke arah sumber cahaya, memudar dengan kedalaman
  col += lc * tint * pow(max(dot(rd, lu), 0.0), 6.0) * mix(0.02, 0.16, uDay) * exp(-depth * 0.02) * sun;

  // Permukaan dilihat dari bawah
  if (rd.y > 0.0) {
    float t = depth / rd.y;
    if (t < 160.0) {
      vec3 p = ro + rd * t;
      vec2 g = waveGrad(p.xz, t * 0.6);
      vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
      vec3 refr = refract(rd, -n, 1.333);
      // Pantulan total: dari bawah, permukaan jauh tampak seperti cermin keperakan yang bergelombang
      float crest = clamp(length(g) * 2.5, 0.0, 1.0);
      vec3 surf = underBase(max(depth - 2.0, 0.0), 0.7) * (1.1 + 1.8 * crest) + lc * tint * crest * mix(0.004, 0.03, uDay);
      if (dot(refr, refr) > 0.0) {
        // Jendela Snell: di sini langit terlihat. Makin ke tepi makin banyak yang terpantul (Fresnel), jadi batasnya halus
        vec3 r = normalize(refr);
        vec3 sky = skyColor(r, false) * 0.85 + lc * pow(max(dot(r, ld), 0.0), 180.0) * mix(1.2, 4.0, uDay);
        surf = mix(surf, sky, 1.0 - pow(1.0 - clamp(dot(r, n), 0.0, 1.0), 5.0));
      }
      col = mix(col, surf, exp(-t * mix(0.05, 0.03, uDay)) * sqrt(sun));
    }
  }

  // God rays: sampel sepanjang sinar, pola diambil dari titik masuk cahaya di permukaan. Jaraknya tetap untuk semua
  // piksel: tiap lapisan sudah mulus sendiri, sedangkan jarak yang diacak per piksel terlihat seperti anyaman kain
  float rays = 0.0;
  for (int i = 0; i < 10; i++) {
    float ti = float(i) * 1.9 + 1.4;
    vec3 p = ro + rd * ti;
    if (p.y > 0.0) break;
    vec2 sp = p.xz + lu.xz * (-p.y / lu.y);
    float n = vnoise(sp * 0.42 + vec2(uTime * 0.05, uTime * 0.03)) * 0.6 + vnoise(sp * 1.05 - uTime * 0.07) * 0.4;
    rays += smoothstep(0.5, 0.9, n) * exp(-ti * 0.075) * exp(p.y * 0.02) * smoothstep(0.0, -1.2, p.y);
  }
  col += lc * mix(tint, vec3(0.10, 0.58, 1.0), uDay) * rays * mix(0.035, 0.085, uDay) * sun;
  return col;
}

void main() {
  vec4 v = uInvProj * vec4(vNdc, 1.0, 1.0);
  vec3 rd = normalize((uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz);
  vec3 ro = uCamPos;

  // Garis air: saat kamera dekat permukaan, setiap piksel memilih dunia atas/bawah dari titik dekat lensa
  float near = smoothstep(1.4, 0.0, abs(ro.y));
  vec3 q = ro + rd * 0.35;
  float side = q.y - waveHeight(q.xz) * near;
  vec3 col = side >= 0.0 ? aboveScene(ro, rd) : underScene(ro, rd);
  col += vec3(0.55, 0.78, 0.9) * exp(-abs(side) * 90.0) * near * 0.5;

  col *= vignette(vNdc);

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash12(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
}
`;
