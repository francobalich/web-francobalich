import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/data/blog";

interface AuthorBylineProps {
  publishedAt: string | null;
  updatedAt?: string | null;
  readingTime: number;
  /** Contador de vistas (se renderiza al final de la línea de datos). */
  extra?: React.ReactNode;
}

/** Firma del artículo estilo Medium: foto, nombre, fecha y tiempo de lectura. */
export default function AuthorByline({ publishedAt, updatedAt, readingTime, extra }: AuthorBylineProps) {
  const wasUpdated =
    publishedAt &&
    updatedAt &&
    new Date(updatedAt).getTime() - new Date(publishedAt).getTime() > 1000 * 60 * 60 * 24;

  return (
    <div className="flex items-center gap-3">
      <Link href="/bio" className="shrink-0">
        <Image
          src="/images/profile/franco-balich-avatar.jpg"
          alt="Franco Balich"
          width={44}
          height={44}
          className="w-11 h-11 rounded-full object-cover border border-white/10"
        />
      </Link>
      <div className="flex flex-col gap-0.5 text-sm">
        <Link
          href="/bio"
          className="font-medium text-zinc-200 hover:text-blue-400 transition-colors duration-200"
        >
          Franco Balich
        </Link>
        <div className="flex flex-wrap items-center gap-x-2 text-zinc-500">
          <span>{readingTime} min de lectura</span>
          {publishedAt && (
            <>
              <span aria-hidden>·</span>
              <time dateTime={publishedAt}>{formatDate(publishedAt)}</time>
            </>
          )}
          {wasUpdated && (
            <>
              <span aria-hidden>·</span>
              <span>
                Actualizado el <time dateTime={updatedAt!}>{formatDate(updatedAt!)}</time>
              </span>
            </>
          )}
          {extra}
        </div>
      </div>
    </div>
  );
}
