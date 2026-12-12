import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { getViews, incrementViews } from "@/lib/views";
import { getAdminUser } from "@/lib/admin";

const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|headless|lighthouse/i;

/** POST /articles/[slug]/views — suma una vista a un artículo publicado. */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (BOT_UA.test(request.headers.get("user-agent") ?? "")) {
    return NextResponse.json({ counted: false }, { status: 202 });
  }

  // Solo se cuentan slugs de artículos publicados, para que nadie llene la tabla con basura.
  const payload = await getPayloadClient();
  const { totalDocs } = await payload.count({
    collection: "posts",
    where: { slug: { equals: slug }, status: { equals: "published" } },
  });
  if (totalDocs === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  try {
    const views = await incrementViews(slug);
    return NextResponse.json({ counted: true, views });
  } catch {
    return NextResponse.json({ counted: false }, { status: 503 });
  }
}

/** GET /articles/[slug]/views — vistas exactas, solo para el administrador logueado. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getAdminUser(request.headers);
  if (!user) return NextResponse.json({ admin: false }, { status: 401, headers: { "Cache-Control": "no-store" } });

  const payload = await getPayloadClient();
  const { docs } = await payload.find({
    collection: "posts",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    select: { slug: true },
  });
  return NextResponse.json(
    { admin: true, views: await getViews(slug), editUrl: docs[0] ? `/admin/collections/posts/${docs[0].id}` : null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
