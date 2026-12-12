import type { Pool } from "pg";
import type { Payload } from "payload";

/**
 * Tablas propias del sitio, fuera del esquema de Payload: se crean solas la primera vez
 * y Payload nunca las toca (sus migraciones solo cubren las colecciones).
 *
 * Seguridad por filas (RLS) activada y sin políticas, igual que las tablas de Payload:
 * la API pública de Supabase no puede leerlas ni escribirlas; el sitio sí, porque se
 * conecta como dueño de las tablas.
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
  CREATE TABLE IF NOT EXISTS article_views_daily (
    slug text NOT NULL,
    day date NOT NULL,
    views integer NOT NULL DEFAULT 0,
    PRIMARY KEY (slug, day)
  );
  CREATE TABLE IF NOT EXISTS agent_keys (
    id serial PRIMARY KEY,
    name text NOT NULL,
    key_hash text NOT NULL UNIQUE,
    prefix text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_used_at timestamptz,
    revoked_at timestamptz
  );
  CREATE TABLE IF NOT EXISTS agent_drafts (
    post_id text PRIMARY KEY,
    key_id integer NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE article_views ENABLE ROW LEVEL SECURITY;
  ALTER TABLE article_audio ENABLE ROW LEVEL SECURITY;
  ALTER TABLE article_views_daily ENABLE ROW LEVEL SECURITY;
  ALTER TABLE agent_keys ENABLE ROW LEVEL SECURITY;
  ALTER TABLE agent_drafts ENABLE ROW LEVEL SECURITY;
`;

/** Día calendario en Argentina, para agrupar las vistas por día. */
export const TODAY_AR = "(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date";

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
