import type { Locale } from "@/lib/i18n/config";

// Contoh teks lowongan untuk mencoba fitur Job Match, ditulis per bahasa supaya sesuai halaman yang dibuka pengunjung.
// SAMPLE_JOB masih dipakai oleh script percobaan di folder scripts/.
export const SAMPLE_JOB = `Kami lagi cari Junior AI Engineer buat tim produk.

Tanggung jawab:
- Mengintegrasikan LLM (OpenAI / Claude) ke fitur aplikasi
- Membangun pipeline RAG dan mengelola vector database
- Bikin API pakai Python (FastAPI) dan frontend Next.js

Kualifikasi:
- Paham prompt engineering dan Docker
- Nilai plus: pengalaman AWS, Kubernetes, atau bisa bahasa Jepang`;

export type SampleJob = {
  id: string;
  /** Judul kelompok di popup */
  group: string;
  title: string;
  /** Apa yang sebaiknya diperhatikan pengunjung di hasilnya. */
  hint: string;
  text: string;
};

/** Pilihan contoh lowongan di popup "Pakai contoh lowongan". `id` harus sama di semua bahasa (dipakai tombol contoh cepat). */
export const SAMPLE_JOBS: Record<Locale, SampleJob[]> = {
  id: [
    {
      id: "junior-ai",
      group: "Relevan",
      title: "Junior AI Engineer",
      hint: "Skor normal + proyek bukti",
      text: `Lowongan: Junior AI Engineer – PT Data Nusantara

Tanggung jawab:
- Mengintegrasikan LLM (OpenAI, Gemini) ke fitur chatbot customer service
- Membuat structured output dan prompt yang konsisten
- Membangun API dengan Python FastAPI

Kualifikasi:
- Fresh graduate atau pengalaman maksimal 1 tahun
- Paham Git dan REST API
- Nilai plus: pernah memakai Kubernetes`,
    },
    {
      id: "fullstack-ai",
      group: "Relevan",
      title: "Fullstack Web & AI Developer",
      hint: "Next.js + integrasi LLM",
      text: `Fullstack Web & AI Developer – Startup Teknologi

Kualifikasi:
- Menguasai Next.js, React, dan TypeScript
- Pengalaman menghubungkan API LLM (Gemini, Claude, atau OpenAI)
- Terbiasa dengan Tailwind CSS dan PostgreSQL
- Nilai plus: tertarik pada budaya kaizen dan otomasi sistem`,
    },
    {
      id: "senior-ml",
      group: "Relevan",
      title: "Senior ML Engineer",
      hint: "Skor turun karena senioritas",
      text: `Senior Machine Learning Engineer

Kualifikasi:
- Minimal 6 tahun pengalaman di bidang ML/AI
- Ahli integrasi LLM API dan arsitektur RAG skala besar
- Berpengalaman deploy model di Kubernetes dan AWS
- Memimpin tim engineer 3-5 orang
- Nilai plus: publikasi riset atau pengalaman fine-tuning model`,
    },
    {
      id: "ai-solutions",
      group: "Relevan",
      title: "AI Solutions Engineer",
      hint: "Syarat non-teknis diabaikan",
      text: `AI Solutions Engineer (Junior)

Wajib:
- Integrasi API LLM ke aplikasi klien
- Pemrograman Python dan Next.js
- Mampu mencapai target penjualan bulanan
- Memiliki SIM C dan kendaraan pribadi

Nilai plus:
- Pengalaman dengan Kubernetes atau Docker`,
    },
    {
      id: "perawat",
      group: "Beda bidang",
      title: "Perawat Klinik",
      hint: "Tidak dinilai: beda bidang",
      text: `Dicari Perawat Klinik – RS Sehat Sentosa

Kualifikasi:
- Pendidikan D3/S1 Keperawatan
- Memiliki STR aktif
- Berpengalaman di IGD minimal 1 tahun
- Bersedia kerja shift
- Nilai plus: sertifikat BTCLS`,
    },
    {
      id: "finance",
      group: "Beda bidang",
      title: "Staf Keuangan & Akuntansi",
      hint: "Ada sedikit unsur IT, tetapi tetap beda bidang",
      text: `Staf Keuangan & Akuntansi

Wajib:
- S1 Akuntansi
- Menguasai penyusunan laporan keuangan dan rekonsiliasi bank
- Paham perpajakan (PPh 21, PPN)
- Terbiasa menggunakan software akuntansi (Accurate/Jurnal)
- Mahir Microsoft Excel`,
    },
    {
      id: "terlalu-singkat",
      group: "Kasus khusus",
      title: "Lowongan sangat singkat",
      hint: "Deskripsinya terlalu sedikit",
      text: `Dibutuhkan orang yang bisa memakai ChatGPT API untuk proyek kecil. Silakan hubungi HR.`,
    },
    {
      id: "bukan-lowongan",
      group: "Kasus khusus",
      title: "Pertanyaan harga website",
      hint: "Bukan lowongan kerja",
      text: `Halo, berapa harga jasa pembuatan website company profile? Kami perlu selesai bulan depan dengan anggaran sekitar 5 juta.`,
    },
  ],
  en: [
    {
      id: "junior-ai",
      group: "Relevant",
      title: "Junior AI Engineer",
      hint: "Normal score + proof projects",
      text: `Job opening: Junior AI Engineer – PT Data Nusantara

Responsibilities:
- Integrate LLMs (OpenAI, Gemini) into a customer service chatbot
- Write consistent prompts and structured outputs
- Build APIs with Python FastAPI

Qualifications:
- Fresh graduate or up to 1 year of experience
- Familiar with Git and REST APIs
- Nice to have: some experience with Kubernetes`,
    },
    {
      id: "fullstack-ai",
      group: "Relevant",
      title: "Fullstack Web & AI Developer",
      hint: "Next.js + LLM integration",
      text: `Fullstack Web & AI Developer – Tech Startup

Qualifications:
- Strong in Next.js, React, and TypeScript
- Experience connecting LLM APIs (Gemini, Claude, or OpenAI)
- Comfortable with Tailwind CSS and PostgreSQL
- Nice to have: an interest in kaizen and system automation`,
    },
    {
      id: "senior-ml",
      group: "Relevant",
      title: "Senior ML Engineer",
      hint: "Score drops because of seniority",
      text: `Senior Machine Learning Engineer

Qualifications:
- At least 6 years of experience in ML/AI
- Expert in LLM API integration and large-scale RAG architecture
- Experience deploying models on Kubernetes and AWS
- Has led a team of 3-5 engineers
- Nice to have: research publications or model fine-tuning experience`,
    },
    {
      id: "ai-solutions",
      group: "Relevant",
      title: "AI Solutions Engineer",
      hint: "Non-technical requirements are ignored",
      text: `AI Solutions Engineer (Junior)

Must have:
- LLM API integration for client applications
- Programming in Python and Next.js
- Able to meet monthly sales targets
- Driver's license and own vehicle

Nice to have:
- Experience with Kubernetes or Docker`,
    },
    {
      id: "perawat",
      group: "Other fields",
      title: "Clinic Nurse",
      hint: "Not scored: a different field",
      text: `Clinic Nurse – Sehat Sentosa Hospital

Qualifications:
- Diploma or bachelor's degree in Nursing
- Active nursing license
- At least 1 year of emergency room experience
- Willing to work shifts
- Nice to have: basic trauma and cardiac life support certificate`,
    },
    {
      id: "finance",
      group: "Other fields",
      title: "Finance & Accounting Staff",
      hint: "A little IT, but still a different field",
      text: `Finance & Accounting Staff

Must have:
- Bachelor's degree in Accounting
- Able to prepare financial statements and bank reconciliations
- Understands taxation (income tax, VAT)
- Used to working with accounting software
- Proficient in Microsoft Excel`,
    },
    {
      id: "terlalu-singkat",
      group: "Special cases",
      title: "Very short job post",
      hint: "Too little description",
      text: `Looking for someone who can use the ChatGPT API for a small project. Please contact HR.`,
    },
    {
      id: "bukan-lowongan",
      group: "Special cases",
      title: "Website price inquiry",
      hint: "Not a job opening",
      text: `Hi, how much do you charge to build a company profile website? We need it finished next month and have a small budget.`,
    },
  ],
  ja: [
    {
      id: "junior-ai",
      group: "関連あり",
      title: "ジュニアAIエンジニア",
      hint: "通常のスコアと根拠プロジェクト",
      text: `求人：ジュニアAIエンジニア – PT Data Nusantara

業務内容：
- LLM（OpenAI、Gemini）をカスタマーサポート用チャットボットに組み込む
- 一貫したプロンプトと構造化出力の設計
- Python FastAPIによるAPI開発

応募資格：
- 新卒、または実務経験1年以内
- GitとREST APIの基礎知識
- 歓迎：Kubernetesの使用経験`,
    },
    {
      id: "fullstack-ai",
      group: "関連あり",
      title: "フルスタックWeb・AI開発者",
      hint: "Next.js + LLM連携",
      text: `フルスタックWeb・AI開発者 – テックスタートアップ

応募資格：
- Next.js、React、TypeScriptに精通していること
- LLM API（Gemini、Claude、OpenAIなど）の連携経験
- Tailwind CSSとPostgreSQLの使用経験
- 歓迎：改善の文化やシステム自動化に関心のある方`,
    },
    {
      id: "senior-ml",
      group: "関連あり",
      title: "シニアMLエンジニア",
      hint: "経験レベルでスコアが下がる例",
      text: `シニア機械学習エンジニア

応募資格：
- ML/AI分野での実務経験6年以上
- LLM API連携と大規模なRAGアーキテクチャに精通していること
- KubernetesとAWSへのモデルデプロイ経験
- 3〜5名のエンジニアチームを率いた経験
- 歓迎：研究発表、またはモデルのファインチューニング経験`,
    },
    {
      id: "ai-solutions",
      group: "関連あり",
      title: "AIソリューションエンジニア",
      hint: "技術以外の要件は評価しない例",
      text: `AIソリューションエンジニア（ジュニア）

必須：
- クライアントのアプリへのLLM API連携
- PythonとNext.jsによる開発
- 毎月の営業目標を達成できること
- 運転免許と自家用車をお持ちの方

歓迎：
- KubernetesまたはDockerの使用経験`,
    },
    {
      id: "perawat",
      group: "分野外",
      title: "クリニックの看護師",
      hint: "分野が異なるため評価しない例",
      text: `クリニックの看護師募集 – Sehat Sentosa病院

応募資格：
- 看護系の短大または大学を卒業した方
- 有効な看護師免許
- 救急外来での経験1年以上
- シフト勤務が可能な方
- 歓迎：救命処置の研修修了証`,
    },
    {
      id: "finance",
      group: "分野外",
      title: "経理・財務スタッフ",
      hint: "ITの要素が少しあっても分野外の例",
      text: `経理・財務スタッフ

必須：
- 会計学の学士号
- 財務諸表の作成と銀行勘定の照合ができること
- 税務の知識（所得税、付加価値税）
- 会計ソフトの使用経験
- Microsoft Excelが得意な方`,
    },
    {
      id: "terlalu-singkat",
      group: "特殊なケース",
      title: "とても短い求人",
      hint: "説明が少なすぎる例",
      text: `小さなプロジェクトでChatGPT APIを使える方を探しています。人事までご連絡ください。`,
    },
    {
      id: "bukan-lowongan",
      group: "特殊なケース",
      title: "Webサイト制作費の問い合わせ",
      hint: "求人ではない例",
      text: `こんにちは。会社紹介サイトの制作費用はどのくらいですか？来月までに完成させたいのですが、予算はあまりありません。`,
    },
  ],
};
