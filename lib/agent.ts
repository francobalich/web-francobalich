import { createHash, randomBytes } from "node:crypto";
import { getPayloadClient } from "@/lib/payload";
import { getSitePool } from "@/lib/db";

/**
 * Claves de API para agentes (por ejemplo, un servidor MCP local con Claude).
 * Solo se guarda el hash: la clave completa se muestra una sola vez al crearla.
 * Un agente puede crear y editar sus propios borradores, nunca publicar ni borrar.
 */

export interface AgentKey {
  id: number;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

const hash = (key: string) => createHash("sha256").update(key).digest("hex");

async function pool() {
  return getSitePool(await getPayloadClient());
}

export async function createAgentKey(name: string): Promise<{ key: string; prefix: string }> {
  const key = `fbk_${randomBytes(24).toString("base64url")}`;
  const prefix = key.slice(0, 10);
  const db = await pool();
  await db.query("INSERT INTO agent_keys (name, key_hash, prefix) VALUES ($1, $2, $3)", [
    name.slice(0, 80) || "Agente",
    hash(key),
    prefix,
  ]);
  return { key, prefix };
}

export async function revokeAgentKey(id: number): Promise<void> {
  const db = await pool();
  await db.query("UPDATE agent_keys SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL", [id]);
}

export async function listAgentKeys(): Promise<AgentKey[]> {
  const db = await pool();
  const { rows } = await db.query<{
    id: number; name: string; prefix: string; created_at: Date; last_used_at: Date | null; revoked_at: Date | null;
  }>("SELECT id, name, prefix, created_at, last_used_at, revoked_at FROM agent_keys ORDER BY created_at DESC");
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    prefix: r.prefix,
    createdAt: r.created_at.toISOString(),
    lastUsedAt: r.last_used_at?.toISOString() ?? null,
    revokedAt: r.revoked_at?.toISOString() ?? null,
  }));
}

/** Devuelve el id de la clave si el header Authorization trae una clave válida y activa. */
export async function authenticateAgent(request: Request): Promise<number | null> {
  const auth = request.headers.get("authorization") ?? "";
  const match = auth.match(/^Bearer\s+(fbk_[A-Za-z0-9_-]{20,})$/);
  if (!match) return null;
  const db = await pool();
  const { rows } = await db.query<{ id: number }>(
    `UPDATE agent_keys SET last_used_at = now()
     WHERE key_hash = $1 AND revoked_at IS NULL
     RETURNING id`,
    [hash(match[1])]
  );
  return rows[0]?.id ?? null;
}

/** Límite simple en memoria: suficiente para un único servidor con pm2. */
const hits = new Map<number, number[]>();
export function rateLimited(keyId: number, perMinute = 20): boolean {
  const now = Date.now();
  const recent = (hits.get(keyId) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(keyId, recent);
  return recent.length > perMinute;
}

export async function registerAgentDraft(postId: string, keyId: number) {
  const db = await pool();
  await db.query("INSERT INTO agent_drafts (post_id, key_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [postId, keyId]);
}

export async function agentDraftIds(): Promise<string[]> {
  const db = await pool();
  const { rows } = await db.query<{ post_id: string }>("SELECT post_id FROM agent_drafts ORDER BY created_at DESC LIMIT 200");
  return rows.map((r) => r.post_id);
}

export async function isAgentDraft(postId: string): Promise<boolean> {
  const db = await pool();
  const { rowCount } = await db.query("SELECT 1 FROM agent_drafts WHERE post_id = $1", [postId]);
  return (rowCount ?? 0) > 0;
}
