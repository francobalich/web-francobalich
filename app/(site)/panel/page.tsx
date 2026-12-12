import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import { getAdminUser } from "@/lib/admin";
import { getMetrics } from "@/lib/metrics";
import { listAgentKeys } from "@/lib/agent";
import KeyCreator from "./KeyCreator";
import { revokeKeyAction } from "./actions";

export const metadata: Metadata = {
  title: "Panel - Franco Balich",
  robots: { index: false, follow: false },
};

const nf = new Intl.NumberFormat("es-AR");
const dayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
const dateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" }) : "Nunca";

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] uppercase tracking-[0.18em] text-zinc-500">{label}</span>
      <span className="text-3xl md:text-4xl font-bold text-zinc-100 tabular-nums">{nf.format(value)}</span>
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </div>
  );
}

export default async function PanelPage() {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login?redirect=%2Fpanel");

  const [metrics, keys] = await Promise.all([getMetrics(), listAgentKeys()]);
  const max = Math.max(1, ...metrics.daily.map((d) => d.views));
  const activeKeys = keys.filter((k) => !k.revokedAt);

  return (
    <>
      <Navbar />
      <main id="contenido" className="pt-28 pb-24">
        <div className="max-w-5xl mx-auto px-6 flex flex-col gap-16">
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-blue-400 text-xs font-medium tracking-[0.2em] uppercase mb-2">Solo para vos</p>
              <h1 className="text-4xl md:text-5xl font-bold text-zinc-100 tracking-tight">Panel</h1>
            </div>
            <Link href="/admin" className="text-sm text-zinc-400 hover:text-cyan-300 transition-colors">
              Ir al admin ↗
            </Link>
          </header>

          {/* Números principales */}
          <section aria-label="Resumen" className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-y border-white/[0.06]">
            <Stat label="Lecturas totales" value={metrics.total} />
            <Stat label="Últimos 30 días" value={metrics.last30} />
            <Stat label="Últimos 7 días" value={metrics.last7} />
            <Stat label="Hoy" value={metrics.today} />
          </section>

          {/* Gráfico por día */}
          <section aria-label="Lecturas por día">
            <h2 className="text-xl font-bold text-zinc-100 mb-1">Lecturas por día</h2>
            <p className="text-sm text-zinc-500 mb-6">
              Últimos 30 días.{" "}
              {metrics.historySince
                ? `El historial diario empezó el ${dayLabel(metrics.historySince)}; antes solo se guardaba el total.`
                : "El historial diario arranca con la próxima lectura; antes solo se guardaba el total."}
            </p>
            <div className="flex items-end gap-[3px] h-40" role="img" aria-label="Gráfico de barras de lecturas por día">
              {metrics.daily.map((d) => (
                <div key={d.day} className="group relative flex-1 h-full flex items-end">
                  <div
                    className="w-full rounded-t bg-gradient-to-t from-blue-600 to-cyan-400 opacity-80 group-hover:opacity-100 transition-opacity"
                    style={{ height: `${Math.max(d.views ? 3 : 1, (d.views / max) * 100)}%` }}
                  />
                  <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-100 opacity-0 group-hover:opacity-100">
                    {dayLabel(d.day)}: {nf.format(d.views)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-zinc-500">
              <span>{dayLabel(metrics.daily[0].day)}</span>
              <span>Hoy</span>
            </div>
          </section>

          {/* Ranking */}
          <section aria-label="Artículos">
            <h2 className="text-xl font-bold text-zinc-100 mb-1">Artículos</h2>
            <p className="text-sm text-zinc-500 mb-6">Todas las lecturas, sin el mínimo de 100 que se usa en la web.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-zinc-500 border-b border-white/[0.06]">
                    <th className="py-3 pr-4 font-medium">Artículo</th>
                    <th className="py-3 px-3 font-medium text-right">Total</th>
                    <th className="py-3 px-3 font-medium text-right">30 días</th>
                    <th className="py-3 px-3 font-medium text-right">7 días</th>
                    <th className="py-3 pl-3 font-medium text-right"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.posts.map((p) => (
                    <tr key={p.id} className="border-b border-white/[0.06]">
                      <td className="py-3 pr-4">
                        <div className="flex flex-col gap-0.5">
                          {p.status === "published" ? (
                            <Link href={`/articles/${p.slug}`} className="text-zinc-100 hover:text-blue-300 transition-colors">
                              {p.title}
                            </Link>
                          ) : (
                            <span className="text-zinc-300">{p.title}</span>
                          )}
                          {p.status !== "published" && <span className="text-xs text-amber-300/90">Borrador</span>}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-zinc-100 font-medium">{nf.format(p.total)}</td>
                      <td className="py-3 px-3 text-right tabular-nums text-zinc-400">{nf.format(p.last30)}</td>
                      <td className="py-3 px-3 text-right tabular-nums text-zinc-400">{nf.format(p.last7)}</td>
                      <td className="py-3 pl-3 text-right">
                        <a href={`/admin/collections/posts/${p.id}`} className="text-xs text-zinc-400 hover:text-cyan-300">
                          Editar
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Claves del agente */}
          <section aria-label="Claves para agentes" className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6 md:gap-12">
            <div>
              <h2 className="text-xl font-bold text-zinc-100 mb-2">Publicación con agentes</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Una clave le permite a un agente (por ejemplo, Claude con un MCP local) crear y editar sus propios borradores.
                Nunca puede publicar, borrar ni tocar tus artículos: vos revisás y publicás desde el admin.
              </p>
            </div>
            <div className="flex flex-col gap-6">
              <KeyCreator />
              {keys.length > 0 && (
                <ul className="border-t border-white/[0.06]">
                  {keys.map((k) => (
                    <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-white/[0.06]">
                      <div className="flex flex-col">
                        <span className={k.revokedAt ? "text-zinc-500 line-through" : "text-zinc-100"}>{k.name}</span>
                        <span className="text-xs text-zinc-500">
                          {k.prefix}… · creada {dateTime(k.createdAt)} · último uso {dateTime(k.lastUsedAt)}
                        </span>
                      </div>
                      {k.revokedAt ? (
                        <span className="text-xs text-zinc-500">Revocada</span>
                      ) : (
                        <form action={revokeKeyAction}>
                          <input type="hidden" name="id" value={k.id} />
                          <button type="submit" className="text-xs text-red-300 hover:text-red-200">
                            Revocar
                          </button>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-zinc-500">
                {activeKeys.length === 0 ? "No hay claves activas." : `${activeKeys.length} clave(s) activa(s).`} Endpoint:{" "}
                <code className="text-zinc-300">POST https://francobalich.com/agent/drafts</code>
              </p>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
