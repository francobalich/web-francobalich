import type { Metadata } from "next";
import Image from "next/image";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import GlassCard from "../components/ui/GlassCard";
import Badge from "../components/ui/Badge";
import SocialLinks from "../components/ui/SocialLinks";
import CopyButton from "./CopyButton";

export const metadata: Metadata = {
  title: "Biografía - Franco Balich",
  description:
    "Kit de prensa y recursos para medios. Bio, fotos y contacto de Franco Balich.",
};

const bioShort = `Investigador en robótica, IoT e IA, director de un laboratorio creativo 3D, Software Engineer y creador de contenido sobre tecnología en redes sociales.`;

const bioLong = `Dirijo el Laboratorio Creativo 3D, donde lidero proyectos que integran impresión 3D, IA, IoT y robótica. Es un laboratorio transversal a las facultades: no se limita a Tecnología Informática, sino que reúne disciplinas de toda la universidad.

Tengo más de 7 años de experiencia desarrollando proyectos de software, en investigación y en educación.

Como Software Engineer, desarrollo plataformas web, sistemas IoT y soluciones con inteligencia artificial: agentes, plugins e integraciones con modelos de lenguaje. Me interesa especialmente la creación de proyectos propios y el emprendimiento tecnológico.

Además, soy docente universitario: formé a cientos de estudiantes en programación y ciencia de datos, y construí una comunidad de más de 120.000 seguidores con contenido sobre desarrollo, IoT y Python.

También doy charlas en eventos de tecnología, sobre IoT, inteligencia artificial y educación tecnológica.`;

const pressPhotos = [
  { file: "franco-balich-01-remera-negra.jpg", label: "Fondo oscuro" },
  { file: "franco-balich-02-retrato-fondo-oscuro.jpg", label: "Retrato" },
  { file: "franco-balich-03-brazos-cruzados.jpg", label: "Brazos cruzados" },
  { file: "franco-balich-04-fondo-claro-sonrisa.jpg", label: "Fondo claro" },
  { file: "franco-balich-05-fondo-claro-camisa.jpg", label: "Camisa" },
  { file: "franco-balich-06-blanco-y-negro.jpg", label: "Blanco y negro" },
];

const expertise = [
  "Full Stack Development",
  "Inteligencia Artificial",
  "Agentes y plugins de IA",
  "IoT",
  "Investigación Académica",
  "Laboratorio Creativo 3D",
  "Creación de Contenido",
  "Python",
  "Arduino",
];

const quickFacts = [
  { label: "Dirige", value: "Laboratorio Creativo 3D" },
  { label: "Investiga", value: "Robótica, IoT e IA" },
  { label: "Trabaja como", value: "Software Engineer" },
  { label: "Comunidad", value: "+120k seguidores" },
];

const textLink =
  "inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-cyan-300 transition-colors duration-200";

const DownloadIcon = () => (
  <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
  </svg>
);

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-8">
      <p className="text-blue-400 text-xs font-medium tracking-[0.2em] uppercase mb-2">{eyebrow}</p>
      <h2 className="text-2xl md:text-3xl font-bold text-zinc-100 tracking-tight">{title}</h2>
    </div>
  );
}

export default function BioPage() {
  return (
    <>
      <Navbar />
      <main className="pt-28 pb-24">
        <div className="max-w-5xl mx-auto px-6 flex flex-col gap-20 md:gap-24">

          {/* ── Presentación: texto a la izquierda, retrato a la derecha ── */}
          <section aria-label="Presentación" className="grid grid-cols-1 md:grid-cols-[1fr_300px] gap-10 md:gap-14 items-center">
            <div className="order-2 md:order-1">
              <p className="text-blue-400 text-xs font-medium tracking-[0.2em] uppercase mb-3">Biografía</p>
              <h1 className="text-5xl md:text-6xl font-bold text-zinc-100 tracking-tight mb-3">
                Franco Balich
              </h1>
              <p className="text-zinc-500 text-base mb-8">
                Software Engineer · Doctorando en Informática
              </p>
              <p className="text-xl md:text-2xl font-light text-zinc-200 leading-snug mb-8">
                {bioShort}
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <a
                  href="/press/franco-balich-kit-de-prensa.zip"
                  download
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors duration-200"
                >
                  <DownloadIcon />
                  Kit de prensa
                </a>
                <CopyButton text={bioShort} label="Copiar bio corta" className={textLink} />
              </div>
            </div>

            <div className="order-1 md:order-2 relative w-56 md:w-full aspect-[3/4] mx-auto">
              <div className="absolute -inset-3 rounded-[2rem] glow-blue opacity-30 blur-2xl" />
              <div className="relative h-full rounded-3xl border border-blue-500/20 overflow-hidden">
                <Image
                  src="/images/profile/franco-balich-retrato.jpg"
                  alt="Franco Balich - foto oficial"
                  fill
                  className="object-cover object-top"
                  sizes="(max-width: 768px) 224px, 300px"
                  priority
                />
              </div>
            </div>
          </section>

          {/* ── Datos rápidos: una línea, sin tarjetas ── */}
          <section aria-label="Datos rápidos" className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-y border-white/[0.06] -mt-6 md:-mt-10">
            {quickFacts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-1">
                <span className="text-[11px] text-zinc-600 uppercase tracking-[0.18em]">{fact.label}</span>
                <span className="text-zinc-200 font-medium">{fact.value}</span>
              </div>
            ))}
          </section>

          {/* ── Sobre mí: texto para leer, sin caja ── */}
          <section aria-label="Sobre mí" className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-6 md:gap-14">
            <div>
              <SectionTitle eyebrow="Trayectoria" title="Sobre mí" />
              <CopyButton text={bioLong} label="Copiar bio completa" className={textLink} />
            </div>
            <div className="flex flex-col gap-5 max-w-2xl">
              {bioLong.split("\n\n").map((paragraph, i) => (
                <p key={i} className="text-zinc-400 text-base md:text-lg leading-relaxed">
                  {paragraph}
                </p>
              ))}
              <div className="flex flex-wrap gap-2 pt-4">
                {expertise.map((area) => (
                  <Badge key={area} variant="blue">
                    {area}
                  </Badge>
                ))}
              </div>
            </div>
          </section>

          {/* ── Galería ── */}
          <section aria-label="Galería de fotos">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionTitle eyebrow="Prensa" title="Fotos oficiales" />
              <a href="/press/franco-balich-kit-de-prensa.zip" download className={`${textLink} mb-8`}>
                <DownloadIcon />
                Descargar todo (.zip)
              </a>
            </div>
            <p className="text-zinc-500 text-sm -mt-4 mb-8">
              Alta resolución, de uso libre en medios y eventos con crédito: Mel Fotografía.
              El kit incluye las fotos y la bio corta y completa en .txt.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {pressPhotos.map((photo) => (
                <a
                  key={photo.file}
                  href={`/press/${photo.file}`}
                  download
                  className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-zinc-900 aspect-[4/5]"
                >
                  <Image
                    src={`/press/${photo.file}`}
                    alt={`Franco Balich - ${photo.label}`}
                    fill
                    className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                    sizes="(max-width: 768px) 50vw, 33vw"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 flex items-center justify-between bg-gradient-to-t from-zinc-950/90 to-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-200">
                    <span className="text-xs text-zinc-200">{photo.label}</span>
                    <span className="flex items-center gap-1 text-xs text-blue-300">
                      <DownloadIcon />
                      Descargar
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* ── Contacto: la única tarjeta destacada de la página ── */}
          <section aria-label="Contacto">
            <GlassCard blue hover={false} className="p-8 md:p-10">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <h2 className="text-2xl font-bold text-zinc-100">¿Trabajamos juntos?</h2>
                  <p className="text-zinc-400 leading-relaxed max-w-md">
                    Podemos hablar sobre proyectos de software, IA o creación
                    de contenido. Si hacés eventos o meetups, ¡hablame!
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
                  <a
                    href="https://linkedin.com/in/francobalich"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm text-center transition-colors duration-200"
                  >
                    Escribir por LinkedIn
                  </a>
                  <a
                    href="https://instagram.com/francobalich"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 rounded-xl glass glass-hover text-zinc-300 hover:text-zinc-100 font-medium text-sm text-center transition-all duration-200"
                  >
                    Escribir por Instagram
                  </a>
                </div>
              </div>
              <div className="mt-8 pt-6 border-t border-white/[0.06]">
                <SocialLinks size="sm" />
              </div>
            </GlassCard>
          </section>

        </div>
      </main>
      <Footer />
    </>
  );
}
