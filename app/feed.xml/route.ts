import { getPayloadClient } from "@/lib/payload";
import { articleTypeLabel } from "@/lib/articleTypes";

export const revalidate = 3600;

const BASE = "https://francobalich.com";

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** GET /feed.xml — RSS 2.0 con los últimos artículos publicados. */
export async function GET() {
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "posts",
    where: { status: { equals: "published" } },
    sort: "-publishedAt",
    limit: 30,
    depth: 0,
    select: { title: true, slug: true, excerpt: true, publishedAt: true, createdAt: true, tags: true, articleType: true },
  });

  const items = docs
    .map((p) => {
      const date = new Date((p.publishedAt as string | null) ?? (p.createdAt as string));
      const url = `${BASE}/articles/${p.slug}`;
      const type = articleTypeLabel(p.articleType);
      const tags = [...(type ? [type] : []), ...((p.tags ?? []) as { tag: string }[]).map((t) => t.tag)]
        .map((t) => `<category>${xml(t)}</category>`)
        .join("");
      return `<item><title>${xml(String(p.title))}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${date.toUTCString()}</pubDate><description>${xml(String(p.excerpt ?? ""))}</description>${tags}</item>`;
    })
    .join("");

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Franco Balich - Artículos</title>
<link>${BASE}/articles</link>
<description>Artículos sobre desarrollo de software, IA, IoT y tecnología, para quienes están empezando.</description>
<language>es-AR</language>
<atom:link href="${BASE}/feed.xml" rel="self" type="application/rss+xml"/>
${items}
</channel></rss>`;

  return new Response(body, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
