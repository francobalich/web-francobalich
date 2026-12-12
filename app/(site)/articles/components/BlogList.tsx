"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import GlassCard from "../../components/ui/GlassCard";
import PostCover from "./PostCover";
import { formatDate } from "@/data/blog";
import type { PostSummary } from "@/lib/posts";
import { ARTICLE_TYPES } from "@/lib/articleTypes";

function PostMeta({ post }: { post: PostSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
      {post.category && (
        <span className="text-blue-400 font-medium tracking-wider uppercase">{post.category}</span>
      )}
      {post.category && <span aria-hidden>·</span>}
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
      {post.publishedAt && <span aria-hidden>·</span>}
      <span>{post.readingTime} min de lectura</span>
    </div>
  );
}

/** Nota destacada: la más reciente, grande, con portada a la izquierda. */
function FeaturedPost({ post }: { post: PostSummary }) {
  return (
    <Link href={`/articles/${post.slug}`} className="group block mb-14">
      <GlassCard className="overflow-hidden grid md:grid-cols-[1.15fr_1fr]">
        <PostCover
          src={post.coverUrl}
          alt={post.title}
          seed={post.slug}
          morph
          label={post.category}
          sizes="(max-width: 768px) 100vw, 600px"
          preload
          zoomOnHover
          className="aspect-[16/10] md:aspect-auto md:min-h-[340px] border-b md:border-b-0 md:border-r border-white/[0.05]"
        />
        <div className="p-7 md:p-10 flex flex-col justify-center gap-4">
          <p className="text-xs font-medium tracking-wider uppercase text-cyan-400">
            Último artículo
          </p>
          <h2 className="text-2xl md:text-3xl font-bold text-zinc-100 leading-tight tracking-tight group-hover:text-blue-300 transition-colors duration-200">
            {post.title}
          </h2>
          <p className="text-base text-zinc-400 leading-relaxed">{post.excerpt}</p>
          <PostMeta post={post} />
        </div>
      </GlassCard>
    </Link>
  );
}

/** Fila estilo Substack: texto a la izquierda, miniatura a la derecha. */
function PostRow({ post }: { post: PostSummary }) {
  return (
    <li>
      <Link
        href={`/articles/${post.slug}`}
        className="group grid grid-cols-[1fr_auto] gap-5 sm:gap-8 items-center py-7 border-b border-white/[0.06]"
      >
        <div className="min-w-0 flex flex-col gap-2">
          <PostMeta post={post} />
          <h3 className="text-lg sm:text-xl font-semibold text-zinc-100 leading-snug group-hover:text-blue-300 transition-colors duration-200">
            {post.title}
          </h3>
          <p className="hidden sm:block max-w-2xl text-sm text-zinc-400 leading-relaxed line-clamp-2">
            {post.excerpt}
          </p>
        </div>
        <PostCover
          src={post.coverUrl}
          alt={post.title}
          seed={post.slug}
          morph
          sizes="(max-width: 640px) 96px, 200px"
          zoomOnHover
          className="w-24 h-24 sm:w-48 sm:h-32 rounded-xl border border-white/[0.06]"
        />
      </Link>
    </li>
  );
}

export default function BlogList({ posts }: { posts: PostSummary[] }) {
  const [active, setActive] = useState<string | null>(null);

  // Filtros por tipo de artículo (los que tienen al menos uno); si ninguno tiene tipo, por etiqueta.
  const filters = useMemo(() => {
    const byType = ARTICLE_TYPES.filter((t) => posts.some((p) => p.type === t.value)).map((t) => ({
      key: t.value,
      label: t.plural,
      match: (p: PostSummary) => p.type === t.value,
    }));
    if (byType.length > 0) return byType;
    const counts = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([t]) => ({ key: t, label: t, match: (p: PostSummary) => p.tags.includes(t) }));
  }, [posts]);

  const current = filters.find((f) => f.key === active);
  const filtered = current ? posts.filter(current.match) : posts;
  // Sin filtro, el más reciente va destacado; con filtro, todo en filas.
  const featured = active ? null : (filtered[0] ?? null);
  const rest = active ? filtered : filtered.slice(1);

  const pill = (selected: boolean) =>
    `px-3.5 py-1.5 rounded-full text-sm border transition-colors duration-200 ${
      selected
        ? "bg-blue-500/10 text-blue-300 border-blue-500/30"
        : "bg-white/[0.03] text-zinc-400 border-white/[0.08] hover:text-zinc-100 hover:border-white/20"
    }`;

  return (
    <>
      {filters.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-10" role="group" aria-label="Filtrar artículos">
          <button type="button" className={pill(active === null)} onClick={() => setActive(null)} aria-pressed={active === null}>
            Todos
          </button>
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              className={pill(active === f.key)}
              onClick={() => setActive(f.key)}
              aria-pressed={active === f.key}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {featured && <FeaturedPost post={featured} />}

      {rest.length > 0 && (
        <section aria-label="Artículos">
          {featured && (
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider pb-2 border-b border-white/[0.06]">
              Más artículos
            </p>
          )}
          <ul>
            {rest.map((post) => (
              <PostRow key={post.id} post={post} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
