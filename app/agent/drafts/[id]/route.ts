import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { authenticateAgent, isAgentDraft, rateLimited } from "@/lib/agent";
import { cleanDraft, editUrl, markdownToContent, uniqueSlug, type DraftInput } from "@/lib/agentDrafts";

/**
 * PATCH /agent/drafts/:id — edita un borrador creado por un agente.
 * No puede tocar artículos tuyos ni los que ya publicaste, y nunca cambia el estado.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const keyId = await authenticateAgent(request).catch(() => null);
  if (!keyId) return NextResponse.json({ error: "Clave inválida o revocada" }, { status: 401 });
  if (rateLimited(keyId)) return NextResponse.json({ error: "Demasiados pedidos, probá en un minuto" }, { status: 429 });

  const { id } = await params;
  if (!(await isAgentDraft(id))) {
    return NextResponse.json({ error: "Ese borrador no fue creado por un agente" }, { status: 403 });
  }

  const payload = await getPayloadClient();
  const current = await payload.findByID({ collection: "posts", id, depth: 0 }).catch(() => null);
  if (!current) return NextResponse.json({ error: "No existe" }, { status: 404 });
  if (current.status !== "draft") {
    return NextResponse.json({ error: "Ya está publicado: solo se edita desde el admin" }, { status: 409 });
  }

  const body = (await request.json().catch(() => null)) as DraftInput | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "El cuerpo tiene que ser JSON" }, { status: 400 });
  }
  const { data, error } = cleanDraft(body, false);
  if (error || !data) return NextResponse.json({ error }, { status: 400 });

  try {
    const post = await payload.update({
      collection: "posts",
      id,
      data: {
        ...(data.title && { title: data.title }),
        ...(data.excerpt && { excerpt: data.excerpt }),
        ...(data.slug && { slug: await uniqueSlug(data.slug, id) }),
        ...(data.tags && { tags: data.tags.map((tag) => ({ tag })) }),
        ...(data.type && { articleType: data.type }),
        ...(data.markdown && { content: (await markdownToContent(data.markdown)) as never }),
        status: "draft",
      },
      overrideAccess: true,
    });
    return NextResponse.json({ id: post.id, slug: post.slug, status: "draft", editUrl: editUrl(post.id) });
  } catch (e) {
    console.error("[agent] no se pudo editar el borrador", e);
    return NextResponse.json({ error: "No se pudo editar el borrador" }, { status: 500 });
  }
}
