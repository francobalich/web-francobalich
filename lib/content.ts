import { getPayloadClient } from "@/lib/payload";
import { talks as staticTalks, type Talk } from "@/data/talks";
import { projects as staticProjects, type Project } from "@/data/projects";

/*
 * Charlas y proyectos se editan desde el admin (colecciones "talks" y "projects").
 * Los archivos de data/ quedan como respaldo: se usan si la base todavía no tiene las
 * tablas (por ejemplo, antes de que corra la migración) para que el sitio nunca se rompa.
 */

type Doc = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined);

/** ID de un video de YouTube a partir de su link (watch, youtu.be, shorts, live, embed). */
export function youtubeId(url?: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host !== "youtube.com") return null;
    if (u.searchParams.get("v")) return u.searchParams.get("v");
    const m = u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{6,})/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** Miniatura de YouTube (480×360, siempre existe). Se sirve a través del optimizador de Next. */
function youtubeThumb(videoUrl?: string): string | undefined {
  const id = youtubeId(videoUrl);
  return id && /^[\w-]+$/.test(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
}

/** Fecha de hoy en Argentina, como YYYY-MM-DD. */
function todayAR(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
}

function toTalk(d: Doc): Talk {
  const date = String(d.date ?? "").slice(0, 10);
  const image = d.image && typeof d.image === "object" ? (d.image as { url?: string | null }).url : null;
  const videoUrl = str(d.videoUrl);
  return {
    id: String(d.id),
    title: String(d.title),
    event: String(d.event),
    role: d.role as Talk["role"],
    date,
    location: String(d.location ?? ""),
    eventUrl: str(d.eventUrl),
    slidesUrl: str(d.slidesUrl),
    videoUrl,
    imageUrl: image ?? youtubeThumb(videoUrl),
    upcoming: date >= todayAR(),
  };
}

function toProject(d: Doc): Project {
  const image = d.image && typeof d.image === "object" ? (d.image as { url?: string | null }).url : null;
  return {
    id: String(d.id),
    name: String(d.name),
    slug: String(d.slug),
    description: String(d.description ?? ""),
    tags: ((d.tags as { tag: string }[] | null) ?? []).map((t) => t.tag),
    imageUrl: image ?? str(d.imagePath),
    demoUrl: str(d.demoUrl),
    repoUrl: str(d.repoUrl),
    socialUrl: str(d.socialUrl),
    featured: Boolean(d.featured),
    status: (d.status as Project["status"]) ?? "published",
  };
}

/** Charlas, de la más nueva a la más vieja. */
export async function getTalks(): Promise<Talk[]> {
  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({ collection: "talks", sort: "-date", limit: 200, depth: 1 });
    return docs.map((d) => toTalk(d as Doc));
  } catch (err) {
    console.error("[content] charlas desde el código:", (err as Error).message);
    return [...staticTalks]
      .map((t) => ({ ...t, imageUrl: t.imageUrl ?? youtubeThumb(t.videoUrl) }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }
}

/** Proyectos en el orden elegido en el admin. */
export async function getProjects(): Promise<Project[]> {
  try {
    const payload = await getPayloadClient();
    const { docs } = await payload.find({ collection: "projects", sort: ["order", "name"], limit: 200, depth: 1 });
    return docs.map((d) => toProject(d as Doc));
  } catch (err) {
    console.error("[content] proyectos desde el código:", (err as Error).message);
    return staticProjects;
  }
}
