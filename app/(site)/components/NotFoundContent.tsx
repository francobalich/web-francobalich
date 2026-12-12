import Link from "next/link";

const links = [
  { href: "/articles", label: "Artículos", hint: "Tutoriales, noticias y opinión" },
  { href: "/talks", label: "Charlas", hint: "Eventos y comunidad" },
  { href: "/projects", label: "Proyectos", hint: "Lo que estoy construyendo" },
  { href: "/bio", label: "Bio", hint: "Quién soy y kit de prensa" },
];

/** Contenido de la página 404, compartido por la 404 global y la del sitio. */
export default function NotFoundContent() {
  return (
    <main id="contenido" className="min-h-screen flex items-center px-6 py-24">
      <div className="max-w-3xl mx-auto w-full">
        <p className="fade-up text-blue-400 text-xs font-medium tracking-[0.2em] uppercase mb-4">Error 404</p>
        <h1 className="fade-up text-5xl md:text-7xl font-bold tracking-tight text-zinc-100 leading-[1.05] mb-6">
          Esta página no existe{" "}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-cyan-400">todavía.</span>
        </h1>
        <p className="fade-up text-lg text-zinc-400 max-w-xl mb-12" style={{ animationDelay: "120ms" }}>
          Puede que el link esté mal escrito o que el contenido se haya movido. Estas secciones sí existen:
        </p>
        <ul className="fade-up grid sm:grid-cols-2 gap-x-8 border-t border-white/[0.06]" style={{ animationDelay: "200ms" }}>
          {links.map((l) => (
            <li key={l.href} className="border-b border-white/[0.06]">
              <Link href={l.href} className="group flex items-center justify-between py-5">
                <span className="flex flex-col">
                  <span className="text-zinc-100 font-medium group-hover:text-blue-300 transition-colors">{l.label}</span>
                  <span className="text-sm text-zinc-500">{l.hint}</span>
                </span>
                <span className="text-zinc-500 group-hover:text-cyan-300 group-hover:translate-x-1 transition-all" aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/"
          className="fade-up inline-flex mt-12 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
          style={{ animationDelay: "280ms" }}
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
