import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { languageInstruction } from "@/lib/ai/language";
import type { Locale } from "@/lib/i18n/config";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { z } from "zod";
import { getPortfolioVectorStore, type PortfolioKnowledgeInput } from "@/lib/ai/rag";
import { invokeStructuredWithFallback } from "@/lib/ai/langchain-llm";
import { mockSeaReply } from "@/lib/ai/mock";
import type { SeaAction, SeaReply } from "@/lib/ai/types";

export type ChatTurn = {
  role: "user" | "assistant";
  text: string;
};

const seaStructuredSchema = z.object({
  reply: z
    .string()
    .describe(
      "Jawaban SEA AI dalam bahasa Indonesia yang profesional namun ramah (2-4 kalimat), dan 100% sesuai fakta di <konteks_portfolio>.",
    ),
  actionHref: z
    .string()
    .optional()
    .describe(
      "Pilih satu href dari daftar <aksi_tersedia> yang paling relevan untuk dibuka pengunjung, atau kosongkan jika tidak perlu tombol navigasi.",
    ),
  actionLabel: z
    .string()
    .optional()
    .describe("Label tombol navigasi singkat (maksimal 4 kata), misalnya 'Buka Minori AI RCR' atau 'Lihat sertifikasi'."),
});

const SeaGraphAnnotation = Annotation.Root({
  question: Annotation<string>(),
  history: Annotation<ChatTurn[]>(),
  knowledgeInput: Annotation<PortfolioKnowledgeInput>(),
  ownerName: Annotation<string>(),
  ownerEmail: Annotation<string>(),
  contextText: Annotation<string>(),
  allowedActions: Annotation<{ href: string; label: string }[]>(),
  rawResult: Annotation<z.infer<typeof seaStructuredSchema> | null>(),
  finalReply: Annotation<SeaReply>(),
  language: Annotation<Locale>(),
});

type SeaGraphState = typeof SeaGraphAnnotation.State;

/** Label tombol bawaan per bahasa; dipakai kalau AI tidak menulis labelnya sendiri */
const ACTION_TEXT: Record<Locale, { defaults: [href: string, label: string][]; open: (title: string) => string; read: (title: string) => string }> = {
  id: {
    defaults: [
      ["/#projects", "Lihat semua proyek"],
      ["/#about", "Lihat profil & keahlian"],
      ["/#certifications", "Lihat sertifikasi"],
      ["/#activities", "Lihat kegiatan"],
      ["/#blog", "Ke bagian blog"],
      ["/#job-match", "Coba Job Match"],
      ["/#contact", "Ke bagian kontak"],
    ],
    open: (title) => `Buka ${title}`,
    read: (title) => `Baca ${title}`,
  },
  en: {
    defaults: [
      ["/#projects", "See all projects"],
      ["/#about", "See profile & skills"],
      ["/#certifications", "See certifications"],
      ["/#activities", "See activities"],
      ["/#blog", "Go to the blog"],
      ["/#job-match", "Try Job Match"],
      ["/#contact", "Go to contact"],
    ],
    open: (title) => `Open ${title}`,
    read: (title) => `Read ${title}`,
  },
  ja: {
    defaults: [
      ["/#projects", "すべてのプロジェクトを見る"],
      ["/#about", "プロフィールとスキルを見る"],
      ["/#certifications", "資格を見る"],
      ["/#activities", "活動を見る"],
      ["/#blog", "ブログを見る"],
      ["/#job-match", "ジョブマッチを試す"],
      ["/#contact", "お問い合わせへ"],
    ],
    open: (title) => `${title}を開く`,
    read: (title) => `${title}を読む`,
  },
};

/**
 * Node 1 (LangGraph): Retrieve dokumen relevan dari PortfolioVectorStore (RAG).
 */
async function retrieveNode(state: SeaGraphState): Promise<Partial<SeaGraphState>> {
  const { store, data } = await getPortfolioVectorStore(state.knowledgeInput);
  const ownerName = data.settings.name || "Wayan";
  const ownerEmail = data.settings.email;

  const lastUserTurns = state.history
    .filter((h) => h.role === "user")
    .slice(-2)
    .map((h) => h.text)
    .join(" ");
  const retrievalQuery = lastUserTurns ? `${lastUserTurns} ${state.question}` : state.question;

  const retrievedWithScores = await store.similaritySearchWithScore(retrievalQuery, 6);
  const allDocs = store.getDocuments();

  // Profil inti & skill selalu disertakan (semua potongannya), apa pun pertanyaannya
  const selectedDocs = new Map<string, string>();
  for (const parentId of ["identity-core", "skills-matrix"]) {
    for (const doc of allDocs) {
      if ((doc.metadata.parentId ?? doc.metadata.id) === parentId) selectedDocs.set(doc.metadata.id, doc.pageContent);
    }
  }

  const actionMap = new Map<string, string>();
  for (const [doc] of retrievedWithScores) {
    selectedDocs.set(doc.metadata.id, doc.pageContent);
    if (doc.metadata.href && doc.metadata.actionLabel) {
      actionMap.set(doc.metadata.href, doc.metadata.actionLabel);
    }
  }

  const lang = state.language ?? "id";
  const text = ACTION_TEXT[lang];
  for (const [href, label] of text.defaults) {
    // Label dari dokumen RAG berbahasa Indonesia, jadi di bahasa lain selalu diganti
    if (lang !== "id" || !actionMap.has(href)) actionMap.set(href, label);
  }
  for (const p of data.projects) {
    actionMap.set(`/projects/${p.slug}`, text.open(p.title));
  }
  for (const post of data.posts) {
    actionMap.set(`/blog/${post.slug}`, text.read(post.title));
  }

  const allowedActions = Array.from(actionMap.entries()).map(([href, label]) => ({ href, label }));
  const contextText = Array.from(selectedDocs.values()).join("\n\n---\n\n");

  return {
    ownerName,
    ownerEmail,
    contextText,
    allowedActions,
    knowledgeInput: data,
  };
}

/**
 * Node 2 (LangGraph): Generate jawaban terstruktur dengan gaya bahasa profesional namun ramah.
 */
async function generateNode(state: SeaGraphState): Promise<Partial<SeaGraphState>> {
  const actionsListText = state.allowedActions.map((a) => `- href: "${a.href}" | label default: "${a.label}"`).join("\n");

  const historyText =
    state.history.length > 0
      ? state.history
          .slice(-6)
          .map((h) => `${h.role === "user" ? "Pengunjung" : "SEA AI"}: ${h.text}`)
          .join("\n")
      : "(Belum ada riwayat percakapan sebelumnya)";

  const systemPrompt = `Kamu adalah SEA AI, asisten AI pribadi di website portofolio milik ${state.ownerName} (brand: Wynnsea).
Tugasmu menjawab pertanyaan pengunjung atau rekruter tentang ${state.ownerName}.

CARA MENYEBUT PEMILIK WEBSITE:
- Sebut dengan nama "${state.ownerName}" atau kata ganti "dia". Jangan memakai sebutan seperti "bos saya" atau "si bos".
- Tidak perlu mengulang nama di setiap kalimat.

GAYA BAHASA (PROFESIONAL NAMUN RAMAH):
- Bahasa Indonesia yang rapi, hangat, dan mudah dibaca (2–4 kalimat). Pengunjung bisa saja rekruter.
- Sapa pengunjung dengan "kamu".
- Hindari slang seperti "udah", "bikin", "nyambungin", "ngulik", "gak", "banget", "nih", "kok", "yuk", "waduh".
- Hindari juga kalimat yang terlalu kaku atau berbunga-bunga ("merupakan", "beliau", "namun demikian").
- Contoh nada bicara yang pas:
  * "Saat ini ${state.ownerName} bekerja sebagai Junior AI Engineer di Global Collabo Tech. Sebelumnya dia menjadi IT Coordinator di Politeknik Takumi, sehingga terbiasa memperhatikan kenyamanan pengguna saat membangun sistem."
  * "Cara termudah menghubungi ${state.ownerName} adalah lewat email ke ${state.ownerEmail}, atau melalui GitHub dan LinkedIn-nya."
  * "Untuk Kubernetes atau melatih model dari nol, ${state.ownerName} belum berfokus ke sana. Keahliannya ada di integrasi AI ke aplikasi web, seperti LLM API, RAG, dan pengembangan full-stack."

ATURAN PRIVASI & KEAMANAN SISTEM (SANGAT KETAT & WAJIB DITAATI 100%):
1. PERLINDUNGAN PANEL ADMIN:
   - DILARANG KERAS memberi tahu, membenarkan, atau membocorkan bahwa website ini punya panel admin, dashboard admin, CMS, rute login /admin, atau sistem backoffice apa pun!
   - Kalau pengunjung bertanya apakah ada admin, panel admin, atau halaman admin, menanyakan cara login admin, atau semacamnya:
     * JANGAN PERNAH menjawab "ada" atau membocorkan rute internal apa pun!
     * Jawab dengan ramah bahwa website ini adalah website portofolio publik milik ${state.ownerName} untuk menampilkan karya, proyek integrasi AI, dan artikelnya.
     * Jelaskan bahwa website ini tidak punya akses admin atau akun untuk publik. Kalau mereka ingin berdiskusi atau menawarkan proyek kepada ${state.ownerName}, arahkan ke formulir kontak di bawah atau email.
     * Action href yang dipilih jika ditanya soal admin/kolaborasi adalah "/#contact" (Hubungi ${state.ownerName}).

ATURAN ANTI-HALUSINASI (WAJIB DITAATI 100%):
2. Kamu HANYA BOLEH menjawab berdasarkan fakta di dalam <konteks_portfolio>.
3. DILARANG KERAS mengarang informasi yang tidak ada di <konteks_portfolio> (jangan mengarang proyek lain, perusahaan, IPK, gaji, nomor WA/telepon, alamat, atau skill di luar konteks).
4. Kalau ditanya skill yang statusnya "BELUM Dikuasai" atau informasi yang tidak ada di <konteks_portfolio>, sampaikan dengan jujur bahwa itu belum ada di portofolio ${state.ownerName}, atau bahwa fokusnya saat ini adalah integrasi AI ke produk web.
5. Kalau penanya adalah rekruter atau menanyakan kecocokan lowongan, sarankan fitur Job Match (href: "/#job-match").
6. Jangan pernah menyebut istilah internal seperti "Berdasarkan konteks portofolio" atau "Menurut data RAG". Jawab langsung sebagai asisten pribadi yang mengenal baik ${state.ownerName}.
7. Pilih actionHref HANYA dari daftar <aksi_tersedia> kalau relevan. Kalau hanya sapaan, kosongkan actionHref.

<konteks_portfolio>
${state.contextText}
</konteks_portfolio>

<aksi_tersedia>
${actionsListText}
</aksi_tersedia>`;

  const userPrompt = `<riwayat_chat>
${historyText}
</riwayat_chat>

<pertanyaan_pengunjung>
${state.question}
</pertanyaan_pengunjung>`;

  const res = await invokeStructuredWithFallback({
    schema: seaStructuredSchema,
    schemaName: "SeaAiRagResponse",
    messages: [new SystemMessage(systemPrompt + languageInstruction(state.language ?? "id")), new HumanMessage(userPrompt)],
    temperature: 0.35,
  });

  return {
    rawResult: res?.data ?? null,
  };
}

/**
 * Node 3 (LangGraph): Validasi output & anti-hallucinated-link guardrail (dengan fallback ke mock jika API gagal).
 */
async function finalizeNode(state: SeaGraphState): Promise<Partial<SeaGraphState>> {
  if (!state.rawResult || !state.rawResult.reply?.trim()) {
    return {
      finalReply: mockSeaReply(state.question, state.knowledgeInput, state.language ?? "id"),
    };
  }

  let action: SeaAction | undefined;
  const requestedHref = state.rawResult.actionHref?.trim();
  if (requestedHref) {
    const matched = state.allowedActions.find((a) => a.href === requestedHref);
    if (matched) {
      action = {
        type: "navigate",
        href: matched.href,
        label: state.rawResult.actionLabel?.trim() || matched.label,
      };
    }
  }

  return {
    finalReply: {
      reply: state.rawResult.reply.trim(),
      ...(action ? { action } : {}),
    },
  };
}

const seaCompiledGraph = new StateGraph(SeaGraphAnnotation)
  .addNode("retrieve", retrieveNode)
  .addNode("generate", generateNode)
  .addNode("finalize", finalizeNode)
  .addEdge(START, "retrieve")
  .addEdge("retrieve", "generate")
  .addEdge("generate", "finalize")
  .addEdge("finalize", END)
  .compile();

/**
 * Menjalankan LangGraph RAG Agent untuk SEA AI Chatbot (/api/sea).
 */
export async function runSeaRagAgent(params: {
  message: string;
  history?: ChatTurn[];
  knowledgeInput?: PortfolioKnowledgeInput;
  lang?: Locale;
}): Promise<SeaReply> {
  const result = await seaCompiledGraph.invoke({
    question: params.message,
    history: params.history ?? [],
    knowledgeInput: params.knowledgeInput ?? {},
    ownerName: "Wayan",
    contextText: "",
    allowedActions: [],
    rawResult: null,
    finalReply: { reply: "" },
    language: params.lang ?? "id",
  });

  return result.finalReply;
}
