import type { Pool } from "pg";
import { getPayloadClient } from "@/lib/payload";

/** Debajo de este número no se muestran las vistas ("12 vistas" juega en contra). */
export const VIEWS_DISPLAY_THRESHOLD = 100;

/**
 * Las vistas viven en una tabla propia, fuera del esquema de Payload: así no hace falta
 * migración (el adapter usa push: false) y Payload nunca la toca.
 */
let ready: Promise<Pool> | null = null;

async function getPool(): Promise<Pool> {
  if (!ready) {
    ready = (async () => {
      const payload = await getPayloadClient();
      const pool = (payload.db as unknown as { pool: Pool }).pool;
      await pool.query(`
        CREATE TABLE IF NOT EXISTS article_views (
          slug text PRIMARY KEY,
          views bigint NOT NULL DEFAULT 0,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `);
      return pool;
    })().catch((err) => {
      ready = null; // reintentar en el próximo pedido
      throw err;
    });
  }
  return ready;
}

export async function incrementViews(slug: string): Promise<number> {
  const pool = await getPool();
  const { rows } = await pool.query<{ views: string }>(
    `INSERT INTO article_views (slug, views) VALUES ($1, 1)
     ON CONFLICT (slug) DO UPDATE SET views = article_views.views + 1, updated_at = now()
     RETURNING views`,
    [slug]
  );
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
