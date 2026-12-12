import Link from "next/link";
import GlassCard from "./ui/GlassCard";
import FadeIn from "./ui/FadeIn";
import PostCover from "../articles/components/PostCover";
import { getPayloadClient } from "@/lib/payload";
import { formatDate } from "@/data/blog";
import { toSummary, type PostSummary } from "@/lib/posts";

export default async function BlogPreview() {
  const payload = await getPayloadClient();
  const { docs: posts } = await payload.find({
    collection: "posts",
    where: { status: { equals: "published" } },
    sort: ["-publishedAt", "-createdAt"],
    limit: 3,
    depth: 1,
  });

  if (posts.length === 0) {
    return (
      <section id="articles" className="py-20 md:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <FadeIn className="mb-12">
            <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-2">
              Contenido
            </p>
            <h2 className="text-4xl md:text-5xl font-bold text-zinc-100 tracking-tight">
              Artículos
            </h2>
          </FadeIn>

          <FadeIn delay={100}>
          <GlassCard hover={false} className="p-12 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-2xl glass-blue flex items-center justify-center mx-auto mb-4">
              <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} className="text-blue-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z" />
              </svg>
            </div>
            <p className="text-zinc-300 font-medium text-lg mb-2">Los artículos están en camino</p>
            <p className="text-zinc-500 text-base leading-relaxed mb-6">
              Mientras tanto, seguí mi contenido en Instagram y Twitch.
            </p>
            <div className="flex justify-center gap-3">
              <a
                href="https://instagram.com/francobalich"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg glass glass-hover text-sm text-zinc-400 hover:text-zinc-100 transition-all duration-200"
              >
                Instagram
              </a>
              <a
                href="https://twitch.tv/francolabs"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg glass glass-hover text-sm text-zinc-400 hover:text-zinc-100 transition-all duration-200"
              >
                Twitch
              </a>
            </div>
          </GlassCard>
          </FadeIn>
        </div>
      </section>
    );
  }

  const [featured, ...others] = posts.map((p) => toSummary(p));

  return (
    <section id="articles" className="py-20 md:py-24">
      <div className="max-w-6xl mx-auto px-6">
        <FadeIn className="flex items-end justify-between mb-10">
          <div>
            <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-2">
              Contenido
            </p>
            <h2 className="text-4xl md:text-5xl font-bold text-zinc-100 tracking-tight">
              Artículos
            </h2>
          </div>
          <Link
            href="/articles"
            className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-300 transition-colors duration-200"
          >
            Ver todos
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </FadeIn>

        <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 lg:gap-10">
          {/* Último artículo, destacado */}
          <FadeIn>
            <Link href={`/articles/${featured.slug}`} className="group block h-full">
              <GlassCard className="overflow-hidden h-full flex flex-col">
                <PostCover
                  src={featured.coverUrl}
                  alt={featured.title}
                  seed={featured.slug}
                  morph
                  label={featured.category}
                  sizes="(max-width: 1024px) 100vw, 640px"
                  zoomOnHover
                  className="aspect-[16/9] border-b border-white/[0.05]"
                />
                <div className="p-6 md:p-8 flex flex-col gap-3 flex-1">
                  <p className="text-xs font-medium tracking-wider uppercase text-cyan-400">
                    Último artículo
                  </p>
                  <h3 className="text-2xl md:text-3xl font-bold text-zinc-100 leading-tight tracking-tight group-hover:text-blue-300 transition-colors duration-200">
                    {featured.title}
                  </h3>
                  {featured.excerpt && (
                    <p className="text-base text-zinc-400 leading-relaxed line-clamp-3">{featured.excerpt}</p>
                  )}
                  <Meta post={featured} />
                </div>
              </GlassCard>
            </Link>
          </FadeIn>

          {/* Anteriores, en filas compactas */}
          {others.length > 0 && (
            <ul className="flex flex-col">
              {others.map((post, i) => (
                <li key={post.slug}>
                <FadeIn delay={(i + 1) * 100}>
                  <Link
                    href={`/articles/${post.slug}`}
                    className={`group grid grid-cols-[1fr_auto] gap-5 items-center py-6 ${
                      i < others.length - 1 ? "border-b border-white/[0.06]" : ""
                    } ${i === 0 ? "lg:pt-0" : ""}`}
                  >
                    <div className="min-w-0 flex flex-col gap-2">
                      <Meta post={post} />
                      <h3 className="text-lg font-semibold text-zinc-100 leading-snug group-hover:text-blue-300 transition-colors duration-200 line-clamp-3">
                        {post.title}
                      </h3>
                    </div>
                    <PostCover
                      src={post.coverUrl}
                      alt={post.title}
                      seed={post.slug}
                      morph
                      sizes="128px"
                      zoomOnHover
                      className="w-24 h-24 sm:w-32 sm:h-24 rounded-xl border border-white/[0.06]"
                    />
                  </Link>
                </FadeIn>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function Meta({ post }: { post: PostSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-500">
      {post.publishedAt && <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>}
      {post.publishedAt && <span aria-hidden>·</span>}
      <span>{post.readingTime} min de lectura</span>
    </div>
  );
}
