import { articleTypeLabel, isArticleType, type ArticleType } from "./articleTypes";

/** Documento "posts" de Payload (no hay tipos generados en el repo, llega como JsonObject). */
type PostDoc = Record<string, unknown>;

/** Datos mínimos de un post para listados (serializable para client components). */
export interface PostSummary {
  id: string | number;
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  tags: string[];
  /** Etiqueta visible: el tipo de artículo o, si no tiene, el primer tag. */
  category: string | null;
  type: ArticleType | null;
  publishedAt: string | null;
  readingTime: number;
}

/** Fecha a mostrar: la de publicación o, si falta, la de creación. */
export function postDate(post: PostDoc): string | null {
  return (post.publishedAt as string | null | undefined) ?? (post.createdAt as string | null | undefined) ?? null;
}

export function getCoverUrl(post: PostDoc): string | null {
  return typeof post.coverImage === "object" && post.coverImage
    ? ((post.coverImage as { url?: string | null }).url ?? null)
    : null;
}

export function getTags(post: PostDoc): string[] {
  return ((post.tags as unknown[] | null | undefined) ?? []).map((t: unknown) => (t as { tag: string }).tag);
}

/** Recorre el árbol de Lexical y junta solo el texto visible. */
function lexicalText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { text?: string; children?: unknown[]; root?: unknown };
  if (n.root) return lexicalText(n.root);
  const own = typeof n.text === "string" ? n.text : "";
  const children = Array.isArray(n.children) ? n.children.map(lexicalText).join(" ") : "";
  return `${own} ${children}`;
}

export function readingTime(content: unknown): number {
  const words = lexicalText(content).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function toSummary(post: PostDoc): PostSummary {
  const tags = getTags(post);
  return {
    id: post.id as string | number,
    slug: post.slug as string,
    title: post.title as string,
    excerpt: (post.excerpt as string) ?? "",
    coverUrl: getCoverUrl(post),
    tags,
    category: articleTypeLabel(post.articleType) ?? tags[0] ?? null,
    type: isArticleType(post.articleType) ? post.articleType : null,
    publishedAt: postDate(post),
    readingTime: readingTime(post.content),
  };
}
