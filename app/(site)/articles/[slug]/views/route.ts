import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload";
import { incrementViews } from "@/lib/views";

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
