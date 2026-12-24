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
  /** Screenshot asli produk di public/images/ecosystem/ (wajib, tanpa placeholder) */
  image: string;
};

export const ecosystem: EcosystemProduct[] = [
  {
    id: "delphin",
    name: "Delphin AI",
    kanji: "話",
    domain: "delphin.wynnsea.my.id",
    href: "https://delphin.wynnsea.my.id",
    status: "Live",
    summary:
      "Asisten AI untuk mengobrol, belajar, dan coding. Pilih sendiri modelnya atau biarkan mode otomatis memilihkan yang paling cocok. Bisa langsung dicoba tanpa login dengan model dasarnya.",
    tags: ["Asisten AI", "Multi-model"],
    cta: "Coba Delphin",
    image: "/images/ecosystem/delphin.webp",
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
    image: "/images/ecosystem/photobooth-upload.webp",
  },
  {
    id: "phototemplate",
    name: "Photo Template",
    kanji: "枠",
    domain: "phototemplate.wynnsea.my.id",
    href: "https://phototemplate.wynnsea.my.id",
    status: "Live",
    summary:
      "Studio template foto siap pakai: pilih desain (Natal, kolase, recap, scrapbook, dan lainnya), upload foto, lalu unduh atau bagikan. Semua foto diproses di perangkat sendiri.",
    tags: ["Template foto", "Gratis"],
    cta: "Pilih template",
    image: "/images/ecosystem/phototemplate-editor.webp",
  },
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
];
