import { getPayloadClient } from "@/lib/payload";
import { getSitePool, TODAY_AR } from "@/lib/db";

export interface DayPoint {
  day: string; // YYYY-MM-DD
  views: number;
}

export interface PostMetric {
  id: string;
  title: string;
  slug: string;
  status: string;
  publishedAt: string | null;
  total: number;
  last30: number;
  last7: number;
}

export interface Metrics {
  total: number;
  last7: number;
  last30: number;
  today: number;
  daily: DayPoint[];
  posts: PostMetric[];
  historySince: string | null;
}

const DAYS = 30;

/** Todas las métricas del panel: sin umbral, solo para el administrador. */
export async function getMetrics(): Promise<Metrics> {
  const payload = await getPayloadClient();
  const pool = await getSitePool(payload);

  const [totals, daily, perPost, since, posts] = await Promise.all([
    pool.query<{ total: string }>("SELECT COALESCE(SUM(views), 0) AS total FROM article_views"),
    pool.query<{ day: string; views: string }>(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COALESCE(SUM(v.views), 0) AS views
       FROM generate_series(${TODAY_AR} - ${DAYS - 1}, ${TODAY_AR}, interval '1 day') AS d(day)
       LEFT JOIN article_views_daily v ON v.day = d.day::date
       GROUP BY d.day ORDER BY d.day`
    ),
    pool.query<{ slug: string; total: string; last30: string; last7: string }>(
      `SELECT a.slug, a.views AS total,
              COALESCE(SUM(d.views) FILTER (WHERE d.day > ${TODAY_AR} - 30), 0) AS last30,
              COALESCE(SUM(d.views) FILTER (WHERE d.day > ${TODAY_AR} - 7), 0) AS last7
       FROM article_views a
       LEFT JOIN article_views_daily d ON d.slug = a.slug
       GROUP BY a.slug, a.views`
    ),
    pool.query<{ since: string | null }>(
      "SELECT to_char(MIN(day), 'YYYY-MM-DD') AS since FROM article_views_daily"
    ),
    payload.find({
      collection: "posts",
      depth: 0,
      limit: 500,
      sort: "-publishedAt",
      select: { title: true, slug: true, status: true, publishedAt: true },
    }),
  ]);

  const bySlug = new Map(perPost.rows.map((r) => [r.slug, r]));
  const dailyPoints = daily.rows.map((r) => ({ day: r.day, views: Number(r.views) }));

  const postMetrics: PostMetric[] = posts.docs.map((p) => {
    const doc = p as unknown as { id: string | number; title: string; slug: string; status: string; publishedAt?: string | null };
    const m = bySlug.get(doc.slug);
    return {
      id: String(doc.id),
      title: doc.title,
      slug: doc.slug,
      status: doc.status,
      publishedAt: doc.publishedAt ?? null,
      total: Number(m?.total ?? 0),
      last30: Number(m?.last30 ?? 0),
      last7: Number(m?.last7 ?? 0),
    };
  });
  postMetrics.sort((a, b) => b.total - a.total || b.last30 - a.last30);

  const sum = (from: number) => dailyPoints.slice(from).reduce((acc, d) => acc + d.views, 0);

  return {
    total: Number(totals.rows[0]?.total ?? 0),
    last30: sum(0),
    last7: sum(DAYS - 7),
    today: dailyPoints.at(-1)?.views ?? 0,
    daily: dailyPoints,
    posts: postMetrics,
    historySince: since.rows[0]?.since ?? null,
  };
}
