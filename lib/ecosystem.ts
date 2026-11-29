// Produk-produk dalam ekosistem Wynnsea yang ditampilkan di section "Ekosistem".
// Tambah produk baru cukup dengan menambah satu objek di daftar ini.

export type EcosystemProduct = {
  id: string;
  name: string;
  /** Kanji dekoratif di kartu */
  kanji: string;
  /** Alamat yang ditampilkan, mis. "shop.wynnsea.my.id" */
  domain: string;
  /** Tautan tujuan. Kosong = produk yang sedang dibuka (portfolio ini) */
  href?: string;
  status: "Live" | "Open source" | "Kamu di sini";
  summary: string;
  tags: string[];
  cta?: string;
  /** Screenshot di public/images/ecosystem/ */
  image?: string;
};

export const ecosystem: EcosystemProduct[] = [
  {
    id: "shop",
    name: "Wynnsea Templates",
    kanji: "店",
    domain: "templates.wynnsea.my.id",
    href: "https://templates.wynnsea.my.id",
    status: "Live",
    summary:
      "Toko template web siap pakai: landing page, dashboard, dan toko online. Puluhan template bisa diunduh gratis, yang berbayar punya demo live yang bisa dicoba dulu.",
    tags: ["Template", "Next.js", "Tailwind CSS"],
    cta: "Lihat template",
    image: "/images/ecosystem/shop.webp",
  },
  {
    id: "synseafy",
    name: "Synseafy",
    kanji: "音",
    domain: "music.wynnsea.my.id",
    href: "https://music.wynnsea.my.id",
    status: "Live",
    summary:
      "Pemutar musik pribadi bergaya liquid glass. Cari lagu dari YouTube Music, simpan yang kamu suka, dan susun playlist sendiri.",
    tags: ["Musik", "PWA"],
    cta: "Buka Synseafy",
    image: "/images/ecosystem/music.webp",
  },
  {
    id: "photobooth",
    name: "Photobooth",
    kanji: "写",
    domain: "photobooth.wynnsea.my.id",
    href: "https://photobooth.wynnsea.my.id",
    status: "Live",
    summary:
      "Photobooth online gratis: foto pakai kamera, pilih frame karakter favorit, lalu langsung unduh. Fotonya diproses di browser, tidak dikirim ke server.",
    tags: ["Kamera", "Gratis"],
    cta: "Coba foto",
    image: "/images/ecosystem/photobooth.webp",
  },
  {
    id: "portfolio",
    name: "Portfolio & SEA AI",
    kanji: "港",
    domain: "wynnsea.my.id",
    status: "Kamu di sini",
    summary:
      "Pelabuhan utama Wynnsea: profil, proyek (termasuk aplikasi mobile seperti Wynnsea Agent), blog, dan SEA AI yang bisa kamu ajak ngobrol soal pengalaman saya atau dicocokkan dengan lowongan kerja.",
    tags: ["Next.js", "Supabase", "RAG"],
  },
];
