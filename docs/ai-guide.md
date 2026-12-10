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
| Synseafy | music.wynnsea.my.id | terpisah | Pemutar musik |
| Photobooth | photobooth.wynnsea.my.id | terpisah | Photobooth di browser |
| Aplikasi Flutter | – | `~/Documents/flutter-project` | Ditampilkan sebagai **Proyek**, bukan sebagai produk ekosistem |

Catatan penting:
- WynnDiff adalah service di balik UI aplikasi Wynnsea Agent, bukan produk tersendiri. Jangan tampilkan sebagai produk ekosistem.
- Migrasi SQL untuk **kedua** repo (portfolio dan toko) disimpan di `supabase/migrations/` repo ini.

## 2. Stack dan aturan wajib

- **Next.js 16** (versi baru dengan breaking changes). Sebelum menulis kode Next, baca panduan terkait di `node_modules/next/dist/docs/`. Jangan mengandalkan ingatan soal API Next.
  - `cacheComponents: true` dan `partialPrefetching` aktif di `next.config.ts`. Data publik di-cache dengan `'use cache'` + `cacheLife` (lihat `lib/public-api.ts`).
  - Routing subdomain admin ada di `proxy.ts` (pengganti `middleware.ts`).
  - Halaman publik ada di route group `app/(site)`.
- **React 19**, **TypeScript** strict, **Tailwind CSS v4** (token di `@theme` dalam `app/globals.css`, tidak ada `tailwind.config`).
- **Supabase** (Postgres + RLS + pgvector). Klien: `lib/supabase/client.ts` (browser) dan `lib/supabase/server.ts` (server).
- **AI**: Gemini lewat `@google/genai`, LangChain/LangGraph untuk graph SEA AI dan agen blog. Detail di bagian 6.
- **Animasi**: `motion` (`motion/react`) dan `lenis` (smooth scroll).
  - **GSAP + ScrollTrigger** (`gsap`, `@gsap/react`) khusus untuk scroll pinning, misalnya section Proyek di `components/projects/projects-pinned.tsx`. Pakai `useGSAP` dengan `scope`, sambungkan Lenis lewat `lenis.on("scroll", ScrollTrigger.update)`, dan sediakan versi tanpa pin untuk `prefers-reduced-motion`. Animasi masuk/hover tetap pakai `motion`.
- Validasi input: `zod`. Ikon: `lucide-react`.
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
                       (Indonesia tanpa prefix, /en, /ja; lihat bagian 7a)
  admin/(auth|panel)/  panel admin: login, dashboard, proyek, sertifikasi, kegiatan, artikel,
                       agen-blog, pesan, pengaturan, bantuan, shop/template, shop/pesanan
  api/                 contact, explain, job-match, search, sea, tldr, visit,
                       admin/blog-agent, cron/blog-agent
  globals.css          token desain (@theme), font, utilitas (text-outline, wave, dll.)
components/
  *-section.tsx        satu file per section homepage
  motion/              Reveal, Parallax, ParallaxMedia
  providers/           smooth scroll (Lenis), intro/preloader, scroll manager, site settings
  admin/               shell, crud-page (generik), resources (konfigurasi tiap menu), ui
  wave.tsx, wave-dolphin.tsx, water-cursor.tsx, preloader.tsx, dolphin-mascot.tsx
lib/
  site.ts              data statis situs + menu navbar
  ecosystem.ts         daftar produk section Ekosistem
  public-api.ts        pembacaan data publik dari Supabase (ter-cache)
  projects.ts, posts.ts, certifications.ts, activities.ts
  admin/               api.ts (map resource → tabel), data, content, nav, blog-agent
  ai/                  RAG, embedding, sea-graph, job-match, blog-agent, model LLM
  contact-guard.ts, rate-limit.ts  anti spam (Turnstile + rate limit)
public/images/
  projects/<slug>.webp   cover proyek
  ecosystem/<id>.webp    screenshot produk ekosistem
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
| `line` | #d6e8f2 | garis, border, ring |
| `white` | #ffffff | latar section bergantian |

Jangan memakai warna hex langsung atau palet Tailwind lain (`blue-500`, `gray-*`) di situs publik. Pengecualian yang sudah ada: chip status "Live" memakai `emerald`.
Bayangan kartu memakai warna primary: `shadow-[0_24px_60px_-30px_rgba(42,86,119,0.45)]`.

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
- Kanji yang sudah dipakai: 作品 karya, 資格 kualifikasi, 活動 kegiatan, 書 menulis, 適合 cocok, 海 laut (Ekosistem). Jangan memakai ulang kanji yang sama untuk section baru.
- Proyek dan produk punya field `kanji` sendiri untuk dekorasi kartu.
- Transisi antar section memakai `<Wave from="..."/>`, dengan `from` = warna section **sebelumnya** (`white` | `tertiary` | `primary`). Lumba-lumba hanya muncul saat `from="white"`.
- Easing standar: `ease-expo` (cubic-bezier 0.16, 1, 0.3, 1). Durasi transisi biasanya 500 ms untuk hover dan 1000 sampai 1200 ms untuk gerakan besar.
- Scrollbar disembunyikan. Ada water cursor dan preloader; jangan menambah efek kursor atau loader lain.
- **Semua yang muncul setelah diklik wajib punya animasi masuk & keluar** (dropdown, popup, panel, pesan error, isi tab).
  Pakai `AnimatePresence` + `motion`, atau helper di `components/motion/presence.tsx`:
  `Collapse` (buka/tutup dengan tinggi + fade; jarak pakai padding di `className`), `Swap` (fade silang saat isi berganti),
  dan `useLastValue` (isi tetap terlihat selama animasi keluar). Jangan render `{open && <div/>}` tanpa animasi.
- Jangan menampilkan skeleton/kerangka hasil sebelum pengguna melakukan apa pun; cukup ikon + ajakan singkat.

### Pola section homepage (wajib diikuti)

Kerangka section tetap sama di semua section:

```tsx
<section id="nama" className="relative overflow-hidden bg-white py-28 md:py-40">
  <Wave from="tertiary" />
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
| 02 Tentang Saya | `AboutHeader` | label + judul Jepang dipisah garis, judul dengan "pil" foto di tengah kalimat, daftar fakta di kanan |
| 03 Proyek | `ProjectsHeader` | gaya gambar kerja: garis ukur di atas judul (jumlah proyek) dan di kanan (rentang tahun), judul paling besar |
| 04 Ekosistem | `EcosystemHeader` | judul naik dari garis air dengan pantulan bergaris (wadah dibalik `-scale-y-100`), kanji produk jadi pelampung |
| 05 Kredensial | `CertificationsHeader` | kolom kiri sticky di samping daftar `CertRow`, label scramble, segel 証 berputar ikut scroll |
| 06 Job Match | `JobMatchHeader` | rata tengah: "Job" dan "Match" ditarik garis ke simpul SEA AI (海) yang berdenyut seperti sonar |
| 07 Kegiatan | `ActivitiesHeader` | jumlah kegiatan sebagai turus 正 yang digambar coretan demi coretan, deskripsi di kanan atas |
| 08 Blog | `BlogHeader` | kertas naskah genkō yōshi: judul diketik per kotak, kursor berkedip di kotak berikutnya |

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

`components/hero.tsx`: judul serif di tengah (baris kedua miring), potret tanpa latar
(`public/images/hero-portrait-casual.webp`: foto low-angle hitam-putih, langit dihapus; ganti nama file kalau fotonya diganti supaya cache gambar ikut baru), cincin kartu kaca
yang mengorbit kepala (GSAP ticker), dua kartu samping + garis lengkung + lencana teks berputar
(hanya ≥1280px), dan catatan di pojok bawah. Animasi masuk menunggu preloader selesai (`useIntro().done`).
Kalau foto profil diganti, buat ulang potret tanpa latarnya juga.

Aturan:
- Latar section **bergantian** `bg-white` dan `bg-tertiary`. Footer `bg-primary` dengan `<Wave from="tertiary" />`.
- Nomor label dua digit dan berurutan. Urutan saat ini:

  | No. | Section | id | Latar |
  |---|---|---|---|
  | – | Hero | home | white |
  | 01 | Perkenalan (statement) | statement | white |
  | 02 | Tentang Saya | about | tertiary |
  | 03 | Karya Pilihan | projects | white |
  | 04 | Wynnsea (Ekosistem) | ecosystem | tertiary |
  | 05 | Kredensial | certifications | white |
  | 06 | Untuk Rekruter (Job Match) | job-match | tertiary |
  | 07 | Di Luar Kerja | activities | white |
  | 08 | Tulisan | blog | tertiary |
  | 09 | Kontak (footer) | contact | primary |

  Alasan urutan: siapa saya → karya & produk → bukti (sertifikat) → alat untuk rekruter → kegiatan & tulisan.
  Menu navbar (`site.nav` di `lib/site.ts`) mengikuti urutan yang sama.
  | – | Kontak / footer | – | primary |

  Section baru ditambahkan sebelum footer, dengan nomor berikutnya, latar kebalikan section sebelumnya, `Wave from` yang sesuai, dan footer `Wave from` disesuaikan.
- Kalau section perlu di navbar, tambahkan ke `nav` di `lib/site.ts` dan cek navbar desktop masih muat di lebar 1024 px.
- Kartu: `rounded-3xl bg-white p-6 ring-1 ring-line md:p-8`. Chip/tag: `rounded-full bg-tertiary px-2.5 py-1 text-[11px] text-primary`. Tautan teks: `border-b border-primary pb-0.5 text-sm font-medium` dengan panah `↗` untuk tautan luar.
- Grid desktop memakai 12 kolom (`lg:grid-cols-12`) dengan span tidak seragam supaya tidak terlihat seperti template.
- Gambar selalu lewat `next/image`, format `.webp`, dengan `sizes` yang benar.
- Tautan keluar: `target="_blank" rel="noopener noreferrer"` dan `aria-label` yang menyebut "tab baru".
- Elemen dekoratif selalu `aria-hidden` dan `pointer-events-none select-none`.

### Panel admin

Admin punya palet sendiri (`ad`, `ad-deep`, `ad-soft`, `ad-ink`, `ad-muted`, `ad-line`) dan gaya kaca (`ad-glass`). **Jangan mencampur palet situs publik ke admin, atau sebaliknya.**

## 6. AI di proyek ini

- Model Gemini dan urutan fallback diatur di `lib/ai/langchain-llm.ts`. Selalu kirim `thinkingConfig` dengan level terendah (`MINIMAL`, atau `LOW` untuk model yang tidak mendukung). Jangan mengganti model tanpa diminta.
- RAG: dokumen portfolio dibangun di `lib/ai/rag.ts`, disimpan sebagai embedding di pgvector (`lib/ai/embedding-store.ts`). Penanda model + dimensi ikut di-hash, jadi ganti model embedding otomatis memicu embed ulang.
- SEA AI (chatbot) = LangGraph di `lib/ai/sea-graph.ts`, endpoint `/api/sea`.
- Job Match = `lib/ai/job-match*.ts`, endpoint `/api/job-match`.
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
- Istilah teknis boleh dalam bahasa Inggris (Next.js, RAG, dashboard, template).
- Komentar kode ditulis dalam bahasa Indonesia, singkat, menjelaskan **kenapa**, bukan mengulang kode.
- Judul template toko: tanpa awalan "Wynnsea" dan tanpa "—".

## 6a. Performa (supaya website tidak terasa berat)

- **Jangan pakai `backdrop-blur` pada elemen yang bergerak/beranimasi** atau yang berada di atas konten yang bergerak
  (kartu orbit hero, kartu parallax, form di footer). Blur dihitung ulang tiap frame dan paling memberatkan. Pakai latar
  hampir solid (`bg-white/95`). Blur boleh untuk overlay yang hanya muncul sesaat (modal, lightbox, panel chat) dan navbar (`backdrop-blur-md`, bukan `-xl`).
- Animasi yang berjalan terus (ticker GSAP, rotasi `repeat: -1`) **dijeda saat section tidak terlihat** (ScrollTrigger `onToggle`).
- Gambar lokal (`/images/...`) lewat `next/image` **tanpa** `unoptimized` supaya otomatis dikecilkan sesuai `sizes`.
  `unoptimized` hanya untuk URL luar (Supabase Storage).
- Library besar yang tidak dibutuhkan untuk tampilan pertama dimuat dengan `import()` saat dipakai
  (contoh: klien Supabase di `site-settings-provider` dan `command-palette`).
- Font: hanya muat gaya yang dipakai (Lora tanpa italic); font yang baru terlihat setelah scroll pakai `preload: false`.
- Animasi: GSAP untuk scroll/pin/ticker, `motion` untuk animasi masuk/hover. Jangan menambah library animasi ketiga.

## 7a. Multi bahasa (Indonesia, Inggris, Jepang)

- URL: **Inggris = default** di `/` (tanpa prefix), Indonesia di `/id/...`, Jepang di `/ja/...`. Halaman ada di
  `app/(site)/[lang]/`. `proxy.ts` menulis ulang URL tanpa prefix ke `/en/...` dan mengalihkan `/en/...` ke versi tanpa prefix.
  Bahasa default URL (`defaultLocale`) berbeda dari bahasa SUMBER konten database (selalu Indonesia).
- **Teks UI tidak boleh di-hardcode.** Semua teks ada di `lib/i18n/dictionaries/{id,en,ja}.ts`.
  `id.ts` adalah sumber kebenaran; `en.ts` dan `ja.ts` wajib punya kunci yang sama (dicek TypeScript).
  Tambah teks baru = tambah kunci di ketiga file, dengan terjemahan yang natural (EN: profesional namun ramah, "I"; JA: です・ます yang tidak kaku).
- Komponen client: `const { lang, t, href } = useI18n()` dari `components/providers/i18n-provider.tsx`.
  Komponen server: terima prop `lang`, lalu `getDictionary(lang)` dari `lib/i18n`. Placeholder `{nama}` diisi dengan `fmt()`.
- Link internal selalu lewat `href("/projects/x")` (client) atau `localePath(lang, "/projects/x")` (server). Jangan menulis `"/projects/x"` langsung.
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
2. Tampilan dicek di lebar **390, 768, 1024, dan 1440 px**, minimal di `/` dan `/en` (plus `/ja` kalau ada teks panjang):
   tidak ada scroll horizontal, teks tidak bertumpuk, navbar muat di ketiga bahasa.
3. Cek kontras: teks `accent` tidak dipakai di atas putih.
4. Kalau ada migrasi, beri tahu user nama filenya dan bahwa SQL harus dijalankan manual.
5. Laporkan apa adanya: kalau ada yang gagal atau dilewati, katakan.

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
