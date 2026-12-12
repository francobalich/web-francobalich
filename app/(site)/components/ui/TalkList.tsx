import type { Talk } from "@/data/talks";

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

        return (
          <li
            key={talk.id}
            className="group grid grid-cols-[3.5rem_1fr] sm:grid-cols-[5rem_1fr_auto] gap-x-5 sm:gap-x-8 gap-y-2 py-6 border-b border-white/[0.06]"
          >
            {/* Fecha */}
            <div className="flex flex-col leading-tight pt-0.5">
              <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">{month}</span>
              <span className="text-lg font-semibold text-zinc-300 tabular-nums">{year}</span>
            </div>

            {/* Contenido */}
            <div className="min-w-0 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.18em]">
                {talk.upcoming && (
                  <span className="inline-flex items-center gap-1.5 text-cyan-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" aria-hidden />
                    Próximo
                  </span>
                )}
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

            {/* Links */}
            <div className="col-start-2 sm:col-start-auto flex items-center gap-4 sm:justify-end">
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
