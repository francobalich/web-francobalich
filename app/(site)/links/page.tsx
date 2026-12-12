import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { socials } from "@/data/social";
import SocialLinks from "../components/ui/SocialLinks";
import { socialIcons } from "../components/ui/socialIcons";
import PostCover from "../articles/components/PostCover";
import { getPayloadClient } from "@/lib/payload";
import { toSummary } from "@/lib/posts";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Franco Balich - Links",
  description: "Todos los links de Franco Balich en un solo lugar.",
};

const ArrowIcon = () => (
  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
  </svg>
);

async function getLatestPost() {
  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({
      collection: "posts",
      where: { status: { equals: "published" } },
      sort: ["-publishedAt", "-createdAt"],
      limit: 1,
      depth: 1,
    });
    return docs[0] ? toSummary(docs[0]) : null;
  } catch {
    // Si la base no responde, /links tiene que seguir funcionando.
    return null;
  }
}

// Orden propio de /links (el footer y el Hero mantienen el orden de data/social.ts).
const LINKS_ORDER = ["youtube", "twitch", "instagram", "discord", "linkedin", "aws", "tiktok", "x", "github"];
const orderedSocials = [...socials].sort(
  (a, b) => LINKS_ORDER.indexOf(a.icon) - LINKS_ORDER.indexOf(b.icon),
);

export default async function LinksPage() {
  const latest = await getLatestPost();

  return (
    <main id="contenido" className="min-h-screen flex flex-col items-center px-6 py-10">
      {/* Perfil compacto: foto a la izquierda, texto a la derecha */}
      <div className="w-full max-w-md flex items-center gap-4 mb-5">
        <div className="relative w-[4.5rem] h-[4.5rem] shrink-0 rounded-full overflow-hidden border border-blue-500/20 glow-blue">
          <Image
            src="/images/profile/franco-balich-avatar.jpg"
            alt="Franco Balich"
            fill
            className="object-cover object-top"
            sizes="72px"
            preload
          />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-zinc-100 leading-tight">Franco Balich</h1>
          <p className="text-zinc-300 text-sm mt-1">Te ayudo a aprender sobre tecnología</p>
          <p className="text-zinc-500 text-xs mt-0.5">Software Engineer</p>
        </div>
      </div>

      {/* Fila de íconos */}
      <SocialLinks size="sm" className="w-full max-w-md justify-center mb-6" />

      <div className="w-full max-w-md flex flex-col gap-3">
        {/* Último artículo */}
        {latest && (
          <Link
            href={`/articles/${latest.slug}`}
            className="group flex items-center gap-4 p-3 pr-5 rounded-2xl glass-blue glass-hover transition-all duration-200 mb-2"
          >
            <PostCover
              src={latest.coverUrl}
              alt={latest.title}
              seed={latest.slug}
              sizes="80px"
              className="w-20 h-20 rounded-xl shrink-0"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-medium tracking-wider uppercase text-cyan-400 mb-1">
                Último artículo
              </p>
              <p className="text-sm font-semibold text-zinc-100 leading-snug line-clamp-2 group-hover:text-blue-200 transition-colors">
                {latest.title}
              </p>
            </div>
          </Link>
        )}

        {/* Redes */}
        {orderedSocials.map((social) => (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            className="grid grid-cols-[2rem_1fr_2rem] items-center px-4 py-2.5 rounded-2xl glass glass-hover text-zinc-300 hover:text-zinc-100 transition-all duration-200 group"
          >
            <span className="text-zinc-400 group-hover:text-zinc-100 transition-colors">
              {socialIcons[social.icon]}
            </span>
            <span className="text-center">
              <span className="block text-base font-semibold leading-tight">{social.label}</span>
              <span className="block text-[11px] text-zinc-500">{social.handle}</span>
            </span>
            <span className="justify-self-end text-zinc-600 group-hover:text-zinc-400 transition-colors">
              <ArrowIcon />
            </span>
          </a>
        ))}

        <div className="border-t border-white/[0.06] my-2" />

        <Link
          href="/"
          className="flex items-center justify-between px-5 py-4 rounded-2xl glass-blue glass-hover text-blue-300 hover:text-blue-100 transition-all duration-200 group"
        >
          <span className="font-medium">Ver portafolio</span>
          <span className="text-blue-500/50 group-hover:text-blue-400 transition-colors">
            <ArrowIcon />
          </span>
        </Link>

        <Link
          href="/bio"
          className="flex items-center justify-between px-5 py-4 rounded-2xl glass glass-hover text-zinc-300 hover:text-zinc-100 transition-all duration-200 group"
        >
          <span className="font-medium">Bio & Kit de prensa</span>
          <span className="text-zinc-600 group-hover:text-zinc-400 transition-colors">
            <ArrowIcon />
          </span>
        </Link>
      </div>

      <p className="mt-10 text-xs text-zinc-700">francobalich.com</p>
    </main>
  );
}
