import { type NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const filename = path.join("/");

  const storageUrl = `${process.env.SUPABASE_URL}/storage/v1/object/public/${process.env.S3_BUCKET}/${filename}`;

  // Se reenvía el header Range: sin él, Safari no reproduce audio y no se puede adelantar.
  const range = req.headers.get("range");
  const upstream = await fetch(storageUrl, range ? { headers: { range } } : undefined);

  if (!upstream.ok) {
    return new NextResponse(null, { status: upstream.status });
  }

  const headers = new Headers({
    "Content-Type": upstream.headers.get("Content-Type") ?? "application/octet-stream",
    "Cache-Control": "public, max-age=31536000, immutable",
    "Accept-Ranges": "bytes",
  });
  for (const h of ["Content-Length", "Content-Range"]) {
    const v = upstream.headers.get(h);
    if (v) headers.set(h, v);
  }

  return new NextResponse(upstream.body, { status: upstream.status, headers });
}
