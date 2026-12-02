import { limitAiRequest, type RateLimitRule } from "@/lib/rate-limit";
import { aiMessages, parseLocale } from "@/lib/ai/language";
import { runBlogTldrGraph } from "@/lib/ai/workflows";
import { getPublicPost } from "@/lib/public-api";
import { getPost } from "@/lib/posts";

const RATE_LIMIT: RateLimitRule = { name: "tldr", limit: 10, windowSeconds: 60 * 60 };

export async function POST(request: Request) {
  const limited = await limitAiRequest(request, RATE_LIMIT);
  if (limited) return limited;

  const body = await request.json().catch(() => null);
  const slug = typeof body?.slug === "string" ? body.slug : null;
  const lang = parseLocale(body?.lang);
  if (!slug) {
    return Response.json({ error: aiMessages[lang].invalid }, { status: 400 });
  }

  const publicPost = await getPublicPost(slug, lang).catch(() => null);
  const post = publicPost ?? getPost(slug) ?? null;
  if (!post) {
    return Response.json({ error: aiMessages[lang].notFound }, { status: 404 });
  }

  const points = await runBlogTldrGraph(post, lang);
  return Response.json({ points });
}
