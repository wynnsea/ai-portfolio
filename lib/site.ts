// Ubah data di file ini untuk mempersonalisasi seluruh website.
// Data bertanda "dummy" masih contoh dan perlu diganti.
import { projects } from "@/lib/projects";
import { certifications } from "@/lib/certifications";

/** Warna bilah browser di HP, mengikuti mode laut: malam = --color-abyss, siang = biru air (sama dengan latar html di globals.css) */
export const seaThemeColor = { night: "#050d16", day: "#123f5c" };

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
  // File CV: taruh PDF di public/cv/ lalu isi path-nya, mis. "/cv/CV-Wayan.pdf".
  // Selama kosong, tombol Download CV tidak ditampilkan.
  cv: "",
  stats: [
    // Dihitung otomatis dari data, jadi selalu sesuai dengan yang ditampilkan
    { value: String(projects.length), label: "Proyek" },
    { value: String(certifications.length), label: "Sertifikasi" },
    { value: "3", label: "Tahun belajar" },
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
    "Halo, saya Wayan, Junior AI Engineer lulusan D3 Teknologi Informasi Politeknik Takumi. Fokus saya adalah integrasi: memanfaatkan model AI yang sudah teruji untuk membangun produk yang menyelesaikan masalah nyata, bukan melatih model dari nol.",
    "Sehari-hari saya menghubungkan AI dengan perangkat lunak: mengintegrasikan API LLM, membangun pipeline RAG, merancang prompt agar hasilnya konsisten, lalu mengemasnya menjadi aplikasi web dan mobile yang cepat dan nyaman digunakan. Sebelumnya saya bekerja sebagai IT Coordinator, dan dari situ saya belajar bahwa sistem yang baik harus mudah dipahami penggunanya. Di luar pekerjaan, saya mendalami budaya Jepang, dan prinsip 改善 (kaizen) menjadi pegangan saya untuk terus berkembang sedikit demi sedikit.",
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
    { jp: "改善", label: "Prinsip kaizen" },
    { jp: "連携", label: "Integrasi AI ke produk" },
  ],
} as const;
