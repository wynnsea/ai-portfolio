import { limitAiRequest, type RateLimitRule } from "@/lib/rate-limit";
import { aiMessages, parseLocale } from "@/lib/ai/language";
import { runSeaRagAgent, type ChatTurn } from "@/lib/ai/sea-graph";
import {
  getPublicActivities,
  getPublicCertifications,
  getPublicPosts,
  getPublicProjects,
  getPublicSettings,
} from "@/lib/public-api";

const RATE_LIMIT: RateLimitRule = { name: "sea", limit: 15, windowSeconds: 10 * 60 };

export async function POST(request: Request) {
  const limited = await limitAiRequest(request, RATE_LIMIT);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.slice(0, 500) : "";
  const lang = parseLocale(body?.lang);
  if (!message.trim()) return Response.json({ error: aiMessages[lang].empty }, { status: 400 });

  const rawHistory: unknown[] = Array.isArray(body?.history) ? body.history : [];
  const history: ChatTurn[] = rawHistory
    .filter(
      (item: unknown): item is { role: "user" | "assistant"; text: string } =>
        typeof item === "object" &&
        item !== null &&
        ((item as { role?: unknown }).role === "user" || (item as { role?: unknown }).role === "assistant") &&
        typeof (item as { text?: unknown }).text === "string" &&
        Boolean((item as { text: string }).text.trim()),
    )
    .slice(-6)
    .map((item: { role: "user" | "assistant"; text: string }) => ({
      role: item.role,
      text: item.text.slice(0, 500),
    }));

  const [projects, posts, certifications, activities, settings] = await Promise.all([
    getPublicProjects(lang),
    getPublicPosts(lang),
    getPublicCertifications(lang),
    getPublicActivities(lang),
    getPublicSettings(lang),
  ]);

  const reply = await runSeaRagAgent({
    message,
    history,
    knowledgeInput: { projects, posts, certifications, activities, settings },
    lang,
  });

  return Response.json(reply);
}
