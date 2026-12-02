import { limitAiRequest, type RateLimitRule } from "@/lib/rate-limit";
import { aiMessages, parseLocale } from "@/lib/ai/language";
import type { ExplainLevel } from "@/lib/ai/types";
import { runProjectExplainGraph } from "@/lib/ai/workflows";
import { getPublicProject, getPublicSettings } from "@/lib/public-api";
import { getProject } from "@/lib/projects";
import { site } from "@/lib/site";

const LEVELS: ExplainLevel[] = ["recruiter", "engineer", "awam"];

const RATE_LIMIT: RateLimitRule = { name: "explain", limit: 10, windowSeconds: 60 * 60 };

export async function POST(request: Request) {
  const limited = await limitAiRequest(request, RATE_LIMIT);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const level = LEVELS.find((l) => l === body?.level);
  const slug = typeof body?.slug === "string" ? body.slug : null;
  const lang = parseLocale(body?.lang);
  if (!level || !slug) {
    return Response.json({ error: aiMessages[lang].invalid }, { status: 400 });
  }

  const [publicProject, settings] = await Promise.all([
    getPublicProject(slug, lang).catch(() => null),
    getPublicSettings(lang).catch(() => null),
  ]);

  const project = publicProject ?? getProject(slug) ?? null;
  if (!project) {
    return Response.json({ error: aiMessages[lang].notFound }, { status: 404 });
  }

  const ownerName = settings?.name ?? site.name;
  const text = await runProjectExplainGraph(project, level, ownerName, lang);

  return Response.json({ text });
}
