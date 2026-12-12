import type { Talk } from "@/data/talks";
import PostCover from "../../articles/components/PostCover";

const roleLabel: Record<Talk["role"], string> = {
  speaker: "Speaker",
  instructor: "Instructor",
  panelist: "Panelista",
  organizer: "Organizador",
};

function splitDate(date: string) {
  const d = new Date(`${date}T12:00:00`);
  if (Number.isNaN(d.getTime())) return { month: "", year: date };
  return {
    month: d.toLocaleDateString("es-AR", { month: "short" }).replace(".", ""),
    year: String(d.getFullYear()),
  };
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs font-medium text-zinc-500 hover:text-cyan-300 transition-colors duration-200"
    >
      {children} ↗
    </a>
  );
}

/** Lista de charlas estilo línea de tiempo: sin tarjetas, una fila por charla. */
export default function TalkList({ talks }: { talks: Talk[] }) {
  return (
    <ul className="border-t border-white/[0.06]">
      {talks.map((talk) => {
        const { month, year } = splitDate(talk.date);
        const main = talk.eventUrl ?? talk.videoUrl ?? talk.slidesUrl;
        // La miniatura lleva al video si hay; si no, al link principal.
        const thumbHref = talk.videoUrl ?? main;
        const thumb = (
          <PostCover
            src={talk.imageUrl ?? null}
            alt=""
            seed={`talk-${talk.id}`}
            sizes="(max-width: 640px) 112px, 176px"
            zoomOnHover
            className="w-28 sm:w-44 aspect-video rounded-lg border border-white/[0.06]"
          />
        );

        return (
          <li
            key={talk.id}
            className="group grid grid-cols-1 sm:grid-cols-[5rem_1fr_auto] gap-x-5 sm:gap-x-8 gap-y-3 py-6 border-b border-white/[0.06]"
          >
            {/* Fecha */}
            <div className="hidden sm:flex flex-col leading-tight pt-0.5">
              <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">{month}</span>
              <span className="text-lg font-semibold text-zinc-300 tabular-nums">{year}</span>
            </div>

            {/* Miniatura + contenido */}
            <div className="min-w-0 flex items-start gap-4 sm:gap-6">
              {thumbHref ? (
                <a
                  href={thumbHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={-1}
                  aria-hidden
                  className="relative shrink-0 group/thumb"
                >
                  {thumb}
                  {talk.videoUrl && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-zinc-950/70 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white opacity-80 group-hover/thumb:opacity-100 group-hover/thumb:scale-110 transition-all duration-200">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" className="ml-0.5">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </span>
                    </span>
                  )}
                </a>
              ) : (
                <div className="shrink-0" aria-hidden>{thumb}</div>
              )}
              <div className="min-w-0 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.18em]">
                  {talk.upcoming && (
                    <span className="inline-flex items-center gap-1.5 text-cyan-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" aria-hidden />
                      Próximo
                    </span>
                  )}
                  <span className="sm:hidden text-zinc-500">
                    {month} {year}
                  </span>
                  <span className="text-blue-400">{roleLabel[talk.role]}</span>
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-zinc-100 leading-snug">
                  {main ? (
                    <a
                      href={main}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-blue-300 transition-colors duration-200"
                    >
                      {talk.title}
                    </a>
                  ) : (
                    talk.title
                  )}
                </h3>
                <p className="text-sm text-zinc-500">
                  {talk.event} · {talk.location}
                </p>
              </div>
            </div>

            {/* Links */}
            <div className="pl-32 sm:pl-0 flex items-center gap-4 sm:justify-end">
              {talk.slidesUrl && <ExternalLink href={talk.slidesUrl}>Slides</ExternalLink>}
              {talk.videoUrl && <ExternalLink href={talk.videoUrl}>Video</ExternalLink>}
              {talk.eventUrl && <ExternalLink href={talk.eventUrl}>Evento</ExternalLink>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
