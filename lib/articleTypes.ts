/** Tipos de artículo: los usa el admin (opciones), /articles (filtros) y la API de agentes. */
export const ARTICLE_TYPES = [
  { value: "tutorial", label: "Tutorial", plural: "Tutoriales" },
  { value: "news", label: "Noticia", plural: "Noticias" },
  { value: "opinion", label: "Opinión", plural: "Opinión" },
  { value: "event", label: "Evento", plural: "Eventos" },
  { value: "announcement", label: "Anuncio", plural: "Anuncios" },
] as const;

export type ArticleType = (typeof ARTICLE_TYPES)[number]["value"];

export function isArticleType(v: unknown): v is ArticleType {
  return ARTICLE_TYPES.some((t) => t.value === v);
}

export function articleTypeLabel(v: unknown): string | null {
  return ARTICLE_TYPES.find((t) => t.value === v)?.label ?? null;
}
