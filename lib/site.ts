// Ubah data di file ini untuk mempersonalisasi seluruh website.
// Data bertanda "dummy" masih contoh dan perlu diganti.
import { projects } from "@/lib/projects";
import { certifications } from "@/lib/certifications";

export const site = {
  brand: "Wynnsea",
  name: "Wayan",
  nameJp: "ワヤン",
  role: "Junior AI Engineer",
  tagline: "junior AI engineer",
  description:
    "Lulusan D3 Teknologi Informasi Politeknik Takumi. Saya membangun aplikasi web dan mobile berbasis AI, dari integrasi LLM dan RAG hingga otomasi alur kerja.",
  // Deskripsi netral untuk metadata (judul tab & mesin pencari)
  metaDescription:
    "Portfolio Wayan, junior AI engineer lulusan Politeknik Takumi yang berfokus pada integrasi AI ke aplikasi web.",
  location: "Indonesia",
  // Status ketersediaan di hero. Set `open: false` untuk menyembunyikan badge.
  availability: {
    open: true,
    label: "Siap bekerja",
    detail: "Full-time & freelance",
  },
  email: "wayaandeva123@gmail.com",
  // Ganti dengan foto kamu, misalnya "/images/profile.jpg"
  photo: "/images/wyn.jpg",
  // Potret hero: foto low-angle hitam-putih tanpa latar (langit dihapus), lebih santai dari foto formal
  heroPhoto: "/images/hero-portrait-casual.webp",
  // File CV: taruh PDF di public/cv/ lalu isi path-nya, mis. "/cv/CV-Wayan.pdf".
  // Selama kosong, tombol Download CV tidak ditampilkan.
  cv: "",
  stats: [
    // Dihitung otomatis dari data, jadi selalu sesuai dengan yang ditampilkan
    { value: String(projects.length), label: "Proyek" },
    { value: String(certifications.length), label: "Sertifikasi" },
    { value: "3", label: "Tahun ngulik" },
  ],
  nav: [
    // Urutan sama dengan urutan section di beranda
    { label: "Tentang Saya", href: "#about" },
    { label: "Proyek", href: "#projects" },
    { label: "Ekosistem", href: "#ecosystem" },
    { label: "Sertifikasi", href: "#certifications" },
    { label: "Job Match", href: "#job-match" },
    { label: "Kegiatan", href: "#activities" },
    { label: "Blog", href: "#blog" },
  ],
  socials: [
    { label: "GitHub", href: "https://github.com/wynnsea" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/wayan-deva/" },
  ],
  // Lagu latar, dinyalakan lewat chat SEA AI ("putar musik", "matiin musik", dll).
  // Taruh file audio (mp3/m4a/ogg) yang kamu punya haknya di public/music/, lalu isi `src`.
  // Selama `src` kosong, fitur musik mati (SEA AI menjawab "musiknya belum disetel").
  // Contoh: file public/music/lagu.mp3 → src: "/music/lagu.mp3"
  music: {
    src: "",
    title: "Judul Lagu", // ganti
    artist: "Nama Artis", // ganti
    appUrl: "https://music.wynnsea.my.id", // tombol "Buka Synseafy"
  },
  greetings: [
    "Halo",
    "Hello",
    "こんにちは",
    "Hola",
    "Bonjour",
    "ようこそ",
    "Selamat Datang",
  ],
} as const;

export const about = {
  story: [
    "Haii, saya Wayan! Junior AI engineer lulusan D3 Teknologi Informasi Politeknik Takumi. Saya bukan tipe yang bikin model AI dari nol. Yang saya suka itu integrasinya: ambil model yang udah keren, terus dirakit jadi produk yang beneran nyelesain masalah.",
    "Sehari-hari saya main di area pertemuan AI dan software. Nyambungin API LLM, bikin pipeline RAG, ngatur prompt biar output-nya rapi dan konsisten, terus dibungkus jadi web yang cepet dan enak dipakai. Sebelum masuk dunia AI, saya sempet jadi IT Coordinator, dan dari situ saya belajar satu hal penting: sistem sebagus apa pun gak ada artinya kalau penggunanya bingung. Di luar ngoding, saya suka banget sama budaya Jepang, dan prinsip 改善 (kaizen) jadi pegangan saya buat terus improve sedikit demi sedikit.",
  ],
  education: {
    school: "Politeknik Takumi",
    degree: "D3 Teknologi Informasi",
    period: "2023 - 2026",
  },
  experience: [
    { role: "Junior AI Engineer", company: "Global Collabo Tech", period: "Okt 2026 - Sekarang" },
    { role: "IT Coordinator", company: "Politeknik Takumi", period: "Agu 2024 - Agu 2025" },
  ],
  skills: [
    {
      group: "Integrasi AI",
      items: ["API LLM (OpenAI, Claude, Gemini)", "RAG", "Vector database (Qdrant, pgvector)", "Prompt engineering", "Agen AI", "Otomasi AI"],
    },
    { group: "Web Dev", items: ["Next.js", "TypeScript", "React", "Tailwind CSS", "Laravel", "Go", "FastAPI", "Flutter"] },
    {
      group: "Tools & Alur Kerja",
      items: ["Git", "Docker", "Vercel", "Linux", "PostgreSQL", "MySQL", "Supabase", "Postman", "Figma", "Trello", "SDLC", "Agile / Scrum"],
    },
  ],
  interests: [
    { jp: "日本語", label: "Belajar bahasa Jepang" },
    { jp: "文化", label: "Budaya Jepang" },
    { jp: "改善", label: "Mindset kaizen" },
    { jp: "連携", label: "Nyambungin AI ke produk" },
  ],
} as const;
