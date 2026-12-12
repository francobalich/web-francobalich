import type { Pool } from "pg";
import type { Payload } from "payload";

/**
 * Tablas propias del sitio, fuera del esquema de Payload: se crean solas la primera vez
 * (el adapter usa push: false y no hay migraciones), y Payload nunca las toca.
 */
const TABLES = `
  CREATE TABLE IF NOT EXISTS article_views (
    slug text PRIMARY KEY,
    views bigint NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS article_audio (
    slug text PRIMARY KEY,
    media_id text NOT NULL,
    url text NOT NULL,
    content_hash text NOT NULL,
    duration_seconds integer,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
`;

let ready: Promise<Pool> | null = null;

/** Pool de Postgres de Payload, con las tablas propias ya creadas. */
export function getSitePool(payload: Payload): Promise<Pool> {
  if (!ready) {
    ready = (async () => {
      const pool = (payload.db as unknown as { pool: Pool }).pool;
      await pool.query(TABLES);
      return pool;
    })().catch((err) => {
      ready = null; // reintentar en el próximo pedido
      throw err;
    });
  }
  return ready;
}
