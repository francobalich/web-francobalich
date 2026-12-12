import { createHash } from "node:crypto";
import { PollyClient, SynthesizeSpeechCommand, type Engine, type VoiceId } from "@aws-sdk/client-polly";
import type { Payload } from "payload";
import { getSitePool } from "./db";

/**
 * Audio de los artículos con Amazon Polly.
 *
 * Se activa con POLLY_ENABLED=true. Credenciales: POLLY_ACCESS_KEY_ID / POLLY_SECRET_ACCESS_KEY,
 * o si no están, las del entorno (por ejemplo el rol IAM de la instancia EC2).
 * Voz y motor configurables con POLLY_VOICE (default "Pedro") y POLLY_ENGINE (default "neural").
 */

const MAX_CHARS = 2800; // Polly cobra y limita a 3000 caracteres por pedido
const inProgress = new Set<string>();

type PostDoc = {
  slug: string;
  title: string;
  excerpt?: string | null;
  content?: unknown;
  status?: string;
};

export function isAudioEnabled(): boolean {
  return process.env.POLLY_ENABLED === "true";
}

/** Texto para leer en voz alta: párrafos, títulos y listas; se saltean código e imágenes. */
function lexicalToSpeech(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { type?: string; text?: string; children?: unknown[]; root?: unknown };
  if (n.root) return lexicalToSpeech(n.root);
  if (n.type === "code" || n.type === "upload" || n.type === "horizontalrule") return "";
  if (typeof n.text === "string") return n.text;
  const inner = (n.children ?? []).map(lexicalToSpeech).join("");
  const block = ["paragraph", "heading", "listitem", "quote"].includes(n.type ?? "");
  if (!block) return inner;
  const trimmed = inner.trim();
  if (!trimmed) return "";
  // Un punto al final de títulos e ítems hace que la voz haga la pausa correcta.
  return /[.!?:…]$/.test(trimmed) ? `${trimmed}\n` : `${trimmed}.\n`;
}

export function buildSpeechText(post: PostDoc): string {
  // Las fuentes/referencias del final no aportan escuchadas: se corta ahí.
  const body = lexicalToSpeech(post.content);
  const lines = body.split("\n");
  const sourcesAt = lines.findIndex((l) => /^(fuentes|referencias|bibliografía)[.:]?$/i.test(l.trim()));
  const readable = (sourcesAt >= 0 ? lines.slice(0, sourcesAt) : lines).join("\n");

  const parts = [
    post.title,
    post.excerpt ?? "",
    readable,
    "Gracias por escuchar. Encontrá más artículos en franco balich punto com.",
  ];
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (/[.!?:…]$/.test(p) ? p : `${p}.`))
    .join("\n\n");
}

/** Corta el texto en pedazos de hasta MAX_CHARS respetando oraciones. */
export function chunkText(text: string): string[] {
  const sentences = text.match(/[^.!?…\n]+[.!?…]*\s*|\n+/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + s).length > MAX_CHARS && current) {
      chunks.push(current.trim());
      current = "";
    }
    if (s.length > MAX_CHARS) {
      // Oración larguísima: se corta por espacios.
      for (let i = 0; i < s.length; i += MAX_CHARS) chunks.push(s.slice(i, i + MAX_CHARS));
      continue;
    }
    current += s;
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function pollyClient() {
  const id = process.env.POLLY_ACCESS_KEY_ID;
  const secret = process.env.POLLY_SECRET_ACCESS_KEY;
  return new PollyClient({
    region: process.env.POLLY_REGION || "us-east-1",
    ...(id && secret ? { credentials: { accessKeyId: id, secretAccessKey: secret } } : {}),
  });
}

async function synthesize(chunks: string[]): Promise<Buffer> {
  const client = pollyClient();
  const voice = (process.env.POLLY_VOICE || "Pedro") as VoiceId;
  const engine = (process.env.POLLY_ENGINE || "neural") as Engine;
  const parts: Buffer[] = [];
  for (const text of chunks) {
    const res = await client.send(
      new SynthesizeSpeechCommand({ Text: text, OutputFormat: "mp3", VoiceId: voice, Engine: engine })
    );
    if (!res.AudioStream) throw new Error("Polly no devolvió audio");
    parts.push(Buffer.from(await res.AudioStream.transformToByteArray()));
  }
  // Los MP3 se pueden concatenar frame a frame sin re-encodear.
  return Buffer.concat(parts);
}

/**
 * Genera (o regenera si cambió el texto) el audio de un artículo publicado.
 * Pensado para llamarse en segundo plano desde el hook de Posts: nunca tira errores hacia afuera.
 */
export async function generateArticleAudio(payload: Payload, post: PostDoc): Promise<void> {
  if (!isAudioEnabled() || post.status !== "published" || inProgress.has(post.slug)) return;
  inProgress.add(post.slug);
  try {
    const text = buildSpeechText(post);
    const hash = createHash("sha256")
      .update(`${process.env.POLLY_VOICE}|${process.env.POLLY_ENGINE}|${text}`)
      .digest("hex");

    const pool = await getSitePool(payload);
    const { rows } = await pool.query<{ media_id: string; content_hash: string }>(
      "SELECT media_id, content_hash FROM article_audio WHERE slug = $1",
      [post.slug]
    );
    if (rows[0]?.content_hash === hash) return; // sin cambios en el texto

    const chunks = chunkText(text);
    const audio = await synthesize(chunks);
    const media = await payload.create({
      collection: "media",
      data: { alt: `Audio: ${post.title}` },
      file: {
        data: audio,
        mimetype: "audio/mpeg",
        name: `audio-${post.slug}-${hash.slice(0, 8)}.mp3`,
        size: audio.length,
      },
    });
    const url = (media as { url?: string }).url;
    if (!url) throw new Error("La subida del audio no devolvió URL");

    // MP3 de Polly a 24 kHz ≈ 48 kbps → duración aproximada.
    const seconds = Math.round((audio.length * 8) / 48000);

    await pool.query(
      `INSERT INTO article_audio (slug, media_id, url, content_hash, duration_seconds)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (slug) DO UPDATE SET media_id = $2, url = $3, content_hash = $4,
         duration_seconds = $5, updated_at = now()`,
      [post.slug, String(media.id), url, hash, seconds]
    );

    // Se borra el audio anterior para no acumular archivos.
    if (rows[0]?.media_id) {
      await payload.delete({ collection: "media", id: rows[0].media_id }).catch(() => {});
    }
    payload.logger.info(`[audio] generado para "${post.slug}" (${chunks.length} partes)`);
  } catch (err) {
    payload.logger.error({ err }, `[audio] no se pudo generar para "${post.slug}"`);
  } finally {
    inProgress.delete(post.slug);
  }
}

export async function getArticleAudio(
  payload: Payload,
  slug: string
): Promise<{ url: string; durationSeconds: number | null } | null> {
  try {
    const pool = await getSitePool(payload);
    const { rows } = await pool.query<{ url: string; duration_seconds: number | null }>(
      "SELECT url, duration_seconds FROM article_audio WHERE slug = $1",
      [slug]
    );
    return rows[0] ? { url: rows[0].url, durationSeconds: rows[0].duration_seconds } : null;
  } catch {
    return null;
  }
}
