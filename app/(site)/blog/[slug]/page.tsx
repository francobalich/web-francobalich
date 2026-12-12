import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Badge from "../../components/ui/Badge";
import TableOfContents, { type Heading } from "./TableOfContents";
import PostCover from "../components/PostCover";
import AuthorByline from "../components/AuthorByline";
import AuthorCard from "../components/AuthorCard";
import ReadingProgress from "../components/ReadingProgress";
import { getCoverUrl, getTags, readingTime } from "@/lib/posts";
import { getPayloadClient } from "@/lib/payload";
import { formatDate } from "@/data/blog";
import { convertLexicalToHTML } from "@payloadcms/richtext-lexical/html";
import type { SerializedEditorState, SerializedLexicalNode } from "@payloadcms/richtext-lexical/lexical";
import { highlightCodeBlocks } from "@/lib/highlight";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

function extractHeadings(html: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = [];
  const counts: Record<string, number> = {};

  const processed = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/h[23]>/gi, (_, tag, attrs, inner) => {
    const level = parseInt(tag[1]) as 2 | 3;
    const text = inner.replace(/<[^>]+>/g, "").trim();
    const base = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    counts[base] = (counts[base] ?? 0) + 1;
    const id = counts[base] > 1 ? `${base}-${counts[base]}` : base;
    headings.push({ id, text, level });
    return `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
  });

  return { html: processed, headings };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "posts",
    where: { slug: { equals: slug }, status: { equals: "published" } },
    depth: 0,
    limit: 1,
  });
  const post = docs[0];
  if (!post) return {};

  const postUrl = `https://francobalich.com/blog/${post.slug}`;
  const tags = (post.tags ?? []).map((t: unknown) => (t as { tag: string }).tag);
  const publishedAt = post.publishedAt as string | undefined;
  const updatedAt = post.updatedAt as string | undefined;

  return {
    title: `${post.title} - Franco Balich`,
    description: post.excerpt,
    alternates: { canonical: postUrl },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: postUrl,
      siteName: "Franco Balich",
      locale: "es_AR",
      type: "article",
      publishedTime: publishedAt,
      modifiedTime: updatedAt,
      authors: ["Franco Balich"],
      tags,
    },
    twitter: {
      card: "summary_large_image",
      title: `${post.title} - Franco Balich`,
      description: post.excerpt,
      creator: "@francobalich",
      site: "@francobalich",
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const payload = await getPayloadClient();

  const { docs: allPosts } = await payload.find({
    collection: "posts",
    where: { status: { equals: "published" } },
    sort: "-publishedAt",
    depth: 1,
  });

  const currentIndex = allPosts.findIndex((p) => p.slug === slug);
  if (currentIndex === -1) notFound();

  const post = allPosts[currentIndex];
  const prev = currentIndex < allPosts.length - 1 ? allPosts[currentIndex + 1] : null;
  const next = currentIndex > 0 ? allPosts[currentIndex - 1] : null;

  const coverUrl = getCoverUrl(post);
  const tags = getTags(post);
  const category = tags[0] ?? null;
  const publishedAt = (post.publishedAt as string | null) ?? null;
  const minutes = readingTime(post.content);

  // Related posts: share at least one tag, exclude current
  const related = allPosts
    .filter((p) => p.slug !== slug)
    .filter((p) => {
      const pTags = getTags(p);
      return tags.some((tag) => pTags.includes(tag));
    })
    .slice(0, 3);

  const rawHtml = convertLexicalToHTML({
    data: post.content as SerializedEditorState,
    disableContainer: true,
    converters: ({ defaultConverters }) => ({
      ...defaultConverters,
      code: ({ node }) => {
        const lang = (node as unknown as { language?: string }).language ?? "";
        const text = ((node as unknown as { children?: SerializedLexicalNode[] }).children ?? [])
          .map((child) => (child as unknown as { text?: string }).text ?? "")
          .join("");
        const escaped = text
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");
        return `<pre><code class="language-${lang}">${escaped}</code></pre>`;
      },
    }),
  });

  const highlighted = await highlightCodeBlocks(rawHtml);
  const { html: contentHtml, headings } = extractHeadings(highlighted);

  const postUrl = `https://francobalich.com/blog/${post.slug}`;
  const shareText = encodeURIComponent(post.title);
  const shareUrl = encodeURIComponent(postUrl);
  const twitterShareUrl = `https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}&via=francobalich`;
  const linkedinShareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    author: {
      "@type": "Person",
      name: "Franco Balich",
      url: "https://francobalich.com",
      sameAs: [
        "https://linkedin.com/in/francobalich",
        "https://github.com/francobalich",
        "https://twitter.com/francobalich",
      ],
    },
    publisher: {
      "@type": "Person",
      name: "Franco Balich",
      url: "https://francobalich.com",
    },
    ...(publishedAt && { datePublished: publishedAt }),
    dateModified: post.updatedAt as string,
    ...(coverUrl && { image: coverUrl }),
    ...(tags.length > 0 && { keywords: tags.join(", ") }),
    url: postUrl,
    inLanguage: "es-AR",
    isPartOf: {
      "@type": "Blog",
      name: "Blog - Franco Balich",
      url: "https://francobalich.com/blog",
    },
  };

  const iconBtn =
    "w-9 h-9 flex items-center justify-center rounded-full glass glass-hover text-zinc-400 hover:text-zinc-100 transition-colors duration-200";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ReadingProgress targetId="article-body" />
      <Navbar />
      <main className="pt-28 pb-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_200px] lg:gap-12 xl:gap-16">

            {/* Columna de lectura */}
            <div className="min-w-0 max-w-[720px] w-full mx-auto">

              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-300 transition-colors duration-200 mb-8"
              >
                <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                </svg>
                Blog
              </Link>

              <header className="mb-10">
                {category && (
                  <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-4">
                    {category}
                  </p>
                )}
                <h1 className="text-4xl md:text-5xl font-bold text-zinc-100 leading-[1.1] tracking-tight mb-5">
                  {post.title}
                </h1>
                {post.excerpt && (
                  <p className="text-xl text-zinc-400 leading-relaxed mb-8">{post.excerpt}</p>
                )}

                <div className="flex items-center justify-between gap-4 py-4 border-y border-white/[0.06]">
                  <AuthorByline
                    publishedAt={publishedAt}
                    updatedAt={post.updatedAt as string | null}
                    readingTime={minutes}
                  />
                  <div className="flex gap-2 shrink-0">
                    <a href={twitterShareUrl} target="_blank" rel="noopener noreferrer" aria-label="Compartir en X" className={iconBtn}>
                      <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </a>
                    <a href={linkedinShareUrl} target="_blank" rel="noopener noreferrer" aria-label="Compartir en LinkedIn" className={iconBtn}>
                      <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
                        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
                      </svg>
                    </a>
                  </div>
                </div>
              </header>

              {coverUrl && (
                <PostCover
                  src={coverUrl}
                  alt={post.title}
                  seed={post.slug}
                  sizes="(max-width: 768px) 100vw, 720px"
                  preload
                  className="aspect-[16/9] rounded-2xl border border-white/[0.06] mb-12"
                />
              )}

              <article
                id="article-body"
                className="prose prose-lg prose-invert prose-zinc max-w-none
                  prose-headings:font-bold prose-headings:text-zinc-100 prose-headings:tracking-tight prose-headings:scroll-mt-28
                  prose-h2:mt-14 prose-h2:mb-5
                  prose-p:text-zinc-300 prose-p:leading-8
                  prose-li:text-zinc-300
                  prose-a:text-blue-400 prose-a:no-underline hover:prose-a:underline
                  prose-strong:text-zinc-100
                  prose-code:text-cyan-400 prose-code:bg-white/[0.06] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-sm prose-code:font-mono prose-code:before:content-none prose-code:after:content-none
                  prose-pre:bg-zinc-900/80 prose-pre:border prose-pre:border-white/[0.08] prose-pre:rounded-xl
                  prose-blockquote:border-l-blue-500 prose-blockquote:text-zinc-400 prose-blockquote:font-normal
                  prose-img:rounded-xl prose-img:border prose-img:border-white/[0.06]
                  prose-hr:border-white/[0.06]"
                dangerouslySetInnerHTML={{ __html: contentHtml }}
              />

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-12">
                  {tags.map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
              )}

              <div className="mt-12 mb-12">
                <AuthorCard />
              </div>

              {/* Anterior / Siguiente */}
              {(prev || next) && (
                <nav
                  aria-label="Navegación entre posts"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-14"
                >
                  {next && (
                    <Link
                      href={`/blog/${next.slug}`}
                      className="flex flex-col gap-1 p-5 rounded-xl glass glass-hover transition-all duration-200 group"
                    >
                      <span className="text-xs text-zinc-500">← Anterior</span>
                      <span className="text-sm font-medium text-zinc-300 group-hover:text-zinc-100 transition-colors leading-snug">
                        {next.title}
                      </span>
                    </Link>
                  )}
                  {prev && (
                    <Link
                      href={`/blog/${prev.slug}`}
                      className="flex flex-col gap-1 p-5 rounded-xl glass glass-hover transition-all duration-200 group sm:text-right sm:items-end sm:col-start-2"
                    >
                      <span className="text-xs text-zinc-500">Siguiente →</span>
                      <span className="text-sm font-medium text-zinc-300 group-hover:text-zinc-100 transition-colors leading-snug">
                        {prev.title}
                      </span>
                    </Link>
                  )}
                </nav>
              )}

              {/* Relacionados */}
              {related.length > 0 && (
                <section>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-5">
                    También te puede interesar
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {related.map((p) => {
                      const pDate = (p.publishedAt as string | null) ?? null;
                      return (
                        <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex flex-col gap-3">
                          <PostCover
                            src={getCoverUrl(p)}
                            alt={p.title}
                            seed={p.slug}
                            sizes="(max-width: 640px) 100vw, 240px"
                            zoomOnHover
                            className="aspect-[16/10] rounded-xl border border-white/[0.06]"
                          />
                          <p className="text-sm font-medium text-zinc-300 group-hover:text-blue-300 transition-colors leading-snug">
                            {p.title}
                          </p>
                          {pDate && <p className="text-xs text-zinc-600">{formatDate(pDate)}</p>}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* Índice lateral */}
            {headings.length > 1 && (
              <aside className="hidden lg:block pt-[4.5rem]">
                <TableOfContents headings={headings} />
              </aside>
            )}

          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
