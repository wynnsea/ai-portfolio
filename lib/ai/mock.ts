// Jawaban cadangan tanpa AI, berbasis aturan sederhana. Dipakai otomatis kalau Gemini tidak bisa dihubungi
// (kuota habis, gangguan). Gaya bahasanya mengikuti docs/ai-guide.md bagian 7 dan bahasa halaman yang dibuka pengunjung.
import { about, site } from "@/lib/site";
import { projects, type Project } from "@/lib/projects";
import { sortedPosts, type Post } from "@/lib/posts";
import { certifications as defaultCertifications } from "@/lib/certifications";
import { activities as defaultActivities } from "@/lib/activities";
import { JOB_TEXT } from "@/lib/ai/job-match-score";
import { getDictionary, type Locale } from "@/lib/i18n";
import type { SiteSettings } from "@/lib/public-api";
import type { ExplainLevel, JobMatchResult, SeaReply } from "@/lib/ai/types";

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));
/** Data proyek ditulis dengan "saya"; SEA AI membicarakan pemiliknya sebagai orang ketiga. */
const thirdPerson = (s: string, name: string) => s.replace(/\bsaya\b/gi, name);

// ---------------------------------------------------------------------------
// SEA AI chat
// ---------------------------------------------------------------------------

type SeaCopy = {
  project: (p: Project, name: string) => string;
  openProject: (title: string) => string;
  jobMatch: (name: string) => string;
  projects: (name: string, n: number, list: string) => string;
  activities: (name: string, n: number, first?: { title: string; role: string }) => string;
  certifications: (name: string, n: number, list: string) => string;
  skills: (name: string, groups: string) => string;
  admin: (name: string) => string;
  contact: (name: string, email: string) => string;
  work: (name: string, now: { role: string; company: string }, before: { role: string; company: string }) => string;
  education: (name: string, degree: string, school: string) => string;
  japan: (name: string) => string;
  noPost: string;
  post: (name: string, title: string, excerpt: string) => string;
  hello: (name: string) => string;
  unknown: (name: string) => string;
  labels: Record<"jobMatch" | "projects" | "activities" | "certifications" | "skills" | "contact" | "about" | "post", string>;
};

const SEA_COPY: Record<Locale, SeaCopy> = {
  id: {
    project: (p, name) =>
      `${p.title}: ${thirdPerson(p.summary, name)} Di proyek ini ${name} berperan sebagai ${p.role}, dengan ${p.stack.slice(0, 3).join(", ")}, dan lainnya.`,
    openProject: (title) => `Buka ${title}`,
    jobMatch: (name) =>
      `Sedang mencari kandidat? Coba fitur Job Match: tempel deskripsi lowongannya, lalu saya cek kecocokan ${name} dengan posisi tersebut, lengkap dengan proyek yang relevan.`,
    projects: (name, n, list) =>
      `${name} sudah mengerjakan ${n} proyek, di antaranya ${list}. Sebagian besar tentang integrasi AI ke produk nyata. Mau lihat yang mana?`,
    activities: (name, n, first) =>
      `Di luar pekerjaan, ${name} aktif di ${n} kegiatan${first ? `, misalnya ${first.title} sebagai ${first.role}` : ""}.`,
    certifications: (name, n, list) => `${name} punya ${n} sertifikat${list ? `: ${list}` : ""}.`,
    skills: (name, groups) =>
      `Keahlian utama ${name} ada di tiga bidang: ${groups}. Fokusnya mengintegrasikan AI ke aplikasi, bukan melatih model dari nol.`,
    admin: (name) =>
      `Website ini adalah portofolio publik milik ${name} untuk menampilkan karya, proyek integrasi AI, dan artikelnya. Untuk berdiskusi atau bekerja sama, silakan hubungi ${name} lewat formulir kontak atau email.`,
    contact: (name, email) => `Cara termudah adalah lewat email ke ${email}. Kamu juga bisa membuka GitHub dan LinkedIn ${name}.`,
    work: (name, now, before) =>
      `Saat ini ${name} bekerja sebagai ${now.role} di ${now.company}. Sebelumnya dia menjadi ${before.role} di ${before.company}.`,
    education: (name, degree, school) =>
      `${name} lulusan ${degree} di ${school}. Selama kuliah, dia juga mengikuti program industri seperti Nusantara Data Center Academy dan Learning Factory PT Minori.`,
    japan: (name) =>
      `${name} mendalami budaya Jepang: lulus JLPT N4, pernah menjadi fasilitator di Bunkasai, dan membangun Minori AI RCR, sistem rekrutmen berbasis AI untuk PT Minori.`,
    noPost: "Belum ada artikel yang terbit. Tulisan pertama sedang disiapkan.",
    post: (name, title, excerpt) => `Tulisan terbaru ${name} berjudul "${title}". ${excerpt}`,
    hello: (name) => `Halo! Saya SEA AI, asisten ${name}. Silakan tanya tentang proyek, keahlian, pengalaman, atau cara menghubungi ${name}.`,
    unknown: (name) =>
      `Saya belum memahami pertanyaan itu. Coba tanyakan tentang proyek, keahlian, pengalaman kerja, pendidikan, atau kontak ${name}.`,
    labels: {
      jobMatch: "Coba Job Match",
      projects: "Lihat semua proyek",
      activities: "Lihat kegiatan",
      certifications: "Lihat sertifikasi",
      skills: "Lihat detail keahlian",
      contact: "Ke bagian kontak",
      about: "Lihat profil",
      post: "Baca artikelnya",
    },
  },
  en: {
    project: (p, name) => `${p.title}: ${p.summary} ${name}'s role on this project was ${p.role}, using ${p.stack.slice(0, 3).join(", ")}, and more.`,
    openProject: (title) => `Open ${title}`,
    jobMatch: (name) =>
      `Looking for a candidate? Try Job Match: paste the job description and I'll check how well ${name} fits the role, along with the projects that back it up.`,
    projects: (name, n, list) => `${name} has worked on ${n} projects, including ${list}. Most of them bring AI into real products. Which one would you like to see?`,
    activities: (name, n, first) =>
      `Outside of work, ${name} has taken part in ${n} activities${first ? `, such as ${first.title} as ${first.role}` : ""}.`,
    certifications: (name, n, list) => `${name} has ${n} certificates${list ? `: ${list}` : ""}.`,
    skills: (name, groups) => `${name}'s main skills cover three areas: ${groups}. The focus is on integrating AI into applications rather than training models from scratch.`,
    admin: (name) =>
      `This website is ${name}'s public portfolio, showing work, AI integration projects, and articles. To discuss a project or work together, please reach ${name} through the contact form or by email.`,
    contact: (name, email) => `The easiest way is by email at ${email}. You can also find ${name} on GitHub and LinkedIn.`,
    work: (name, now, before) => `${name} currently works as a ${now.role} at ${now.company}, after working as an ${before.role} at ${before.company}.`,
    education: (name, degree, school) =>
      `${name} graduated from ${school} (${degree}) and joined industry programs along the way, such as Nusantara Data Center Academy and the PT Minori Learning Factory.`,
    japan: (name) =>
      `${name} studies Japanese culture, passed JLPT N4, was a facilitator at Bunkasai, and built Minori AI RCR, an AI-based recruitment system for PT Minori.`,
    noPost: "No articles have been published yet. The first one is in the works.",
    post: (name, title, excerpt) => `${name}'s latest article is "${title}". ${excerpt}`,
    hello: (name) => `Hello! I'm SEA AI, ${name}'s assistant. Feel free to ask about projects, skills, experience, or how to get in touch.`,
    unknown: (name) => `I didn't quite understand that question. Try asking about ${name}'s projects, skills, work experience, education, or contact details.`,
    labels: {
      jobMatch: "Try Job Match",
      projects: "See all projects",
      activities: "See activities",
      certifications: "See certifications",
      skills: "See the skills",
      contact: "Go to contact",
      about: "See the profile",
      post: "Read the article",
    },
  },
  ja: {
    project: (p, name) => `${p.title}：${p.summary}このプロジェクトで${name}さんは${p.role}を担当し、${p.stack.slice(0, 3).join("、")}などを使いました。`,
    openProject: (title) => `${title}を開く`,
    jobMatch: (name) =>
      `候補者をお探しですか？ジョブマッチをお試しください。募集要項を貼り付けると、${name}さんとの相性を関連プロジェクトと一緒に確認します。`,
    projects: (name, n, list) => `${name}さんはこれまでに${n}件のプロジェクトを手がけました（${list}など）。多くはAIを実際のプロダクトに組み込むものです。どれをご覧になりますか？`,
    activities: (name, n, first) => `仕事以外では、${name}さんは${n}件の活動に参加しています${first ? `（例：${first.title}、${first.role}）` : ""}。`,
    certifications: (name, n, list) => `${name}さんは${n}件の資格を持っています${list ? `：${list}` : ""}。`,
    skills: (name, groups) => `${name}さんの主なスキルは3つの分野です：${groups}。モデルをゼロから学習させるのではなく、AIをアプリに組み込むことを専門にしています。`,
    admin: (name) =>
      `このサイトは${name}さんの公開ポートフォリオで、作品、AI連携プロジェクト、記事を紹介しています。ご相談は、お問い合わせフォームまたはメールで${name}さんまでお気軽にどうぞ。`,
    contact: (name, email) => `いちばん簡単なのはメール（${email}）です。GitHubやLinkedInでも${name}さんに連絡できます。`,
    work: (name, now, before) => `${name}さんは現在、${now.company}で${now.role}として働いています。以前は${before.company}で${before.role}を務めていました。`,
    education: (name, degree, school) =>
      `${name}さんは${school}の${degree}を卒業しました。在学中はNusantara Data Center AcademyやPT Minoriのラーニングファクトリーなど、産業プログラムにも参加しています。`,
    japan: (name) =>
      `${name}さんは日本の文化を学んでいて、JLPT N4に合格し、文化祭（Bunkasai）でファシリテーターを務めました。PT Minoriのために、AIを使った採用システムMinori AI RCRも開発しています。`,
    noPost: "公開中の記事はまだありません。最初の記事を準備しています。",
    post: (name, title, excerpt) => `${name}さんの最新記事は「${title}」です。${excerpt}`,
    hello: (name) => `こんにちは！${name}さんのアシスタント、SEA AIです。プロジェクト、スキル、経験、連絡方法など、何でも聞いてください。`,
    unknown: (name) => `すみません、ご質問の内容がよく分かりませんでした。${name}さんのプロジェクト、スキル、職歴、学歴、連絡先について聞いてみてください。`,
    labels: {
      jobMatch: "ジョブマッチを試す",
      projects: "すべてのプロジェクトを見る",
      activities: "活動を見る",
      certifications: "資格を見る",
      skills: "スキルを見る",
      contact: "お問い合わせへ",
      about: "プロフィールを見る",
      post: "記事を読む",
    },
  },
};

export function mockSeaReply(
  message: string,
  content: {
    projects?: Project[];
    posts?: Post[];
    certifications?: typeof defaultCertifications;
    activities?: typeof defaultActivities;
    settings?: SiteSettings;
  } = {},
  lang: Locale = "id",
): SeaReply {
  const q = message.toLowerCase();
  const name = content.settings?.name ?? site.name;
  const email = (content.settings ?? site).email;
  const projectList = content.projects ?? projects;
  const postList = content.posts ?? sortedPosts;
  const certificationList = content.certifications ?? defaultCertifications;
  const activityList = content.activities ?? defaultActivities;
  const copy = SEA_COPY[lang];
  const to = (reply: string, href: string, label: string): SeaReply => ({ reply, action: { type: "navigate", href, label } });

  // Cocok kalau pertanyaan menyebut judul lengkap, slug, atau kata pertama judul (mis. "minori")
  const project = projectList.find((p) => {
    const first = p.title.split(" ")[0].toLowerCase();
    return q.includes(p.title.toLowerCase()) || q.includes(p.slug.replaceAll("-", " ")) || (first.length > 3 && first !== "wynnsea" && q.includes(first));
  });
  if (project) return to(copy.project(project, name), `/projects/${project.slug}`, copy.openProject(project.title));

  if (has(q, ["lowongan", "recruit", "hire", "hiring", "cocok", "job", "loker", "rekrut", "kandidat", "good fit", "求人", "採用", "募集"])) {
    return to(copy.jobMatch(name), "/#job-match", copy.labels.jobMatch);
  }
  if (has(q, ["project", "proyek", "portfolio", "portofolio", "karya", "bikin apa", "プロジェクト", "作品", "制作"])) {
    return to(copy.projects(name, projectList.length, projectList.map((p) => p.title).join(", ")), "/#projects", copy.labels.projects);
  }
  if (has(q, ["kegiatan", "organisasi", "fasilitator", "panitia", "volunteer", "relawan", "pemateri", "lomba", "aktivitas", "activit", "活動", "ボランティア"])) {
    return to(copy.activities(name, activityList.length, activityList[0]), "/#activities", copy.labels.activities);
  }
  if (has(q, ["sertifikat", "sertifikasi", "certif", "toefl", "itep", "jlpt", "bahasa inggris", "english", "資格", "検定", "英語"])) {
    return to(copy.certifications(name, certificationList.length, certificationList.map((c) => c.title).join(", ")), "/#certifications", copy.labels.certifications);
  }
  if (has(q, ["skill", "bisa apa", "keahlian", "tech", "stack", "jago", "kemampuan", "スキル", "技術"])) {
    const t = getDictionary(lang).about;
    // Rincian dalam kurung dibuang supaya tidak ada kurung di dalam kurung
    const aiSkills = t.aiSkills.slice(0, 3).map((item) => item.replace(/\s*[（(].*$/, ""));
    const groups = [
      `${t.skillGroups.ai} (${aiSkills.join(", ")})`,
      `${t.skillGroups.web} (${about.skills[1].items.slice(0, 3).join(", ")})`,
      `${t.skillGroups.tools} (${about.skills[2].items.slice(0, 3).join(", ")})`,
    ].join("; ");
    return to(copy.skills(name, groups), "/#about", copy.labels.skills);
  }
  if (has(q, ["admin", "cms", "backoffice", "管理画面"])) return to(copy.admin(name), "/#contact", copy.labels.contact);
  if (has(q, ["kontak", "contact", "email", "hubungi", "linkedin", "github", "ngobrol", "reach", "連絡", "メール"])) {
    return to(copy.contact(name, email), "/#contact", copy.labels.contact);
  }
  if (has(q, ["kerja", "pengalaman", "experience", "kantor", "karier", "karir", "work", "career", "経験", "仕事", "職歴"])) {
    const [now, before] = about.experience;
    return to(copy.work(name, now, before), "/#about", copy.labels.about);
  }
  if (has(q, ["kuliah", "pendidikan", "takumi", "lulus", "kampus", "education", "study", "degree", "学歴", "大学", "卒業"])) {
    return to(copy.education(name, getDictionary(lang).about.degree, about.education.school), "/#about", copy.labels.about);
  }
  if (has(q, ["jepang", "japan", "nihongo", "anime", "kanji", "日本"])) return to(copy.japan(name), "/#certifications", copy.labels.certifications);
  if (has(q, ["blog", "artikel", "article", "tulisan", "nulis", "ブログ", "記事"])) {
    const latest = postList[0];
    return latest ? to(copy.post(name, latest.title, latest.excerpt), `/blog/${latest.slug}`, copy.labels.post) : { reply: copy.noPost };
  }
  if (/\b(halo|hai|hi|hello|hey|pagi|siang|malam|konnichiwa)\b/.test(q) || has(q, ["こんにちは", "はじめまして"])) return { reply: copy.hello(name) };
  return { reply: copy.unknown(name) };
}

// ---------------------------------------------------------------------------
// Job Match
// ---------------------------------------------------------------------------

// Kosakata skill yang dikenali dari teks lowongan. `owned` = dimiliki pemilik portofolio; `en`/`ja` diisi kalau namanya beda.
// `patterns` berupa regex yang dicocokkan di awal kata, jadi "git" tidak cocok dengan "digital".
const SKILLS: { label: string; en?: string; ja?: string; patterns: string[]; owned: boolean }[] = [
  { label: "Integrasi LLM API", en: "LLM API integration", ja: "LLM API連携", patterns: ["llm", "openai", "gpt", "claude", "gemini", "large language model", "generative ai", "genai"], owned: true },
  { label: "RAG", patterns: ["rag\\b", "retrieval"], owned: true },
  { label: "Vector database (Qdrant, pgvector)", ja: "ベクトルデータベース（Qdrant、pgvector）", patterns: ["vector", "qdrant", "pgvector", "pinecone", "embedding", "ベクトル"], owned: true },
  { label: "Prompt engineering", ja: "プロンプトエンジニアリング", patterns: ["prompt", "プロンプト"], owned: true },
  { label: "Agen AI", en: "AI agents", ja: "AIエージェント", patterns: ["agent", "agentic", "langgraph", "langchain", "llamaindex", "tool calling", "function calling", "エージェント"], owned: true },
  { label: "Python", patterns: ["python"], owned: true },
  { label: "TypeScript", patterns: ["typescript", "javascript"], owned: true },
  { label: "React", patterns: ["react"], owned: true },
  { label: "Next.js", patterns: ["next\\.?js"], owned: true },
  { label: "FastAPI", patterns: ["fastapi", "flask"], owned: true },
  { label: "Laravel & PHP", patterns: ["laravel", "php"], owned: true },
  { label: "Go", patterns: ["golang", "go\\b(?=[,/)]|$)"], owned: true },
  { label: "Flutter", patterns: ["flutter", "dart\\b", "mobile app", "aplikasi mobile", "モバイルアプリ"], owned: true },
  { label: "Tailwind CSS", patterns: ["tailwind"], owned: true },
  { label: "REST API", patterns: ["rest\\b", "restful", "api\\b"], owned: true },
  { label: "PostgreSQL, MySQL & Supabase", patterns: ["postgres", "sql", "mysql", "supabase"], owned: true },
  { label: "Docker", patterns: ["docker", "container"], owned: true },
  { label: "Git", patterns: ["git\\b", "github", "gitlab"], owned: true },
  { label: "SDLC & Agile/Scrum", patterns: ["sdlc", "agile", "scrum", "sprint", "software development life cycle"], owned: true },
  { label: "Trello & alat kolaborasi", en: "Trello & collaboration tools", ja: "Trello・コラボレーションツール", patterns: ["trello", "kanban", "jira", "notion"], owned: true },
  { label: "Computer vision", ja: "コンピュータビジョン", patterns: ["computer vision", "opencv", "vision"], owned: true },
  { label: "Bahasa Jepang (JLPT N4)", en: "Japanese (JLPT N4)", ja: "日本語（JLPT N4）", patterns: ["jepang", "japanese", "jlpt", "日本語"], owned: true },
  { label: "Bahasa Inggris (TOEFL, iTEP)", en: "English (TOEFL, iTEP)", ja: "英語（TOEFL・iTEP）", patterns: ["inggris", "english", "toefl", "ielts", "英語"], owned: true },
  { label: "Kubernetes", patterns: ["kubernetes", "k8s"], owned: false },
  { label: "AWS / GCP", patterns: ["aws", "gcp", "google cloud", "azure"], owned: false },
  { label: "Fine-tuning model", en: "Model fine-tuning", ja: "モデルのファインチューニング", patterns: ["fine-?tun", "training model", "pytorch", "tensorflow", "ファインチューニング"], owned: false },
  { label: "MLOps", patterns: ["mlops", "mlflow"], owned: false },
  { label: "Java", patterns: ["java(?!script)"], owned: false },
  { label: "Data engineering", ja: "データエンジニアリング", patterns: ["spark", "airflow", "etl\\b", "data pipeline"], owned: false },
];

const matchesSkill = (text: string, patterns: string[]) => patterns.some((p) => new RegExp(`(^|[^a-z])${p}`, "i").test(text));

const JOB_COPY: Record<Locale, { count: (name: string, owned: number, total: number) => string; complete: string; unsure: string; none: string; via: (list: string) => string }> = {
  id: {
    count: (name, owned, total) => ` ${name} memiliki ${owned} dari ${total} keahlian yang disebut di lowongan ini.`,
    complete: " Semua keahlian yang disebut sudah dikuasai.",
    unsure: " Keahlian teknis yang terbaca masih sedikit, jadi hasil ini belum pasti.",
    none: "Tidak ada keahlian teknis yang spesifik di teks ini. Coba tempel deskripsi lowongan yang lebih lengkap supaya analisisnya akurat.",
    via: (list) => `Cocok lewat ${list}`,
  },
  en: {
    count: (name, owned, total) => ` ${name} has ${owned} of the ${total} skills mentioned in this job post.`,
    complete: " Nothing mentioned is missing.",
    unsure: " Only a few technical skills could be read, so this result is not certain.",
    none: "No specific technical skills were found in this text. Try pasting a more complete job description for an accurate analysis.",
    via: (list) => `Matches through ${list}`,
  },
  ja: {
    count: (name, owned, total) => `この求人に書かれている${total}件のスキルのうち、${name}は${owned}件を持っています。`,
    complete: "不足しているスキルはありません。",
    unsure: "読み取れた技術スキルが少ないため、この結果は確実ではありません。",
    none: "この文章からは具体的な技術スキルが見つかりませんでした。より詳しい募集要項を貼り付けてください。",
    via: (list) => `一致：${list}`,
  },
};

export function mockJobMatch(jd: string, projectList: Project[] = projects, name: string = site.name, lang: Locale = "id"): JobMatchResult {
  const text = jd.toLowerCase();
  const copy = JOB_COPY[lang];
  const label = (s: (typeof SKILLS)[number]) => (lang === "id" ? s.label : (s[lang] ?? s.label));
  const found = SKILLS.filter((s) => matchesSkill(text, s.patterns));
  const matched = found.filter((s) => s.owned).map(label);
  const missing = found.filter((s) => !s.owned).map(label);

  // Kalau skill yang terdeteksi sedikit, skor ditarik ke tengah (kurang yakin)
  const raw = found.length ? matched.length / found.length : 0.5;
  const confidence = Math.min(1, found.length / 5);
  const score = Math.round(Math.min(96, Math.max(30, 50 + (raw * 100 - 50) * confidence - missing.length * 2)));

  const ranked = projectList
    .map((p) => {
      const hay = `${p.category} ${p.stack.join(" ")} ${p.summary}`.toLowerCase();
      return { p, hits: found.filter((s) => matchesSkill(hay, s.patterns)).map(label) };
    })
    .sort((a, b) => b.hits.length - a.hits.length)
    .slice(0, 3);

  const { verdict, gap } = JOB_TEXT[lang];
  const verdictText = `${verdict[score >= 80 ? 0 : score >= 60 ? 1 : 2]}${lang === "ja" ? "。" : "."}`;

  return {
    score,
    summary: found.length
      ? verdictText +
        copy.count(name, matched.length, found.length) +
        (missing.length ? gap(missing.join(", "), false) : copy.complete) +
        (found.length < 3 ? copy.unsure : "")
      : copy.none,
    matched,
    missing,
    projects: ranked.map(({ p, hits }) => ({ slug: p.slug, title: p.title, reason: hits.length ? copy.via(hits.slice(0, 3).join(", ")) : p.category })),
    source: "mock",
  };
}

// ---------------------------------------------------------------------------
// Penjelas proyek per level
// ---------------------------------------------------------------------------

type ExplainCopy = Record<ExplainLevel, (p: Project, name: string, results: string) => string>;

const EXPLAIN_COPY: Record<Locale, ExplainCopy> = {
  id: {
    recruiter: (p, name, results) =>
      `${p.title}: ${thirdPerson(p.summary, name)} ${name} berperan sebagai ${p.role}.${results ? ` Hasilnya: ${results}.` : ""} Keahlian yang dipakai: ${p.stack.slice(0, 4).join(", ")}.`,
    engineer: (p, name, results) =>
      `Stack: ${p.stack.join(", ")}. Tantangannya: ${thirdPerson(p.challenge, name)} Pendekatannya: ${p.approach.map((a, i) => `(${i + 1}) ${thirdPerson(a, name)}`).join(" ")}${results ? ` Hasil akhirnya: ${results}.` : ""}`,
    awam: (p, name) => `${thirdPerson(p.summary, name)} ${name} merancang ${p.title} supaya mudah dipakai, tanpa perlu memahami teknologi di baliknya.`,
  },
  en: {
    recruiter: (p, name, results) =>
      `${p.title}: ${p.summary} ${name}'s role was ${p.role}.${results ? ` Results: ${results}.` : ""} Skills used: ${p.stack.slice(0, 4).join(", ")}.`,
    engineer: (p, _name, results) =>
      `Stack: ${p.stack.join(", ")}. The challenge: ${p.challenge} The approach: ${p.approach.map((a, i) => `(${i + 1}) ${a}`).join(" ")}${results ? ` Outcome: ${results}.` : ""}`,
    awam: (p, name) => `${p.summary} ${name} designed ${p.title} to be easy to use, with no need to understand the technology behind it.`,
  },
  ja: {
    recruiter: (p, name, results) =>
      `${p.title}：${p.summary}${name}さんの役割は${p.role}です。${results ? `成果：${results}。` : ""}使用した技術：${p.stack.slice(0, 4).join("、")}。`,
    engineer: (p, _name, results) =>
      `技術スタック：${p.stack.join("、")}。課題：${p.challenge}アプローチ：${p.approach.map((a, i) => `(${i + 1}) ${a}`).join(" ")}${results ? `成果：${results}。` : ""}`,
    awam: (p, name) => `${p.summary}${name}さんは、仕組みを知らなくても簡単に使えるように${p.title}を設計しました。`,
  },
};

export function mockExplain(p: Project, level: ExplainLevel, name: string = site.name, lang: Locale = "id"): string {
  const results = p.results.map((r) => `${r.value} (${r.label})`).join(", ");
  return EXPLAIN_COPY[lang][level](p, name, results);
}

// ---------------------------------------------------------------------------
// TL;DR artikel
// ---------------------------------------------------------------------------

const TLDR_COPY: Record<Locale, { point: (heading: string) => string; gist: (quote: string) => string }> = {
  id: { point: (h) => `Poin penting: ${h}`, gist: (q) => `Intinya: ${q}` },
  en: { point: (h) => `Key point: ${h}`, gist: (q) => `In short: ${q}` },
  ja: { point: (h) => `ポイント：${h}`, gist: (q) => `まとめ：${q}` },
};

/** null = artikel tanpa subjudul maupun kutipan; pemanggil memakai kutipan pembukanya */
export function mockTldr(post: Post, lang: Locale = "id"): string[] | null {
  const copy = TLDR_COPY[lang];
  const headings = post.content.flatMap((b) => (b.type === "h2" ? [b.text.replace(/^\d+\.\s*/, "")] : []));
  const quote = post.content.find((b) => b.type === "quote");
  const points = [...headings.slice(0, 3).map(copy.point), ...(quote?.type === "quote" ? [copy.gist(quote.text)] : [])];
  return points.length ? points : null;
}
