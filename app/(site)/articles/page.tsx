import type { Metadata } from "next";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import GlassCard from "../components/ui/GlassCard";
import BlogList from "./components/BlogList";
import { getPayloadClient } from "@/lib/payload";
import { toSummary } from "@/lib/posts";

export const revalidate = 3600; // fallback: revalidar cada hora

export const metadata: Metadata = {
  title: "Artículos - Franco Balich",
  description:
    "Artículos sobre desarrollo de software, IoT, datos y tecnología.",
};

export default async function BlogPage() {
  const payload = await getPayloadClient();
  const { docs: posts } = await payload.find({
    collection: "posts",
    where: { status: { equals: "published" } },
    sort: ["-publishedAt", "-createdAt"],
    depth: 1,
  });

  if (posts.length === 0) {
    return (
      <>
        <Navbar />
        <main id="contenido" className="pt-24 pb-24">
          <div className="max-w-6xl mx-auto px-6">
            <div className="mb-16">
              <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-2">
                Contenido
              </p>
              <h1 className="text-5xl md:text-6xl font-bold text-zinc-100 tracking-tight">
                Artículos
              </h1>
            </div>

            <GlassCard hover={false} className="p-16 text-center max-w-lg mx-auto">
              <div className="w-12 h-12 rounded-2xl glass-blue flex items-center justify-center mx-auto mb-4">
                <svg
                  width="24"
                  height="24"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  className="text-blue-400"
                  aria-hidden
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 7.5h1.5m-1.5 3h1.5m-7.5 3h7.5m-7.5 3h7.5m3-9h3.375c.621 0 1.125.504 1.125 1.125V18a2.25 2.25 0 0 1-2.25 2.25M16.5 7.5V18a2.25 2.25 0 0 0 2.25 2.25M16.5 7.5V4.875c0-.621-.504-1.125-1.125-1.125H4.125C3.504 3.75 3 4.254 3 4.875V18a2.25 2.25 0 0 0 2.25 2.25h13.5M6 7.5h3v3H6v-3Z"
                  />
                </svg>
              </div>
              <p className="text-zinc-300 font-medium text-lg mb-2">
                Los artículos están en camino
              </p>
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
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const summaries = posts.map(toSummary);

  return (
    <>
      <Navbar />
      <main id="contenido" className="pt-24 pb-24">
        <div className="max-w-6xl mx-auto px-6">
          <header className="mb-10 max-w-2xl">
            <p className="text-blue-400 text-sm font-medium tracking-wider uppercase mb-2">
              Contenido
            </p>
            <h1 className="text-5xl md:text-6xl font-bold text-zinc-100 tracking-tight mb-4">
              Artículos
            </h1>
            <p className="text-lg text-zinc-400 leading-relaxed">
              Escribo sobre desarrollo de software, IA, cloud y tecnología, pensando en
              quienes están empezando a programar.
            </p>
          </header>

          <BlogList posts={summaries} />
        </div>
      </main>
      <Footer />
    </>
  );
}
