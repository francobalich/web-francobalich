import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { agentDraftIds, authenticateAgent, rateLimited, registerAgentDraft } from "@/lib/agent";
import { cleanDraft, editUrl, markdownToContent, slugify, uniqueSlug, type DraftInput } from "@/lib/agentDrafts";

/**
 * API para agentes (servidor MCP local). Autenticación: `Authorization: Bearer fbk_…`.
 * - GET  /agent/drafts  → borradores creados por agentes
 * - POST /agent/drafts  → crea un borrador desde Markdown (nunca publica)
 */

async function guard(request: Request) {
  const keyId = await authenticateAgent(request).catch(() => null);
  if (!keyId) return { res: NextResponse.json({ error: "Clave inválida o revocada" }, { status: 401 }) };
  if (rateLimited(keyId)) return { res: NextResponse.json({ error: "Demasiados pedidos, probá en un minuto" }, { status: 429 }) };
  return { keyId };
}

export async function GET(request: Request) {
  const { res } = await guard(request);
  if (res) return res;

  const ids = await agentDraftIds();
  if (ids.length === 0) return NextResponse.json({ drafts: [] });
  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "posts",
    where: { id: { in: ids } },
    depth: 0,
    limit: 200,
    select: { title: true, slug: true, status: true, updatedAt: true },
  });
  return NextResponse.json({
    drafts: docs.map((d) => ({ ...d, editUrl: editUrl(d.id) })),
  });
}

export async function POST(request: Request) {
  const { res, keyId } = await guard(request);
  if (res) return res;

  const body = (await request.json().catch(() => null)) as DraftInput | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "El cuerpo tiene que ser JSON" }, { status: 400 });
  }
  const { data, error } = cleanDraft(body, true);
  if (error || !data) return NextResponse.json({ error }, { status: 400 });

  try {
    const payload = await getPayloadClient();
    const slug = await uniqueSlug(data.slug ?? slugify(data.title!));
    const content = await markdownToContent(data.markdown!);
    const post = await payload.create({
      collection: "posts",
      data: {
        title: data.title!,
        slug,
        excerpt: data.excerpt!,
        tags: (data.tags ?? []).map((tag) => ({ tag })),
        ...(data.type && { articleType: data.type }),
        content: content as never,
        status: "draft",
      },
      overrideAccess: true,
    });
    await registerAgentDraft(String(post.id), keyId!);
    return NextResponse.json(
      { id: post.id, slug: post.slug, status: "draft", editUrl: editUrl(post.id) },
      { status: 201 }
    );
  } catch (e) {
    console.error("[agent] no se pudo crear el borrador", e);
    return NextResponse.json({ error: "No se pudo crear el borrador" }, { status: 500 });
  }
}
