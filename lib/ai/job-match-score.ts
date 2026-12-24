import { skillLabel, skillProfile, type SkillLevel } from "@/lib/ai/skill-profile";
import type { Extraction } from "@/lib/ai/job-match";
import { JobMatchResult } from "./types";
import type { Project } from "../projects";
import { projects as defaultProjects } from "../projects";
import { site } from "../site";
import type { Locale } from "../i18n/config";

type Requirement = Extraction["requirements"][number];

const BOBOT = { wajib: 3, plus: 1 };
const NILAI: Record<SkillLevel, number> = { solid: 1, dasar: 0.5, belum: 0 };

export type ScoreResult = {
  score: number;
  lowConfidence: boolean;
  outOfField: boolean;
  seniorityNote?: string;
  /** Seberapa jauh di atas level pemilik: dipakai untuk menulis ulang catatan senioritas per bahasa */
  seniorityGap?: "far" | "slight";
  matched: { label: string; level: SkillLevel; evidence: string[] }[];
  missing: string[];
};

export function scoreJob(ex: Extraction, lang: Locale = "id"): ScoreResult {
  // (0) Syarat di luar bidang Wayan tidak dinilai dan tidak masuk daftar gap.
  //     Syarat yang cocok ke skill di profil selalu dianggap relevan.
  const relevan = ex.requirements.filter((r) => r.relevan || r.skillId !== "lainnya");
  const outOfField = relevan.length < ex.requirements.length / 2;

  // (1) Satu skill dihitung sekali saja (pertahanan lapis 3).
  //     Kalau muncul dua kali, yang "wajib" yang dipakai.
  const perSkill = new Map<string, Requirement>();
  const lainnya: Requirement[] = [];

  for (const req of relevan) {
    if (req.skillId === "lainnya") {
      lainnya.push(req);
      continue;
    }
    const sebelumnya = perSkill.get(req.skillId);
    if (!sebelumnya || req.importance === "wajib") perSkill.set(req.skillId, req);
  }

  // (2) Hitung poin
  let total = 0;
  let didapat = 0;
  const matched: ScoreResult["matched"] = [];
  const missing: string[] = [];

  for (const [skillId, req] of perSkill) {
    const skill = skillProfile.find((s) => s.id === skillId);
    if (!skill) continue;

    total += BOBOT[req.importance];
    didapat += BOBOT[req.importance] * NILAI[skill.level];

    const label = skillLabel(skill, lang);
    if (skill.level === "belum") missing.push(label);
    else matched.push({ label, level: skill.level, evidence: skill.evidence });
  }

  for (const req of lainnya) {
    total += BOBOT[req.importance];
    missing.push(req.text);
  }

  let score = total > 0 ? (didapat / total) * 100 : 0;

  // (3) Penalti senioritas
  let seniorityNote: string | undefined;
  let seniorityGap: ScoreResult["seniorityGap"];
  const tahun = ex.minYears ?? 0;

  if (ex.seniority === "senior" || ex.seniority === "lead" || tahun >= 5) {
    score *= 0.6;
    seniorityNote = "Posisi ini sepertinya terlalu senior untuk level Wayan saat ini.";
    seniorityGap = "far";
  } else if (ex.seniority === "mid" || tahun >= 3) {
    score *= 0.85;
    seniorityNote = "Posisi ini meminta pengalaman sedikit di atas level Wayan saat ini.";
    seniorityGap = "slight";
  }

  return {
    score: Math.round(score),
    lowConfidence: perSkill.size + lainnya.length < 3,
    outOfField,
    seniorityNote,
    seniorityGap,
    matched,
    missing,
  };
}

/** Kalimat hasil Job Match per bahasa. {pos} = nama posisi, {name} = pemilik portfolio. Dipakai juga oleh analisis cadangan (mock.ts). */
export const JOB_TEXT: Record<Locale, {
  evidence: string;
  verdict: [string, string, string];
  gap: (list: string, more: boolean) => string;
  thisRole: string;
  outOfField: string;
  lowConfidence: string;
  judged: string;
  seniorityFar: string;
  senioritySlight: string;
}> = {
  id: {
    evidence: "Bukti",
    verdict: ["Sangat cocok", "Cukup cocok", "Masih ada beberapa kekurangan"],
    gap: (list, more) => ` Yang masih perlu dikembangkan: ${list}${more ? ", dan lainnya" : ""}.`,
    thisRole: "ini",
    outOfField: "Posisi {pos} sepertinya di luar bidang {name} (AI dan pengembangan perangkat lunak), jadi tidak diberi skor.",
    lowConfidence: "Syarat yang terbaca dari lowongan ini terlalu sedikit untuk dinilai dengan akurat. Coba tempel deskripsi lowongan yang lebih lengkap.",
    judged: "{verdict} untuk posisi {pos}. {name} memenuhi {matched} dari {total} syarat yang terbaca.",
    seniorityFar: "Posisi ini sepertinya terlalu senior untuk level {name} saat ini.",
    senioritySlight: "Posisi ini meminta pengalaman sedikit di atas level {name} saat ini.",
  },
  en: {
    evidence: "Evidence",
    verdict: ["Great fit", "Good fit", "A few gaps"],
    gap: (list, more) => ` Still to work on: ${list}${more ? ", and more" : ""}.`,
    thisRole: "this role",
    outOfField: "The {pos} position seems to be outside {name}'s field (AI and software development), so it isn't scored.",
    lowConfidence: "Too few requirements could be read from this job post to score it accurately. Try pasting a more complete description.",
    judged: "{verdict} for {pos}. {name} meets {matched} of the {total} requirements found.",
    seniorityFar: "This role looks too senior for {name}'s current level.",
    senioritySlight: "This role asks for a bit more experience than {name} has right now.",
  },
  ja: {
    evidence: "根拠",
    verdict: ["とても合っています", "おおむね合っています", "いくつかギャップがあります"],
    gap: (list, more) => `これから伸ばすスキル：${list}${more ? " など" : ""}。`,
    thisRole: "このポジション",
    outOfField: "{pos}は{name}の専門分野（AIとソフトウェア開発）の外にあるため、スコアはつけていません。",
    lowConfidence: "この求人から読み取れた要件が少なく、正確に評価できません。より詳しい募集要項を貼り付けてください。",
    judged: "{pos}に{verdict}。読み取れた{total}件の要件のうち、{name}は{matched}件を満たしています。",
    seniorityFar: "このポジションは、{name}の現在のレベルには上級すぎるようです。",
    senioritySlight: "このポジションは、{name}の現在の経験より少し上のレベルを求めています。",
  },
};

const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

/** Ubah hasil skoring menjadi format yang dibaca UI. */
export function buildJobMatchResult(
  ex: Extraction,
  s: ScoreResult,
  projectList: Project[] = defaultProjects,
  name: string = site.name,
  lang: Locale = "id",
): JobMatchResult {
  const tx = JOB_TEXT[lang];
  // Kumpulkan project bukti dari semua skill yang cocok, tanpa duplikat
  const slugs = [...new Set(s.matched.flatMap((m) => m.evidence))];

  const projects = slugs.slice(0, 3).flatMap((slug) => {
    const p = projectList.find((project) => project.slug === slug);
    if (!p) return [];
    const lewat = s.matched.filter((m) => m.evidence.includes(slug)).map((m) => m.label);
    return [{ slug, title: p.title, reason: `${tx.evidence}: ${lewat.join(", ")}` }];
  });

  const totalSyarat = s.matched.length + s.missing.length;
  const verdict = s.score >= 80 ? tx.verdict[0] : s.score >= 60 ? tx.verdict[1] : tx.verdict[2];
  const gap = s.missing.length ? tx.gap(s.missing.slice(0, 3).join(", "), s.missing.length > 3) : "";
  const pos = ex.position || tx.thisRole;

  // Pilihan B: kalau datanya terlalu sedikit, skor tidak dikirim dan ringkasan tidak memberi penilaian,
  // supaya skor palsu (misalnya dari prompt injection) tidak bocor lewat angka maupun teks.
  const summary = s.outOfField
    ? fill(tx.outOfField, { pos, name })
    : s.lowConfidence
      ? tx.lowConfidence
      : fill(tx.judged, { verdict, pos, name, matched: s.matched.length, total: totalSyarat }) + gap;
  const seniorityNote = s.seniorityGap
    ? fill(s.seniorityGap === "far" ? tx.seniorityFar : tx.senioritySlight, { name })
    : s.seniorityNote;

  // Lowongan yang tidak dinilai (beda bidang / kurang data) hanya dapat pesan:
  // tanpa skor, tanpa skill cocok, tanpa gap, tanpa project bukti.
  const dinilai = !s.outOfField && !s.lowConfidence;

  return {
    score: dinilai ? s.score : 0,
    summary,
    matched: dinilai ? s.matched.map((m) => m.label) : [],
    missing: dinilai ? s.missing : [],
    outOfField: s.outOfField,
    projects: dinilai ? projects : [],
    source: "ai",
    lowConfidence: s.lowConfidence,
    seniorityNote,
  };
}
