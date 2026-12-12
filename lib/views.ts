import { getPayloadClient } from "@/lib/payload";
import { getSitePool, TODAY_AR } from "@/lib/db";

/** Debajo de este número no se muestran las vistas ("12 vistas" juega en contra). */
export const VIEWS_DISPLAY_THRESHOLD = 100;

async function getPool() {
  return getSitePool(await getPayloadClient());
}

export async function incrementViews(slug: string): Promise<number> {
  const pool = await getPool();
  const { rows } = await pool.query<{ views: string }>(
    `INSERT INTO article_views (slug, views) VALUES ($1, 1)
     ON CONFLICT (slug) DO UPDATE SET views = article_views.views + 1, updated_at = now()
     RETURNING views`,
    [slug]
  );
  // Historial por día para el panel. Si falla, la vista total ya quedó contada.
  await pool
    .query(
      `INSERT INTO article_views_daily (slug, day, views) VALUES ($1, ${TODAY_AR}, 1)
       ON CONFLICT (slug, day) DO UPDATE SET views = article_views_daily.views + 1`,
      [slug]
    )
    .catch(() => {});
  return Number(rows[0]?.views ?? 0);
}

export async function getViews(slug: string): Promise<number> {
  try {
    const pool = await getPool();
    const { rows } = await pool.query<{ views: string }>(
      "SELECT views FROM article_views WHERE slug = $1",
      [slug]
    );
    return Number(rows[0]?.views ?? 0);
  } catch {
    // Si falla el contador, el artículo se tiene que ver igual.
    return 0;
  }
}
