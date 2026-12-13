import { convertMarkdownToLexical, editorConfigFactory } from "@payloadcms/richtext-lexical";
import { getPayloadClient } from "@/lib/payload";
import { normalizeCodeFences, postEditorFeatures } from "@/lib/editor";
import { ARTICLE_TYPES, isArticleType, type ArticleType } from "@/lib/articleTypes";

/** Campos que un agente puede mandar. El estado nunca se acepta: siempre queda en borrador. */
export interface DraftInput {
  title?: unknown;
  excerpt?: unknown;
  markdown?: unknown;
  tags?: unknown;
  slug?: unknown;
  type?: unknown;
}

export interface CleanDraft {
  title?: string;
  excerpt?: string;
  markdown?: string;
  tags?: string[];
  slug?: string;
  type?: ArticleType;
}

const LIMITS = { title: 200, excerpt: 500, markdown: 150_000, tags: 10, tag: 40 };

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Valida y limpia el cuerpo del pedido. Devuelve el error en español si algo no sirve. */
export function cleanDraft(input: DraftInput, requireAll: boolean): { data?: CleanDraft; error?: string } {
  const data: CleanDraft = {};
  const str = (v: unknown, name: keyof typeof LIMITS, max: number) => {
    if (v === undefined) return undefined;
    if (typeof v !== "string" || !v.trim()) throw new Error(`"${name}" tiene que ser texto no vacío`);
    if (v.length > max) throw new Error(`"${name}" supera ${max} caracteres`);
    return v.trim();
  };
  try {
    data.title = str(input.title, "title", LIMITS.title);
    data.excerpt = str(input.excerpt, "excerpt", LIMITS.excerpt);
    data.markdown = str(input.markdown, "markdown", LIMITS.markdown);
    if (input.slug !== undefined) {
      const s = slugify(String(input.slug));
      if (!s) throw new Error('"slug" no es válido');
      data.slug = s;
    }
    if (input.type !== undefined) {
      if (!isArticleType(input.type))
        throw new Error(`"type" tiene que ser uno de: ${ARTICLE_TYPES.map((t) => t.value).join(", ")}`);
      data.type = input.type;
    }
    if (input.tags !== undefined) {
      if (!Array.isArray(input.tags) || input.tags.length > LIMITS.tags)
        throw new Error(`"tags" tiene que ser una lista de hasta ${LIMITS.tags} etiquetas`);
      data.tags = input.tags.map((t) => {
        if (typeof t !== "string" || !t.trim() || t.length > LIMITS.tag) throw new Error("etiqueta inválida");
        return t.trim();
      });
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (requireAll && (!data.title || !data.excerpt || !data.markdown)) {
    return { error: 'Faltan campos obligatorios: "title", "excerpt" y "markdown"' };
  }
  return { data };
}

export async function markdownToContent(markdown: string) {
  const payload = await getPayloadClient();
  // Mismas features que el campo "content" de los artículos (incluye bloques de código).
  const editorConfig = await editorConfigFactory.fromFeatures({ config: payload.config, features: postEditorFeatures });
  return convertMarkdownToLexical({ editorConfig, markdown: normalizeCodeFences(markdown) });
}

/** Slug libre: si ya existe, agrega -2, -3… */
export async function uniqueSlug(base: string, exceptId?: string): Promise<string> {
  const payload = await getPayloadClient();
  for (let i = 1; i < 50; i++) {
    const candidate = i === 1 ? base : `${base}-${i}`;
    const { docs } = await payload.find({
      collection: "posts",
      where: { slug: { equals: candidate } },
      limit: 1,
      depth: 0,
      select: { slug: true },
    });
    if (docs.length === 0 || String(docs[0].id) === exceptId) return candidate;
  }
  return `${base}-${Date.now()}`;
}

export const editUrl = (id: string | number) => `https://francobalich.com/admin/collections/posts/${id}`;
