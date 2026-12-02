import { limitAiRequest, type RateLimitRule } from "@/lib/rate-limit";
import { aiMessages, parseLocale } from "@/lib/ai/language";
import { runJobMatchGraph } from "@/lib/ai/job-match";
import { getPublicProjects, getPublicSettings } from "@/lib/public-api";
import { projects as fallbackProjects } from "@/lib/projects";
import { site } from "@/lib/site";

const RATE_LIMIT: RateLimitRule = { name: "job-match", limit: 5, windowSeconds: 60 * 60 };

export async function POST(request: Request) {
  const limited = await limitAiRequest(request, RATE_LIMIT);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const jd = typeof body?.jd === "string" ? body.jd.slice(0, 6000) : "";
  const lang = parseLocale(body?.lang);
  if (jd.trim().length < 20) {
    return Response.json({ error: aiMessages[lang].jdTooShort }, { status: 400 });
  }

  const [projects, settings] = await Promise.all([
    getPublicProjects(lang).catch(() => fallbackProjects),
    getPublicSettings(lang).catch(() => null),
  ]);

  const ownerName = settings?.name ?? site.name;
  const { result, notAJobError, model } = await runJobMatchGraph({
    jd,
    projects,
    ownerName,
    lang,
  });

  if (notAJobError) {
    return Response.json({ error: notAJobError }, { status: 422 });
  }

  if (model) {
    console.log(`[job-match] dijawab oleh LangGraph (${model})`);
  }

  return Response.json(result);
}
