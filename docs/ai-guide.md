# Panduan AI untuk Repo Portfolio Wynnsea

Dokumen ini wajib dibaca AI mana pun (Claude, Gemini, Codex, Cursor, dll.) sebelum mengubah repo ini.
Tujuannya satu: siapa pun yang mengerjakan, hasilnya terlihat dan terasa seperti dibuat orang yang sama.
Kalau ada aturan di sini yang bentrok dengan kebiasaanmu, **ikuti dokumen ini**.
Kalau kamu menemukan pola baru yang layak jadi aturan, perbarui dokumen ini di commit yang sama.

---

## 1. Ini proyek apa

Portfolio pribadi Wynnsea di **wynnsea.my.id**, sekaligus "pelabuhan" (港) untuk seluruh ekosistem Wynnsea:

| Produk | Domain | Repo / folder | Keterangan |
|---|---|---|---|
| Portfolio & SEA AI | wynnsea.my.id | `~/Documents/project/ai-portfolio` (repo ini) | Profil, proyek, blog, chatbot SEA AI, Job Match |
| Panel admin | admin subdomain (`ADMIN_HOST`) | repo ini, `app/admin` | CRUD konten + Shop (Template, Pesanan) |
| Wynnsea Templates | templates.wynnsea.my.id | `~/Documents/project/wynnsea-template` | Toko template, berbagi database Supabase dengan repo ini |
| Delphin AI | delphin.wynnsea.my.id | `~/Documents/project/delphin-ai-chat` | Asisten AI. Tamu hanya memakai model dasar; model lain dan kirim gambar butuh login (akun lewat undangan) |
| Photobooth | photobooth.wynnsea.my.id | `~/Documents/project/photobooth` | Photobooth di browser |
| Photo Template | phototemplate.wynnsea.my.id | `~/Documents/project/phototemplate` | Studio template foto |
| Synseafy | music.wynnsea.my.id | `~/Documents/project/synseafy` | Pemutar musik. **Tidak lagi ditampilkan** di section Ekosistem; hanya dipakai fitur musik SEA AI |
| Aplikasi Flutter | – | `~/Documents/flutter-project` | Ditampilkan sebagai **Proyek**, bukan sebagai produk ekosistem |

Catatan penting:
- WynnDiff adalah service di balik UI aplikasi Wynnsea Agent, bukan produk tersendiri. Jangan tampilkan sebagai produk ekosistem.
- Urutan di section Ekosistem (keputusan user): Delphin AI, Photobooth, Photo Template, Wynnsea Templates.
- Migrasi SQL untuk **kedua** repo (portfolio dan toko) disimpan di `supabase/migrations/` repo ini.

## 2. Stack dan aturan wajib

- **Next.js 16** (versi baru dengan breaking changes). Sebelum menulis kode Next, baca panduan terkait di `node_modules/next/dist/docs/`. Jangan mengandalkan ingatan soal API Next.
  - `cacheComponents: true` dan `partialPrefetching` aktif di `next.config.ts`. Data publik di-cache di server lewat `'use cache'` + `cacheLife` + `cacheTag` di `lib/public-api-cached.ts` (`lib/public-api.ts` tetap murni karena di-import dinamis oleh komponen client).
  - Routing subdomain admin ada di `proxy.ts` (pengganti `middleware.ts`).
  - Halaman publik ada di route group `app/(site)`.
- **React 19**, **TypeScript** strict, **Tailwind CSS v4** (token di `@theme` dalam `app/globals.css`, tidak ada `tailwind.config`).
- **Supabase** (Postgres + RLS + pgvector). Klien: `lib/supabase/client.ts` (browser) dan `lib/supabase/server.ts` (server).
- **AI**: Gemini lewat `@google/genai`, LangChain/LangGraph untuk graph SEA AI dan agen blog. Detail di bagian 6.
- **Animasi**: `motion` (`motion/react`) dan `lenis` (smooth scroll).
  - **GSAP + ScrollTrigger** (`gsap`, `@gsap/react`) khusus untuk scroll pinning, misalnya section Proyek di `components/projects/projects-pinned.tsx`. Pakai `useGSAP` dengan `scope`, sambungkan Lenis lewat `lenis.on("scroll", ScrollTrigger.update)`, dan sediakan versi tanpa pin untuk `prefers-reduced-motion`. Animasi masuk/hover tetap pakai `motion`.
- Validasi input: `zod`. Ikon: `lucide-react`.
- **three.js** hanya untuk laut 3D (`components/ocean/`), dipasang sekali di `SiteChrome` untuk semua halaman publik dan
  dimuat dengan `import()` dinamis. Jangan mengimpornya secara statis dari komponen halaman.
- Jangan menambah dependency tanpa alasan kuat. Kalau perlu, sebutkan alasannya ke user.

Perintah:

```bash
npm run dev      # pengembangan
npm run lint     # eslint
npx tsc --noEmit # cek tipe
npm run build    # wajib lolos sebelum dianggap selesai
```

`AGENTS.md` berisi blok yang ditulis otomatis oleh `next dev` (antara penanda `BEGIN/END:nextjs-*`). Jangan hapus atau ubah blok itu.

## 3. Peta folder

```
app/
  (site)/[lang]/       halaman publik per bahasa: /, /blog/[slug], /projects/[slug], /activities (galeri), /activities/[slug]
                       (Inggris tanpa prefix, /id, /ja; lihat bagian 7a); error.tsx = halaman yang gagal ditampilkan
  admin/(auth|panel)/  panel admin: login, dashboard, proyek, sertifikasi, kegiatan, artikel,
                       agen-blog, pesan, pengaturan, bantuan, shop/template, shop/pesanan
  api/                 contact, explain, job-match, search, sea, tldr, visit,
                       admin/blog-agent, cron/blog-agent
  globals.css          token desain (@theme), font, utilitas (text-outline, kelas laut, dll.)
  fonts.ts             definisi font, dipakai layout.tsx dan global-error.tsx
  global-error.tsx     jaring terakhir kalau kerangka situsnya sendiri yang gagal: membawa html, gaya, dan font sendiri
components/
  *-section.tsx        satu file per section homepage
  motion/              Reveal, Parallax, ParallaxMedia, presence (Collapse, Swap), useReduced, IdleLoops,
                       wave-ride.ts + arrival.tsx (pindah halaman terbawa ombak)
  providers/           smooth scroll (Lenis), intro/preloader, scroll manager, site settings
  admin/               shell, crud-page (generik), resources (konfigurasi tiap menu), ui
  ocean/               laut 3D semua halaman publik (three.js) dan komponen bertema laut, lihat bagian 5
  page-content.tsx     kerangka isi semua halaman publik: Suspense + kerangka tunggu, IdleLoops, Arrival
  detail-parts.tsx     bagian bersama halaman detail: DetailNav, BackArrow, MetaPanel, SectionLabel, NextDive
  not-found-content.tsx, error-content.tsx, water-cursor.tsx, preloader.tsx
  wave.tsx, wave-dolphin.tsx, dolphin-mascot.tsx   sudah tidak dipakai (sisa tampilan lama)
lib/
  site.ts              data statis situs + menu navbar
  scroll.ts            posisi gulir bersama (`scrollTop`) dan lompatan tenang ke section (`glideTo`)
  ecosystem.ts         daftar produk section Ekosistem
  public-api.ts        pembacaan data publik dari Supabase (ter-cache)
  projects.ts, posts.ts, certifications.ts, activities.ts
  admin/               api.ts (map resource → tabel), data, content, nav, blog-agent
  ai/                  RAG, embedding, sea-graph, job-match, blog-agent, model LLM
  contact-guard.ts, rate-limit.ts  anti spam (Turnstile + rate limit)
public/images/
  projects/<slug>.webp   cover proyek
  ecosystem/<id>.webp    screenshot produk ekosistem
  og/<bahasa>.jpg        gambar pratinjau tautan (1200×630)
  sea/                   tekstur laut buatan sendiri: pulau kelapa, buih ombak, tulisan di pasir (format: bagian 5)
public/cursors/        kursor buatan sendiri: SVG 32×32 + WebP 64×64 untuk Safari
supabase/migrations/   file SQL bernomor tanggal (YYYYMMDDHHMMSS_nama.sql)
docs/                  dokumen ini + brief lain
```

## 4. Data dan backend

- Semua konten (proyek, sertifikasi, kegiatan, artikel, pesan, pengaturan, template toko, pesanan) ada di Supabase.
- **RLS aktif di semua tabel.** Baca publik hanya untuk baris berstatus terbit. Tulis hanya untuk admin lewat fungsi `is_admin()` (tabel `admins`).
- **Migrasi dijalankan manual** oleh user di Supabase Dashboard → SQL Editor. Jangan menganggap migrasi sudah jalan.
  Buat file baru di `supabase/migrations/` dengan nama `YYYYMMDDHHMMSS_deskripsi.sql`, tulis komentar singkat di atasnya tentang isinya dan cara menjalankannya, dan buat aman dijalankan ulang (`if not exists`, `on conflict ... do update`). Setelah selesai, beri tahu user bahwa SQL perlu dijalankan.
- Status konten memakai string Indonesia: `Terbit`, `Draft`, `Arsip`. Status pesanan: `PENDING`, `PAID`, `EXPIRED`.
- Admin CRUD berbasis konfigurasi:
  1. Map resource → tabel/kolom di `lib/admin/api.ts`.
  2. Kolom tabel, filter, dan form di `components/admin/resources.tsx`.
  3. Halaman di `app/admin/(panel)/<menu>/page.tsx` hanya merender konfigurasi itu.
  4. Menu sidebar di `lib/admin/nav.ts`.
  Jangan membuat halaman CRUD custom kalau `crud-page.tsx` bisa dipakai.
- Kontrak API yang lebih detail: `docs/BACKEND-API-BRIEF.md`.

### Variabel lingkungan

Nama diambil dari `.env.example`. **Jangan pernah membaca, mencetak, atau menyalin nilai dari `.env.local`.**

| Nama | Sisi | Fungsi |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | publik | klien Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | server saja | operasi admin, melewati RLS |
| `GEMINI_API_KEY` | server saja | semua fitur AI |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | publik / server | anti bot form kontak |
| `RESEND_API_KEY`, `CONTACT_NOTIFY_EMAIL` | server saja | notifikasi email |
| `CRON_SECRET` | server saja | proteksi `/api/cron/*` |
| `ADMIN_HOST`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SHOP_URL` | konfigurasi | domain |

Kunci tanpa awalan `NEXT_PUBLIC_` tidak boleh dipakai di komponen client.

## 5. Sistem desain situs publik

### Warna (token Tailwind)

| Token | Hex | Pakai untuk |
|---|---|---|
| `primary` | #2a5677 | teks utama, tombol, footer |
| `secondary` | #4d7087 | teks pendukung, label |
| `tertiary` | #eaf4fa | latar section bergantian |
| `accent` | #a7d8f2 | aksen dan highlight. **Bukan untuk teks di atas putih** |
| `abyss` | #050d16 | air tergelap: preloader, latar overscroll, teks di atas tombol putih |
| `deep` | #0d2a40 | air dalam: gradasi panel dan bingkai kaca |
| `lagoon` | #1d6a96 | air yang masih terkena cahaya: rona di atas foto, titik status |
| `lantern` | #ffb067 | cahaya lentera: aksen hangat kecil (dock, tali penyelam, footer) |
| `buoy` | #ff4d42 | pelampung merah: **hanya** titik "ketemu" di sonar Job Match |
| `line` | #d6e8f2 | garis, border, ring |
| `white` | #ffffff | latar section bergantian |
| `foam` | #ffffff | putih asli di dalam `.sea-ink` (tempat `white` ditimpa) |

Jangan memakai warna hex langsung atau palet Tailwind lain (`blue-500`, `gray-*`) di situs publik. Pengecualian yang sudah ada: chip status "Live" memakai `emerald`.
Di atas laut (`.sea-ink`) nilai token berubah: `primary` jadi teks terang, `white` jadi kaca gelap, dan `secondary` lebih terang
lagi di mode siang karena airnya lebih cerah. Bayangan di atas laut memakai hitam atau `abyss`, bukan warna primary.

### Tipografi

| Kelas | Font | Pakai untuk |
|---|---|---|
| `font-sans` (default) | Inter Tight | UI, judul section besar |
| `font-display` | Instrument Serif | judul display tertentu |
| `font-heading` | Young Serif | h3 |
| `font-serif` | Lora | isi artikel / teks panjang |
| `font-jp` | Mincho | kanji dekoratif |

Judul besar selalu `font-light` dengan tracking negatif. Label kecil selalu huruf besar dengan tracking lebar.

### Tema laut dan Jepang

Identitas visual situs: laut yang tenang + kanji Jepang.
- Tiap section punya **satu kanji besar outline** di latar (kelas `text-outline font-jp`) yang bergerak pelan lewat `Parallax`. Kanji dipilih sesuai makna section, dan maknanya ditulis di komentar, misalnya `{/* Kanji 作品 ("karya") di latar belakang */}`.
- Kanji yang sudah dipakai: 作品 karya, 資格 kualifikasi, 活動 kegiatan, 書 menulis, 適合 cocok, 海 laut (Ekosistem), 迷 tersesat (404), 嵐 badai (error). Jangan memakai ulang kanji yang sama untuk section baru.
- Proyek dan produk punya field `kanji` sendiri untuk dekorasi kartu.
- **Semua halaman publik berada di dalam satu laut.** `SeaBackdrop` (dipasang di `SiteChrome`) menggambar laut 3D di belakang
  halaman dan tidak dimuat ulang saat pindah halaman: kamera "berenang" ke kedalaman halaman berikutnya (`travelTo`).
  Homepage mulai di atas air lalu menyelam sampai titik terdalam **Palung Mariana** (10.935 m) di footer. Halaman lain langsung
  di dalam air dan berakhir di dasar lautnya sendiri yang lebih dangkal: makin panjang halamannya makin dalam (`diveRange()`),
  jadi pengukur kedalaman selalu penuh dari atas sampai bawah. Kedalaman awalnya ada di `diveStart()` (`dive.ts`):

  | Halaman | Mulai | Suasana |
  |---|---|---|
  | `/` | di atas air | langit, bulan/matahari, lentera, lumba-lumba melompat |
  | `/projects/*` | −6 | tepat di bawah permukaan, bersama lumba-lumba |
  | `/activities*` | −13 | di tengah kawanan ikan |
  | `/blog/*` | −34 | zona senja: gelap dan tenang untuk membaca, paus melintas |
  | 404 | dasar palung | kanji 迷 ("tersesat"), angka 0 = gelembung |
  | error | mengikuti halaman yang gagal | kanji 嵐 ("badai"), judul beriak, tombol coba lagi |

  Zona mengikuti pembagian oseanografi: cahaya (sampai 200 m), senja (1.000 m), batial (4.000 m), abisal (6.000 m), hadal
  (sampai dasar palung). Cahaya matahari habis di 1.000 m (`sunAt()`); lebih dalam dari itu yang terlihat hanya hewan yang
  bercahaya sendiri dan yang kena lampu selam. **Penghuni baru ditaruh di zona tempat ia memang hidup**; daftar kedalamannya
  ada di kepala `ocean-scene.ts` dan `deep-sea.ts`.

  | File di `components/ocean/` | Isi |
  |---|---|
  | `sea-backdrop.tsx`, `ocean-world.tsx` | pemasangan, kanvas, loop render, hemat daya |
  | `gpu.ts` | menunggu kartu grafis senggang tanpa membekukan halaman (`gpuIdle`), kabar laut sudah tampil atau tidak tersedia (`seaReady`) |
  | `ascent.ts` | adegan pembuka: ketinggian kamera saat naik dari dasar palung, dibaca bersama oleh `preloader.tsx` dan adegan laut |
  | `ocean-scene.ts` | kamera, cahaya, kabut, penghuni dekat permukaan, paus |
  | `deep-sea.ts`, `deep-life.ts` | penghuni laut dalam & kapan mereka tampil; bentuk siphonophore, gurita dumbo, ikan siput, amphipoda |
  | `seabed.ts` | dasar laut: Palung Mariana (homepage & 404) dan dataran untuk halaman lain, lengkap dengan lentera batu dan tulisan "Let's talk" di pasirnya |
  | `ocean-shader.ts` | latar tak terhingga: langit, permukaan, pulau kelapa di cakrawala, bawah air, god rays |
  | `texture.ts` | membuka gambar dari `public/` jadi tekstur tanpa menahan halaman (baris pertama gambar = v 0) |
  | `cetacean.ts` | pembuat bentuk, kulit, dan pantulan lumba-lumba & paus (prosedural, tanpa berkas model) |
  | `whale.ts` | bentuk & motif kulit paus bungkuk |
  | `swimmer.ts`, `leap.ts` | cara mereka berenang; jalur bernapas & melompat di hero |
  | `life.ts` | cipratan air, ikan (sarden & ikan lentera), salju laut, gelembung |
  | `jelly.ts` | satu model ubur-ubur 3D untuk semua: 6 jenis liar (`JELLY_LOOKS`) dan SEA AI (`SEA_AI_LOOK`) |
  | `jelly-bloom.ts` | kawanan ubur-ubur liar di laut dalam (y −50 sampai −114), jenis & tempatnya acak tiap kunjungan |
  | `free-jelly.tsx`, `roam.ts`, `jelly-view.ts` | ubur-ubur SEA AI yang berenang di atas halaman: perilaku, arah renang, dan kanvasnya |
  | `dive.ts` | pemetaan scroll → kedalaman, dipakai adegan **dan** `depth-gauge.tsx` |
  | `surface.tsx`, `sea-fx.tsx` | `Surface` (naik dari kedalaman), `TiltCard`, `Caustics`, `Bubbles`, `Ping` (tanda memuat) |
  | `porthole.tsx`, `iris.tsx` | `Porthole` (gambar besar), `GlassFrame` (foto kecil), `Iris` (gambar terbuka dari tengah) |
  | `ripple-title.tsx`, `dive-line.tsx` | judul halaman yang beriak; tali penyelam untuk isi berurutan di halaman detail |

  - `underBase()` dan `sunAt()` ada dua salinan (`dive.ts` dan `WATER_GLSL` di `ocean-shader.ts`); harus sama, kalau tidak
    warna kabut objek tidak menyatu dengan latar.
  - Warna `.ocean-fallback` di `globals.css` diukur dari adegan 3D. Kalau warna langit atau air di shader berubah, ukur ulang,
    termasuk versi layar tegaknya.
  - Kelas CSS: `sea-glass` (panel), `sea-panel` (menu, dialog, chat), `sea-sheet` (artikel panjang), `tide` (pengganti garis
    lurus), `bead` (penanda daftar), `air-bubble`, `pearl`, `sea-chart` (cover tanpa gambar), `dive-rope`, `sea-float`.
  - Ubur-ubur dan ikan bisa lewat tepat di belakang tulisan. `text-secondary` di dalam `.sea-ink` punya `text-shadow` gelap
    untuk itu; jangan dihapus, dan jangan menaikkan `uGlow` di `jelly-bloom.ts` tanpa mengukur ulang kontras teks kecil.
  - **"Let's talk" di footer digores di pasir**, bukan teks HTML, dan sama di semua bahasa (keputusan user). `Ground.write()` di
    `seabed.ts` mengatur letaknya: sebaris di layar lebar, dua baris di layar tegak. Pasir di sekitarnya diratakan (`relief`) dan
    batu digeser dari sana (`clearOf`). Ruang kosongnya di halaman adalah padding bawah `contact-footer.tsx`; jangan diisi. Halaman
    404 tidak punya footer, jadi pasirnya polos. Teksturnya `sea/lets-talk.webp`: dua ubin (atas "Let's", bawah "talk"), R dan G =
    kemiringan pasir, B = tinggi, 127,5 = datar.
  - `Caustics` jangan dipasang di atas screenshot yang isinya perlu dibaca (mis. Ekosistem): cukup muncul tipis saat hover.
  - Lumba-lumba dan paus digerakkan lewat **kepalanya saja** (`follow` untuk jalur pasti, `chase` untuk mengejar titik); badan
    mengikuti jejaknya, jadi jangan memutar mesh-nya langsung. Pemandu berganti peran (beraksi di hero ↔ menemani kamera)
    hanya saat seluruh badannya di dalam air, sedangkan keluarga lumba-lumba tetap di kedalamannya dan tertinggal saat halaman
    digulir. Setelah mengubah shader kulitnya, naikkan `customProgramCacheKey` (paus: `skin.id`).
  - **Pausnya paus bungkuk** sepanjang ±18 m, meniru foto pilihan user: sirip dada panjang menggantung, leher putih berlipat,
    punggung gelap, memenuhi layar. Ia melintas di antara ±60 dan 760 m dan ikut menyelam pelan bersama pengunjung supaya
    seluruh badannya sempat terlihat (`moveWhale`). Kecerahan kulit putihnya dibatasi supaya teks di atasnya tetap terbaca.
  - **Di dalam `.sea-ink`, `white` berarti kaca gelap.** Untuk putih asli pakai token `foam` (`text-foam`, `ring-foam/20`).
  - Semua section dan halaman berada **langsung di atas laut**, tanpa latar sendiri dan tanpa ombak pemisah. Kelas `sea-ink`
    dipasang di section homepage atau di `<main>` halaman detail. Elemen yang harus tetap berpalet terang diberi `sea-keep`.
    `<main>` halaman detail juga memakai `overflow-x-clip`, karena panel yang masuk dari samping melebarkan halaman.
  - Setelah hero, eksposur adegan diturunkan (`ocean-scene.ts`) dan air memang makin gelap ke bawah, supaya teks tetap
    kontras. Jangan menambah lapisan gelap sendiri.
  - Mode **malam (default) / siang** disimpan di `<html data-sea>` + localStorage (`sea-mode.ts`), diganti lewat bulan/matahari
    di hero dan berlaku di semua halaman. Warna yang beda per mode memakai varian `night:` dan `day:`. Mode siang lebih rawan
    kurang kontras, jadi selalu cek keduanya. Warna bilah browser di HP: `seaThemeColor` di `lib/site.ts`.
  - Hemat daya wajib dijaga: resolusi render diturunkan, kualitas turun otomatis saat FPS rendah, render berhenti saat tab
    tersembunyi, penghuni di luar zona kamera disembunyikan, HP memakai model & jumlah partikel lebih sedikit, dan reduced
    motion = frame diam. Jangan menambah post-processing.
  - Navbar selalu memakai `sea-ink` dengan latar pekat (`bg-white`). Di homepage desktop, setelah melewati hero, bar atas
    diganti **dock bawah** (menu + titik lentera di section aktif + tombol kembali ke atas).
  - **Preloader = naik dari dasar Palung Mariana.** Selama laut 3D disiapkan layarnya gelap: salju laut di sorot lampu selam dan
    angka kedalaman besar yang berkurang mengikuti kemajuan memuat. Begitu siap, gelapnya memudar dan kamera laut yang asli naik
    melewati ikan & lumba-lumba, menembus permukaan, lalu menunduk ke cakrawala hero. Angkanya tenggelam tepat di tempat judul muncul.
    - Hanya untuk yang membuka **homepage** langsung, sekali per sesi. Tidak diputar di halaman lain, saat pindah halaman, pada
      tautan ke satu section, dengan reduced motion, atau kalau saklarnya dimatikan di admin (`intro-provider.tsx`).
    - Klik, gulir, Esc, Enter, atau spasi melewatinya. Jangan beri tombol "lewati" yang terlihat, logo, atau teks lain.
    - Sebelum lautnya siap jangan menaruh gerakan yang harus mulus di sana: menyiapkan shader menahan kartu grafis, jadi animasi
      apa pun ikut tersendat. Itu sebabnya layarnya gelap dan tenang dulu.
    - Tanpa WebGL, koneksi lambat, atau lebih dari 6,5 detik: layar gelapnya memudar ke hero, lautnya menyusul. Kalau JavaScript
      gagal dimuat, preloadernya lepas sendiri setelah 8 detik.
- **Pindah halaman = terbawa ombak** (`components/motion/wave-ride.ts`). Isi halaman lama tersapu, buih lewat di depannya, isi
  halaman baru hanyut masuk lalu tenang; semuanya sekitar satu detik. Tombol kembali: ombaknya datang dari arah sebaliknya.
  - Semua tautan ke halaman lain sudah ikut lewat `scroll-manager.tsx`, cukup pakai `<Link>` biasa. Yang memanggil `router.push`
    sendiri harus dibungkus `rideTo(href, () => router.push(href))`. Tidak dipakai saat ganti bahasa, tombol kembali milik browser,
    dan reduced motion.
  - Tautan ke halaman detail (proyek, artikel, kegiatan) diberi `prefetch`, supaya isinya sudah ada saat ombaknya lewat. Next tidak
    mengambilnya lebih awal di `npm run dev`, jadi di sana perpindahannya lebih lama sekitar setengah sampai satu detik.
  - Halaman baru harus memakai `PageContent`; `Arrival` di dalamnya memberi tahu ombak bahwa isinya sudah datang.
  - Hanya `translate`, `rotate`, dan `opacity` pada potongan isi yang terlihat. Jangan memberi transform pada `<main>`: section yang
    disematkan GSAP ikut bergeser.
  - Kerangka tunggu (`page-skeleton.tsx`, kelas `page-wait`) baru muncul setelah 0,9 detik. Jangan menambah layar memuat lain.
  - `sea/foam.webp` adalah hasil simulasi air dengan tepi depan ombak di sisi kiri; diambil setelah halaman pertama selesai dimuat.
- Easing standar: `ease-expo` (cubic-bezier 0.16, 1, 0.3, 1). Durasi transisi biasanya 500 ms untuk hover dan 1000 sampai 1200 ms untuk gerakan besar.
- **Lompat ke section selalu lewat `glideTo()`** (`lib/scroll.ts`): menu, tombol hero, panah ke atas, pencarian, SEA AI. Makin
  jauh makin lama (paling lama 4 detik), berangkat dan berhentinya pelan. Jangan memanggil `lenis.scrollTo` dengan durasi sendiri.
- **Tautan langsung ke section** (`/id#job-match` dibuka dari luar) mendarat tanpa animasi. `scroll-manager.tsx` mencocokkan ulang
  posisinya selama halaman masih memanjang, dan isinya ditahan (`<html data-landing>`) sampai posisinya benar supaya hero tidak
  sempat muncul dulu.
- Tautan kembali memakai `BackArrow` (panah berekor garis air) di dalam tautan berkelas `group`, tanpa lingkaran atau kotak.
- **Kursor buatan sendiri**, bukan bawaan sistem: panahnya lumba-lumba dari logo (moncong = titik klik), di atas tautan & tombol
  ia berwarna toska dengan percikan air, isian memakai garis berujung ekor lumba-lumba. Token `--cursor-*` di `@theme`,
  aturannya di layer `base` dalam `globals.css`, jadi tautan, tombol, dan isian baru otomatis ikut. Untuk keadaan khusus pakai
  `cursor-zoom` dan `cursor-blocked`, bukan `cursor-zoom-in` / `cursor-not-allowed` bawaan. Ukurannya jangan lebih dari 32×32
  (lebih besar = browser menolaknya di tepi layar) dan jangan diganti elemen yang mengejar mouse. Admin memakai kursor biasa.
- Scrollbar disembunyikan. Ada jejak air di belakang kursor dan preloader; jangan menambah efek kursor atau loader lain.
- **Logo lumba-lumba hanya untuk ikon tab browser** (`app/favicon.ico`, `app/icon.png`; tetap ICO/PNG karena browser tidak
  menerima WebP di sana). Navbar tetap teks Wynnsea saja, tanpa ikon di sampingnya.
- **Semua yang muncul setelah diklik wajib punya animasi masuk & keluar** (dropdown, popup, panel, pesan error, isi tab).
  Pakai `AnimatePresence` + `motion`, atau helper di `components/motion/presence.tsx`:
  `Collapse` (buka/tutup dengan tinggi + fade; jarak pakai padding di `className`), `Swap` (fade silang saat isi berganti),
  dan `useLastValue` (isi tetap terlihat selama animasi keluar). Jangan render `{open && <div/>}` tanpa animasi.
- Jangan menampilkan skeleton/kerangka hasil sebelum pengguna melakukan apa pun; cukup ikon + ajakan singkat.

### Pola section homepage (wajib diikuti)

Kerangka section tetap sama di semua section:

```tsx
<section id="nama" className="sea-ink relative overflow-hidden py-28 md:py-40">
  {/* Kanji 例 ("makna") di latar belakang */}
  <Parallax offset={200} className="text-outline pointer-events-none absolute -right-[4vw] top-[4%] select-none font-jp text-[44vw] leading-none md:text-[30vw]">
    <span aria-hidden>例</span>
  </Parallax>

  <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
    <NamaHeader label="09 / Nama" title="Judul" count={items.length} description="..." />
    <div className="mt-16 md:mt-24">{/* isi */}</div>
  </div>
</section>
```

**Header pembuka tiap section sengaja berbeda-beda** (layout + gerak GSAP) dan semuanya ada di
`components/section-headers.tsx`:

| Section | Komponen | Karakter |
|---|---|---|
| 02 Tentang Saya | `AboutHeader` | label + judul Jepang dipisah garis, judul editorial (kata pertama tegak, sisanya miring) tanpa foto, daftar fakta di kanan |
| 03 Proyek | `ProjectsHeader` | pindaian sonar: cincin jarak menyebar dari belakang judul, jumlah proyek & rentang tahun sebagai pembacaan alat |
| 04 Ekosistem | `EcosystemHeader` | judul naik dari garis air dengan pantulan bergaris (wadah dibalik `-scale-y-100`), kanji produk jadi pelampung |
| 05 Kredensial | `CertificationsHeader` | kolom kiri sticky di samping daftar `CertRow`, label scramble, segel mutiara 証 dengan cincin teks yang berputar ikut scroll |
| 06 Job Match | `JobMatchHeader` | rata tengah: "Job" dan "Match" ditarik garis ke simpul SEA AI (海) yang berdenyut seperti sonar |
| 07 Kegiatan | `ActivitiesHeader` | jumlah kegiatan sebagai turus 正 yang digambar coretan demi coretan, deskripsi di kanan atas |
| 08 Blog | `BlogHeader` | deretan gelembung: gelembung naik satu per satu, judul diketik ke dalamnya, kursor berkedip di gelembung berikutnya |

Baris foto kegiatan (`components/activities/activity-rows.tsx`) sengaja miring berlawanan: baris atas `-rotate-[2.5deg]`
(kanan atas ke kiri bawah), baris bawah `rotate-[1.2deg]` (kiri atas ke kanan bawah, lebih landai).

Untuk section baru, **buat varian header baru** di file itu, jangan menyalin varian yang sudah ada. Aturan bersamanya:
- Tetap ada label `NN / Nama` (`text-xs uppercase tracking-[0.25em] text-secondary`), satu `h2`, dan deskripsi singkat.
- **Jumlah item jangan tampil sebagai angka dua digit besar tanpa satuan**; mudah tertukar dengan nomor section.
  Pakai `(04)` kecil di samping judul, atau teks bersatuan dari `fmtCount(dict.<section>.count, n)` ("5 projects", "6 kegiatan").
- **Jangan menumpuk dua ukuran teks** (`${titleClass} text-[...]`): urutan CSS Tailwind tidak mengikuti urutan class, jadi
  salah satunya kalah diam-diam. Butuh ukuran lain? Pakai `titleStyle` + ukuran sendiri. Judul berhuruf Jepang yang panjang
  (mis. プロジェクト) perlu ukuran lebih kecil (`isCjk`).
- Pakai helper `useHeaderMotion` (animasi hanya jalan di `prefers-reduced-motion: no-preference`) dan `splitReveal` (SplitText).
  Tanpa animasi, header harus tampil lengkap (cek dengan reduced motion).
- Animasi masuk dipicu sekali (`enter(root)`); efek scrub dipakai tipis. Animasi berulang (mis. denyut sonar) dijeda lewat
  `ScrollTrigger` `onToggle` saat header tidak terlihat. Elemen dekoratif `aria-hidden`.
- Plugin GSAP diimpor dari `lib/gsap.ts`, bukan langsung dari `gsap/*`.

### Hero

`components/hero.tsx`: **tanpa foto**. Laut 3D adalah visual utamanya. Isi di kiri bawah: pill ketersediaan, judul serif
besar (baris kedua miring), perkenalan singkat, dua tombol ("Lihat karya" ke #projects, "Tanya SEA AI"), dan statistik.
"Tanya SEA AI" **turun dulu ke section berikutnya**, tempat ubur-uburnya hidup, baru membuka chat (event `sea:open`).
Di kanan, lumba-lumba 3D muncul bernapas lalu melompat (`leap.ts`). Lompatannya sengaja tegak supaya muat di ruang kosong di
samping judul; di layar tegak ia di tengah, di atas judul. Lumba-lumba itu murni pemandangan: **jangan beri balon kata,
label, atau area klik**.
Di cakrawala, di kanan judul, ada **pulau kecil dengan pohon kelapa** yang sengaja terlihat jauh, juga murni pemandangan. Ia
digambar shader latar (`isle()` di `ocean-shader.ts`; letak dan jaraknya di `resize()` `ocean-scene.ts`), jadi ikut kabut udara,
terpantul di ombak, dan daunnya bergoyang pelan. Gambarnya `sea/island.webp`: tiga ubin 512×256 dari atas ke bawah, yaitu siang,
malam, dan bentuknya (putih = pulau); satu ubin = 30×15 m dengan garis air di tepi bawah.
Judul harus selalu pas dua baris (Jepang di HP boleh tiga): ukurannya dihitung dari `TITLE_EM` di `hero.tsx`, yaitu lebar baris
terpanjang per bahasa. Ukur ulang kalau teks judulnya diganti, supaya tidak naik ke balik navbar di layar pendek.
Tema malam/siang diganti dengan **mengklik bulan/matahari**: bulan berubah jadi matahari dan menyeberang ke sisi langit
seberang (layar lebar: kiri atas → kanan atas; layar tegak: kebalikannya). Jangan beri tombol, cincin, glow, atau efek apa pun di atasnya:
`data-sky-orb` hanya area klik tak terlihat yang ditempelkan `ocean-world.tsx` (posisi diatur `orbDirection()` di
`ocean-scene.ts`; posisi CSS awalnya di `hero.tsx` harus mengikuti rumus yang sama). Matahari di layar lebar sengaja berada di kiri
teks "Gulir ke bawah" supaya kilaunya tidak menimpa teks itu; di layar tegak cakrawala dinaikkan (`HERO_PITCH_TALL`). Bulan CSS di dalamnya hanya tampil
saat adegan 3D tidak tersedia (`<html data-ocean-off>`).
Animasi masuk menunggu preloader selesai (`useIntro().done`). Kalau teksnya sudah terlihat sejak HTML pertama (dimuat ulang), ia
dibiarkan di tempatnya: disembunyikan dulu untuk dianimasikan = berkedip. Homepage tidak memakai foto profil (termasuk section
Tentang Saya).

Jangan menaruh lapisan gelap/scrim selebar section di homepage: tepinya terlihat seperti laut yang terpotong saat digulir.
Keterbacaan teks hero datang dari air dekat kamera yang digelapkan di `ocean-shader.ts` dan `text-shadow` pada teksnya.

### Ubur-ubur & jendela chat SEA AI

`components/chat-launcher.tsx` + `components/ocean/free-jelly.tsx`: tombol chat adalah **ubur-ubur yang berenang bebas** di
layar. Diklik = jendela chat terbuka dari arahnya, lalu ia berenang masuk ke kepala jendela itu dan jadi avatarnya; saat chat
ditutup ia keluar lagi. Berangkatnya pelan (`glide`), makin jauh makin lama, dan ia naik ke tempatnya dari bawah: jangan
dipercepat, supaya tidak terkesan terburu-buru. Saat SEA AI menyusun jawaban, denyutnya lebih cepat.
- **Jangan beri label, tooltip, balon, cincin, atau bingkai.** Ubur-uburnya sendiri adalah tombolnya (cukup `aria-label`).
- Ia beristirahat di tempat kosong, menghindari tombol dan tulisan, dan diam saat kursor mendekat. Kalau menutupi tombol
  kecil, kliknya diteruskan ke tombol itu (`controlAt`).
- Pencarian tempat kosong memakai `elementsFromPoint` yang memaksa browser menghitung tata letak: jangan dijalankan saat
  halaman digulir.
- Di homepage ia tidak naik ke hero (di sana udara, dan tombol "Tanya SEA AI" sudah ada): saat halaman digulir naik ia
  tertahan di bawah permukaan air (`SURFACE_AT` di `dive.ts`) lalu tertinggal di bawah layar bersama halaman. Jangan
  dihilangkan dengan fade atau berenang pergi. Saat menu HP terbuka ia disembunyikan.
- Reduced motion: diam di kanan bawah. Tanpa WebGL: versi SVG (`sea-jelly.tsx` + CSS `.jelly-*`).
- Tempat avatar di kepala chat (`slotRef`) sengaja kosong. Jendela chat (`.sea-panel`) kaca laut dalam, gelap di mode malam
  maupun siang.

### Sonar Job Match

`components/ai/sonar.tsx`: layar sonar di satu kanvas. Saat mencari, sapuannya berputar cepat. Begitu jawaban datang, tiap
syarat yang cocok jadi **titik merah** tepat saat sapuan melewatinya, titik terakhir dikunci, lalu kamera zoom ke titik itu
dan rincian hasil terbuka dari sana. Jumlah titik = jumlah syarat yang cocok, jadi kalau tidak ada yang cocok (beda bidang,
data kurang) tidak ada titik dan tidak ada zoom. Dengan reduced motion hasilnya langsung tampil.

Aturan:
- Semua section memakai `sea-ink` tanpa latar. Footer (`ContactFooter`) sama di semua halaman: di dasar laut, tanpa latar sendiri.
- Nomor label dua digit dan berurutan. Urutan saat ini:

  | No. | Section | id |
  |---|---|---|
  | – | Hero | home |
  | 01 | Perkenalan (statement) | statement |
  | 02 | Tentang Saya | about |
  | 03 | Karya Pilihan | projects |
  | 04 | Wynnsea (Ekosistem) | ecosystem |
  | 05 | Kredensial | certifications |
  | 06 | Untuk Rekruter (Job Match) | job-match |
  | 07 | Di Luar Pekerjaan | activities |
  | 08 | Tulisan | blog |
  | 09 | Kontak (footer) | contact |

  Alasan urutan: siapa saya → karya & produk → bukti (sertifikat) → alat untuk rekruter → kegiatan & tulisan.
  Menu navbar (`site.nav` di `lib/site.ts`) dan dock mengikuti urutan yang sama.

  Section baru ditambahkan sebelum footer, dengan nomor berikutnya dan kelas `sea-ink`.
- Kalau section perlu di navbar, tambahkan ke `nav` di `lib/site.ts` dan cek navbar desktop masih muat di lebar 1024 px.
- Kartu: `sea-glass rounded-[2rem] p-6 md:p-9`, atau `bg-white ring-1 ring-line` untuk yang lebih pekat. Chip/tag: `rounded-full bg-tertiary px-2.5 py-1 text-[11px] text-primary`. Tautan teks: `border-b border-primary pb-0.5 text-sm font-medium` dengan panah `↗` untuk tautan luar.
- Grid desktop memakai 12 kolom (`lg:grid-cols-12`) dengan span tidak seragam supaya tidak terlihat seperti template.
- Gambar selalu lewat `next/image`, dengan berkas sumber `.webp` (termasuk foto kegiatan & sertifikat) dan `sizes` yang benar.
  Foto yang dipotong (`object-cover`) butuh `sizes` lebih besar dari lebar kotaknya, kalau tidak hasilnya buram.
  Pengecualian format: `images/og/*.jpg`, karena pratinjau tautan di LinkedIn tidak menerima WebP (`images/wyn.jpg` hanya dipakai
  sebagai foto bawaan di panel admin).
- **Kartu pratinjau tautan** (WhatsApp, LinkedIn, X) selalu lewat `shareCard()` di `lib/i18n/seo.ts`. Jangan menulis `openGraph`
  sendiri di halaman: Next mengganti seluruh objek milik layout, jadi gambar dan judulnya hilang. Gambar situs berupa berkas jadi
  (paus + judul hero, tanpa foto profil, logo lumba-lumba, atau nama PT). Kalau judul hero di kamus diganti, buat ulang ketiga gambarnya.
- Tautan keluar: `target="_blank" rel="noopener noreferrer"` dan `aria-label` yang menyebut "tab baru".
- Elemen dekoratif selalu `aria-hidden` dan `pointer-events-none select-none`.

### Panel admin

Admin punya palet sendiri (`ad`, `ad-deep`, `ad-soft`, `ad-ink`, `ad-muted`, `ad-line`) dan gaya kaca (`ad-glass`). **Jangan mencampur palet situs publik ke admin, atau sebaliknya.**

## 6. AI di proyek ini

- Model Gemini dan urutan fallback diatur di `lib/ai/langchain-llm.ts`. Selalu kirim `thinkingConfig` dengan level terendah (`MINIMAL`, atau `LOW` untuk model yang tidak mendukung). Jangan mengganti model tanpa diminta.
- RAG: dokumen portfolio dibangun di `lib/ai/rag.ts`, disimpan sebagai embedding di pgvector (`lib/ai/embedding-store.ts`). Penanda model + dimensi ikut di-hash, jadi ganti model embedding otomatis memicu embed ulang.
- SEA AI (chatbot) = LangGraph di `lib/ai/sea-graph.ts`, endpoint `/api/sea`.
- Job Match = `lib/ai/job-match*.ts`, endpoint `/api/job-match`. Nama skill per bahasa ada di `labels` (`skill-profile.ts`), contoh
  lowongan per bahasa di `samples.ts`.
- Kalau Gemini tidak bisa dihubungi, jawaban diambil dari `lib/ai/mock.ts` (tiga bahasa, gaya tulisan bagian 7).
- Agen blog menulis draf artikel otomatis lewat cron Vercel (`vercel.json`, setiap hari pukul 01:00) ke `/api/cron/blog-agent` yang dilindungi `CRON_SECRET`.
- Endpoint AI publik wajib memakai rate limit (`lib/rate-limit.ts`).

## 7. Gaya tulisan (copy)

- Bahasa Indonesia, sudut pandang orang pertama **"saya"**, menyapa pembaca dengan **"kamu"**.
- **Profesional namun ramah.** Pembacanya bisa rekruter. Tidak memakai slang ("bikin", "nyambungin", "ngulik",
  "gak", "banget", "yuk", "waduh", "kepoin") dan tidak menyebut pemilik sebagai "bos saya". Contoh: bukan
  "Saya suka menyambungkan AI ke sistem", melainkan "Saya membangun aplikasi web dan mobile berbasis AI".
  Aturan yang sama berlaku untuk prompt SEA AI (`lib/ai/sea-graph.ts`, `lib/ai/workflows.ts`).
- Kalimat pendek dan konkret. Sebut apa yang dibuat dan hasilnya, bukan kata sifat besar.
- Hindari gaya tulisan AI:
  - kata seperti "revolusioner", "inovatif", "memukau", "seamless", "solusi terdepan", "tingkatkan produktivitasmu"
  - pola "bukan sekadar X, tapi Y"
  - tiga kata sifat berderet
  - tanda pisah panjang (—). Pakai titik, koma, atau titik dua
  - emoji di UI
- **Jangan mencampur bahasa.** Versi Indonesia memakai "Gulir", "Unduh", "Hubungi Saya", "Lihat demo", bukan "Scroll", "Download",
  "Let's Talk", "Live demo". Pengecualian: nama fitur (SEA AI, Job Match), nama produk, dan istilah teknis
  (Next.js, RAG, dashboard, template).
- SEA AI juga menyebut dirinya "saya", bukan "aku".
- Aturan yang sama berlaku untuk isi database (proyek, kegiatan, sertifikat, artikel). Kalau dirapikan lewat SQL, ganti potongan
  kalimatnya saja dengan `replace()` supaya hasil edit di admin tidak tertimpa
  (contoh: `supabase/migrations/20261225000000_indonesian_copy_cleanup.sql`).
- Komentar kode ditulis dalam bahasa Indonesia, singkat, menjelaskan **kenapa**, bukan mengulang kode.
- Judul template toko: tanpa awalan "Wynnsea" dan tanpa "—".

## 6a. Performa (supaya website tidak terasa berat)

- **Jangan pakai `backdrop-blur` pada elemen yang bergerak/beranimasi** atau yang berada di atas konten yang bergerak
  (kartu orbit hero, kartu parallax, form di footer). Blur dihitung ulang tiap frame dan paling memberatkan. Pakai latar
  hampir solid (`bg-white/95`). Blur boleh untuk overlay yang hanya muncul sesaat (modal, lightbox, panel chat) dan navbar (`backdrop-blur-md`, bukan `-xl`).
- Animasi yang berjalan terus (ticker GSAP, rotasi `repeat: -1`) **dijeda saat section tidak terlihat** (ScrollTrigger `onToggle`).
  Animasi CSS yang berulang (`infinite`) dilepas otomatis oleh `IdleLoops` saat di luar layar: **daftarkan kelasnya di `LOOPS`**
  (`components/motion/idle-loops.tsx`). Tiap animasi CSS dihitung browser setiap bingkai, juga yang tidak terlihat.
- **Yang mengubah elemen isi halaman dari luar React dipasang di `PageContent`, bukan di layout.** Efek di layout berjalan selagi
  isi halaman masih HTML dari server, lalu React melaporkan error hydration ("attributes didn't match").
- **Jangan membaca `window.scrollY`, `getBoundingClientRect`, atau `offsetHeight` di dalam sesuatu yang berjalan tiap bingkai
  atau tiap gulir.** Posisi gulir ambil dari `scrollTop()` (`lib/scroll.ts`); section yang aktif dari `IntersectionObserver`.
- Teks yang berubah tiap bingkai (mis. angka meter di `depth-gauge.tsx`) diganti lewat `firstChild.nodeValue`, bukan
  `textContent`: mengosongkan elemen membuat semua aturan `body:has(...)` diperiksa ulang dan ratusan elemen dihitung lagi.
- Kerja berat WebGL (membuat konteks, menyiapkan shader) dipecah dan diselingi `gpuIdle()`, dan kanvas kedua menunggu
  `seaReady`. Laut disiapkan dalam dua tahap (`ocean-scene.ts`): `prepare()` untuk yang terlihat dari permukaan, lalu
  `finish()` untuk paus & laut dalam setelah lautnya tampil dan adegan pembuka selesai (`afterAscent()`; kerja berat lain di awal
  homepage juga harus menunggu itu). Penghuni baru dibuat di `build()` atau `DeepSea.build()`, supaya ikut
  dikompilasi dan digambar sekali oleh `warm()`; tanpa itu halaman tersendat saat ia pertama kali masuk layar.
- **Preloader menunggu shader latar (`ocean-shader.ts`) selesai dikompilasi**, dan setiap fungsi yang dipanggil di dua tempat
  dihitung dua kali. `skyColor()` paling mahal (awan dan tekstur bulan, sekitar 100 ms per panggilan di laptop): untuk kabut di
  cakrawala pakai `airColor()`, dan benda baru di langit cukup satu panggilan.
- Skrip pihak ketiga dimuat saat dibutuhkan (Turnstile: ketika formulir kontak tinggal dua layar lagi).
- Gambar lokal (`/images/...`) lewat `next/image` **tanpa** `unoptimized` supaya otomatis dikecilkan sesuai `sizes`.
  `unoptimized` hanya untuk URL luar (Supabase Storage). Keluarannya WebP saja (`formats` di `next.config.ts`, keputusan user).
- Library besar yang tidak dibutuhkan untuk tampilan pertama dimuat dengan `import()` saat dipakai
  (contoh: klien Supabase di `site-settings-provider` dan `command-palette`).
- Font: hanya muat gaya yang dipakai (Lora tanpa italic); font yang baru terlihat setelah scroll pakai `preload: false`.
- Animasi: GSAP untuk scroll/pin/ticker, `motion` untuk animasi masuk/hover, three.js hanya untuk adegan laut.
- Cek reduced motion di komponen lewat `useReduced()` (`components/motion/use-reduced.ts`), bukan `useReducedMotion` dari `motion`:
  yang terakhir memicu error hydration kalau HTML-nya berbeda.

## 7a. Multi bahasa (Indonesia, Inggris, Jepang)

- URL: **Inggris = default** di `/` (tanpa prefix), Indonesia di `/id/...`, Jepang di `/ja/...`. Halaman ada di
  `app/(site)/[lang]/`. `proxy.ts` menulis ulang URL tanpa prefix ke `/en/...` dan mengalihkan `/en/...` ke versi tanpa prefix.
  Bahasa default URL (`defaultLocale`) berbeda dari bahasa SUMBER konten database (selalu Indonesia).
- **Teks UI tidak boleh di-hardcode.** Semua teks ada di `lib/i18n/dictionaries/{id,en,ja}.ts`.
  `id.ts` adalah sumber kebenaran; `en.ts` dan `ja.ts` wajib punya kunci yang sama (dicek TypeScript).
  Tambah teks baru = tambah kunci di ketiga file, dengan terjemahan yang natural (EN: profesional namun ramah, "I"; JA: です・ます yang tidak kaku).
- Komponen client: `const { lang, t, href } = useI18n()` dari `components/providers/i18n-provider.tsx`.
  Komponen server: terima prop `lang`, lalu `getDictionary(lang)` dari `lib/i18n`. Placeholder `{nama}` diisi dengan `fmt()`.
- **Pesan dari API juga harus mengikuti bahasa pengunjung.** Route AI memakai `aiMessages[lang]` (`lib/ai/language.ts`); form
  kontak mengirim `code` dan teksnya dipilih dari kamus (`contact.form.error*`). Jangan menampilkan `err.message` bawaan browser.
- Link internal selalu lewat `href("/projects/x")` (client) atau `localePath(lang, "/projects/x")` (server). Jangan menulis `"/projects/x"` langsung.
- Nilai database yang dipakai filter admin tidak diubah; tampilannya diterjemahkan lewat kamus: tahap proyek di `projects.stage`,
  kategori sertifikat di `certifications.categories`. Kategori baru perlu ditambahkan di sana.
- Angka: `toLocaleString(lang)`, bukan format yang dikunci ke satu bahasa.
- Tanggal: `formatDateFor(date, lang)`. Waktu baca: `readTimeFor(post.readTime, lang)`.
- Konten database diterjemahkan Gemini dan disimpan di kolom `i18n` (`{ en: {...}, ja: {...}, _hash }`).
  Daftar kolom yang diterjemahkan ada di `lib/i18n/content.ts`. Fungsi `getPublic*()` di `lib/public-api.ts` menerima `lang`
  dan memakai bahasa Indonesia kalau terjemahan belum ada. Terjemahan dibuat otomatis saat konten disimpan di admin
  (`/api/admin/translate`), saat agen blog membuat/merevisi artikel, dan otomatis di belakang layar saat halaman dibuka
  (`lib/i18n/auto-translate.ts` lewat `after()`, maksimal 12 baris per 10 menit). Bisa juga diisi massal di
  Admin → Pengaturan → Website, dan diedit manual (JSON) di form.
  Tabel baru yang tampil di website juga perlu kolom `i18n` dan didaftarkan di `TRANSLATABLE_FIELDS`.
- Fitur AI menerima `lang` di body request dan menambahkan `languageInstruction(lang)` (`lib/ai/language.ts`) ke prompt.
- Tampilan Jepang: huruf Jepang memakai Mincho lewat fallback font (lihat `html[lang="ja"]` di `globals.css`) dan
  tidak memakai italic. Kalau judul terlalu lebar dalam bahasa Jepang, kecilkan ukurannya khusus `lang === "ja"`.

## 8. Resep umum

**Menambah proyek** (termasuk aplikasi Flutter)
1. Cover 1600×1280 `.webp` di `public/images/projects/<slug>.webp`. Objek utama di tengah, supaya potongan 4:5, 3:4, 4:3, dan 16:10 tetap aman. Untuk aplikasi mobile: dua mockup HP di atas latar gradasi lembut.
2. Buat migrasi upsert ke `public.projects` (contoh: `supabase/migrations/20261129000000_flutter_projects.sql`). Field: slug, title, title_jp, kanji, tone (`light` | `mid` | `dark`), scope (`'Profesional'` | `'Personal'`), stage (`'Live'` | `'Development'`), category, year, role, summary, overview, challenge, approach (jsonb array string), results (jsonb array `{value,label}`), stack, links (`{demo, source}`), cover_url, gallery (`text[]` opsional), status.
3. Atau tambahkan lewat Admin → Proyek. Isi teks harus berdasarkan kode proyek yang sebenarnya, jangan mengarang fitur.

**Menambah produk ekosistem**: tambah satu objek di `lib/ecosystem.ts` (+ teks `ecosystem.products.<id>` di ketiga kamus) dan
screenshot 1440×900 di `public/images/ecosystem/<nama>.webp`. Screenshot wajib menampilkan produk sedang dipakai dengan
**gambar asli** (mis. foto sudah diunggah; foto contoh ada di `~/Documents/project/phototemplate/scripts/sample-photos/`),
bukan popup, placeholder, atau kerangka kosong. Kalau screenshot diganti, pakai nama file baru supaya cache gambar ikut baru.
Portfolio ini sendiri tidak ditampilkan sebagai produk ekosistem. Tiap produk tampil sebagai satu baris (bukan bento grid).

**Menambah menu admin**: lihat bagian 4 (api.ts → resources.tsx → page → nav).

**Menambah domain gambar eksternal**: tambah ke `images.remotePatterns` dan CSP `img-src` di `next.config.ts`.

## 9. Definisi selesai

Sebelum bilang selesai:
1. `npm run lint`, `npx tsc --noEmit`, dan `npm run build` lolos.
2. Tampilan dicek di lebar **390, 768, 1024, dan 1440 px**, minimal di `/` dan `/id` (plus `/ja` kalau ada teks panjang),
   dan satu layar laptop pendek (1366×625):
   tidak ada scroll horizontal, teks tidak bertumpuk, navbar muat di ketiga bahasa.
3. Cek kontras di mode malam **dan** siang; teks `accent` tidak dipakai di atas putih.
4. Kalau ada migrasi, beri tahu user nama filenya dan bahwa SQL harus dijalankan manual.
5. Laporkan apa adanya: kalau ada yang gagal atau dilewati, katakan.

Di `npm run dev`, perubahan `app/globals.css` kadang tertinggal satu versi (pemroses Tailwind-nya menyimpan salinan lama). Kalau gaya
baru tidak muncul, simpan ulang berkasnya atau jalankan ulang servernya sebelum mencari kesalahan di tempat lain.

## 10. Aturan kerja dengan user

- **Commit dan push hanya kalau user meminta.** Jangan push sendiri.
- Jangan pernah menampilkan isi `.env.local`, kunci API, atau email pribadi user di output, log, atau request ke layanan luar.
- File zip template berbayar tidak boleh ditaruh di `public/`.
- Template gratis di toko tidak punya demo live; demo live hanya untuk template berbayar.
- Jangan menghapus file atau folder tanpa melihat isinya dan tanpa persetujuan.
- User berkomunikasi dalam bahasa Indonesia santai. Jawab dengan bahasa yang sama.

## 11. Arah ke depan

Prioritas yang sudah dibicarakan (urutan kira-kira):
1. **Pembayaran QRIS otomatis** di toko lewat Midtrans (spesifikasi: `wynnsea-template/docs/task-qris-payment.md`).
2. **Perbaikan overflow mobile** di template gratis: free-analytics-dark, free-inventory-dashboard, free-accounting-dashboard, free-hotel-dashboard, free-logistics-dashboard.
3. **Notifikasi**: email pembeli dan admin lewat Resend, notifikasi pesanan ke Telegram.
4. **Analitik penjualan** di dashboard admin (pendapatan, template terlaris).
5. **Ekosistem**: alat gratis kecil yang berguna untuk banyak orang, ditambahkan sebagai produk baru di section Ekosistem.
6. Lebih banyak aplikasi Flutter dipublikasikan sebagai proyek, beserta tautan unduhan kalau sudah rilis.

Yang **tidak** dilakukan: harga dalam dolar di toko (sudah dibatalkan user), integrasi Fastwork, menjadikan WynnDiff produk terpisah.
