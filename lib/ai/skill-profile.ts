// Sumber kebenaran untuk Job Match: AI hanya memetakan syarat lowongan ke id di sini,
// level dan bukti ditentukan oleh data ini, bukan oleh AI.
import type { Locale } from "@/lib/i18n/config";

export type SkillLevel = "solid" | "dasar" | "belum"; // union type

export type Skill = {
  id: string;          // kunci unik yang nanti dipilih AI, format kebab-case
  label: string;       // nama yang tampil di UI (bahasa Indonesia)
  labels?: Partial<Record<Locale, string>>; // nama di bahasa lain; kosong = sama dengan `label`
  level: SkillLevel;
  description: string; // bantu AI nyocokin: sinonim, tools, cakupan skill-nya
  evidence: string[];  // slug project di lib/projects.ts yang jadi bukti
};

/** Nama skill sesuai bahasa halaman */
export const skillLabel = (skill: Skill, lang: Locale) => skill.labels?.[lang] ?? skill.label;

export const skillProfile: Skill[] = [
  {
    id: "llm-api",
    label: "Integrasi LLM API",
    labels: { en: "LLM API integration", ja: "LLM API連携" },
    level: "solid",
    description:
      "Memanggil dan mengintegrasikan API LLM seperti OpenAI, Claude, Gemini. Termasuk streaming, structured output (JSON schema), function/tool calling, dan generative AI di aplikasi web.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "rag",
    label: "RAG (Retrieval-Augmented Generation)",
    labels: { ja: "RAG（検索拡張生成）" },
    level: "solid",
    description:
      "Membangun pipeline Retrieval-Augmented Generation (RAG), chunking dokumen, retrieval konteks, grounding jawaban AI agar tidak halusinasi.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "vector-db",
    label: "Vector Database (Qdrant, pgvector)",
    labels: { ja: "ベクトルデータベース（Qdrant、pgvector）" },
    level: "solid",
    description:
      "Mengelola vector database dan semantic search menggunakan embeddings: Qdrant, pgvector, Pinecone, Chroma, text-embedding.",
    evidence: [],
  },
  {
    id: "prompt-engineering",
    label: "Prompt Engineering",
    labels: { ja: "プロンプトエンジニアリング" },
    level: "solid",
    description:
      "Merancang system prompt, few-shot prompting, guardrail anti-prompt-injection, rubrik penilaian AI, dan memastikan output LLM konsisten.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "ai-agent",
    label: "Agen AI & Agentic Workflow",
    labels: { en: "AI agents & agentic workflows", ja: "AIエージェント" },
    level: "solid",
    description:
      "Membangun agen AI: agentic workflow multi-langkah, tool/function calling, state graph, chaining, dan orkestrasi LLM (termasuk framework seperti LangGraph).",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "ai-automation",
    label: "Otomasi AI & Workflow",
    labels: { en: "AI & workflow automation", ja: "AI・業務の自動化" },
    level: "solid",
    description:
      "Otomatisasi proses bisnis dengan AI, grading otomatis, ekstraksi data dokumen/biodata, dan integrasi AI ke alur kerja operasional.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "nextjs",
    label: "Next.js",
    level: "solid",
    description:
      "Pengembangan aplikasi web full-stack menggunakan Next.js (App Router, Server Components, Route Handlers, SSR/SSG).",
    evidence: [],
  },
  {
    id: "flutter",
    label: "Flutter (Mobile)",
    labels: { ja: "Flutter（モバイル）" },
    level: "solid",
    description:
      "Pengembangan aplikasi mobile Android/iOS dengan Flutter dan Dart: Clean Architecture, BLoC, Riverpod, get_it, Material 3.",
    evidence: ["wynnsea-agent", "wynnsea-smart-home", "study-buddy", "warga-digital"],
  },
  {
    id: "react",
    label: "React",
    level: "solid",
    description:
      "Membangun antarmuka pengguna interaktif dan komponen frontend modern menggunakan React, hooks, dan state management.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "typescript",
    label: "TypeScript & JavaScript",
    level: "solid",
    description:
      "Pemrograman menggunakan TypeScript dan JavaScript modern (ES6+, Node.js, type safety).",
    evidence: [],
  },
  {
    id: "tailwind",
    label: "Tailwind CSS & UI Styling",
    labels: { ja: "Tailwind CSS・UIデザイン" },
    level: "solid",
    description:
      "Styling antarmuka web responsif, animasi (Framer Motion, Lenis), dan design system menggunakan Tailwind CSS dan CSS modern.",
    evidence: [],
  },
  {
    id: "python",
    label: "Python",
    level: "solid",
    description:
      "Pemrograman Python untuk backend AI, pengolahan data, scripting, dan integrasi layanan LLM.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "fastapi",
    label: "FastAPI",
    level: "solid",
    description:
      "Membangun REST API dan microservice AI berkinerja tinggi dengan Python FastAPI atau Flask.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "laravel",
    label: "Laravel & PHP",
    level: "solid",
    description:
      "Pengembangan aplikasi web full-stack dan backend menggunakan framework Laravel dan PHP.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "golang",
    label: "Go (Golang)",
    level: "dasar",
    description: "Membangun service backend dan HTTP server ringan dengan Go (Golang), termasuk bridge/CLI tanpa dependensi luar.",
    evidence: ["wynnsea-agent"],
  },
  {
    id: "rest-api",
    label: "REST API & Integrasi Sistem",
    labels: { en: "REST APIs & system integration", ja: "REST API・システム連携" },
    level: "solid",
    description:
      "Merancang, membangun, dan menguji RESTful API, webhook, serta menghubungkan layanan frontend, backend, dan pihak ketiga (Postman).",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "sql-db",
    label: "PostgreSQL, MySQL & Supabase",
    level: "solid",
    description:
      "Perancangan skema database relasional, query SQL, PostgreSQL, MySQL, serta Backend-as-a-Service Supabase (Auth, RLS, Storage).",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "git",
    label: "Git & Kolaborasi Kode",
    labels: { en: "Git & code collaboration", ja: "Git・共同開発" },
    level: "solid",
    description:
      "Version control menggunakan Git, GitHub, GitLab, branching workflow, dan kolaborasi tim.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "docker",
    label: "Docker & Linux",
    level: "dasar",
    description:
      "Containerization aplikasi menggunakan Docker, Docker Compose, deployment di Vercel/VPS, dan penggunaan sistem operasi Linux.",
    evidence: [],
  },
  {
    id: "sdlc",
    label: "SDLC & Agile/Scrum",
    labels: { ja: "SDLC・アジャイル／スクラム" },
    level: "solid",
    description:
      "Memahami dan menjalankan Software Development Life Cycle (SDLC): analisis kebutuhan, desain, implementasi, testing, deployment, maintenance; metodologi Agile/Scrum, sprint, user story.",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "project-tools",
    label: "Trello & Alat Kolaborasi",
    labels: { en: "Trello & collaboration tools", ja: "Trello・コラボレーションツール" },
    level: "solid",
    description:
      "Manajemen tugas dan kolaborasi tim dengan Trello (kanban board), GitHub Projects, serta desain/handoff UI dengan Figma.",
    evidence: [],
  },
  {
    id: "japanese",
    label: "Bahasa Jepang (JLPT N4)",
    labels: { en: "Japanese (JLPT N4)", ja: "日本語（JLPT N4）" },
    level: "solid",
    description:
      "Kemampuan berbahasa Jepang bersertifikat JLPT N4 dan pemahaman budaya kerja Jepang (Kaizen, komunikasi bisnis dasar).",
    evidence: ["minori-ai-rcr"],
  },
  {
    id: "english",
    label: "Bahasa Inggris (TOEFL & iTEP B1)",
    labels: { en: "English (TOEFL & iTEP B1)", ja: "英語（TOEFL・iTEP B1）" },
    level: "solid",
    description:
      "Kemampuan bahasa Inggris tingkat menengah (CEFR B1 / iTEP Essential & TOEFL Prediction 477) untuk membaca dokumentasi teknis dan komunikasi.",
    evidence: [],
  },
  {
    id: "kubernetes",
    label: "Kubernetes",
    level: "belum",
    description: "Orkestrasi container skala besar: Kubernetes, k8s, Helm.",
    evidence: [],
  },
  {
    id: "cloud-infra",
    label: "AWS / GCP / Azure",
    level: "belum",
    description:
      "Infrastruktur cloud enterprise seperti AWS (EC2, S3, Lambda, SageMaker), Google Cloud Platform (GCP), atau Microsoft Azure.",
    evidence: [],
  },
  {
    id: "model-training",
    label: "Pre-training & Fine-tuning Model (PyTorch/TensorFlow)",
    labels: { en: "Model pre-training & fine-tuning (PyTorch/TensorFlow)", ja: "モデルの事前学習・ファインチューニング（PyTorch／TensorFlow）" },
    level: "belum",
    description:
      "Melatih model deep learning dari nol atau fine-tuning bobot model menggunakan PyTorch, TensorFlow, CUDA.",
    evidence: [],
  },
  {
    id: "mlops",
    label: "MLOps",
    level: "belum",
    description:
      "Pipeline MLOps skala produksi seperti MLflow, Kubeflow, DVC, model registry, dan monitoring drift.",
    evidence: [],
  },
  {
    id: "data-engineering",
    label: "Big Data Engineering",
    labels: { ja: "ビッグデータ基盤" },
    level: "belum",
    description:
      "Pipeline big data dan ETL skala besar menggunakan Apache Spark, Kafka, Airflow, Hadoop, atau Snowflake.",
    evidence: [],
  },
];
