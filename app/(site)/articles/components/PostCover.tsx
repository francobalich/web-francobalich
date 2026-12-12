import Image from "next/image";
import { ViewTransition } from "react";

interface PostCoverProps {
  src: string | null;
  alt: string;
  seed: string;
  label?: string | null;
  sizes: string;
  preload?: boolean;
  zoomOnHover?: boolean;
  className?: string;
  /** Si es true, la portada "viaja" entre el listado y el artículo (View Transitions). */
  morph?: boolean;
}

/** Hash simple y determinístico para que cada post tenga siempre la misma portada generada. */
function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Portada generativa (estilo Linear): grilla de puntos con una "onda" que varía por post,
 * en la paleta azul/cian del sitio. Se usa cuando el post no tiene imagen de portada.
 */
function GeneratedCover({ seed, label }: { seed: string; label?: string | null }) {
  const h = hash(seed);
  const cols = 24;
  const rows = 14;
  const freq = 0.25 + ((h & 0xff) / 255) * 0.5;
  const phase = ((h >> 8) & 0xff) / 255 * Math.PI * 2;
  const amp = 3 + ((h >> 16) & 0x7);
  const tilt = (((h >> 20) & 0xff) / 255 - 0.5) * 0.6;

  const dots: { x: number; y: number; r: number; o: number }[] = [];
  for (let c = 0; c < cols; c++) {
    const center = rows / 2 + Math.sin(c * freq + phase) * (amp / 2) + (c - cols / 2) * tilt;
    for (let r = 0; r < rows; r++) {
      const d = Math.abs(r - center);
      const o = Math.max(0.08, 1 - d / 3.2);
      dots.push({ x: c * 10 + 5, y: r * 10 + 5, r: d < 1 ? 1.6 : 1.1, o });
    }
  }

  return (
    <div className="absolute inset-0 bg-zinc-900">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600/15 via-transparent to-cyan-500/10" />
      <svg
        viewBox={`0 0 ${cols * 10} ${rows * 10}`}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full"
        aria-hidden
      >
        <defs>
          <linearGradient id={`g-${h}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={`url(#g-${h})`} opacity={d.o} />
        ))}
      </svg>
      {label && (
        <span className="absolute left-4 bottom-3 text-[10px] font-medium tracking-wider uppercase text-zinc-500">
          {label}
        </span>
      )}
    </div>
  );
}

export default function PostCover({
  src,
  alt,
  seed,
  label,
  sizes,
  preload = false,
  zoomOnHover = false,
  className = "",
  morph = false,
}: PostCoverProps) {
  const cover = (
    <div className={`relative overflow-hidden bg-zinc-900 ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          className={`object-cover ${
            zoomOnHover ? "group-hover:scale-[1.03] transition-transform duration-500" : ""
          }`}
        />
      ) : (
        <GeneratedCover seed={seed} label={label} />
      )}
    </div>
  );

  return morph ? (
    <ViewTransition name={`cover-${seed}`} share="cover">
      {cover}
    </ViewTransition>
  ) : (
    cover
  );
}
