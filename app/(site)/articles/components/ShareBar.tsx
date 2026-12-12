"use client";

import { useEffect, useState } from "react";

interface ShareBarProps {
  title: string;
  excerpt: string;
  url: string;
  tags: string[];
  /** compact = solo íconos (cabecera); full = bloque con textos (final del artículo). */
  variant?: "compact" | "full";
}

function toHashtag(tag: string): string {
  return (
    "#" +
    tag
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join("")
  );
}

/** Texto listo para pegar en LinkedIn (LinkedIn no permite precargar texto al compartir). */
export function linkedinTemplate({ title, excerpt, url, tags }: Omit<ShareBarProps, "variant">) {
  const hashtags = tags.slice(0, 5).map(toHashtag).join(" ");
  return `${title}\n\n${excerpt}\n\nTe dejo el artículo completo acá 👇\n${url}${hashtags ? `\n\n${hashtags}` : ""}`;
}

/** Texto para X: entra en 280 caracteres contando el link (23) y el "via @francobalich". */
export function xText({ title, excerpt }: { title: string; excerpt: string }) {
  const budget = 280 - 24 - 20 - title.length - 2;
  const hook = excerpt.length <= budget ? excerpt : `${excerpt.slice(0, Math.max(0, budget - 1)).trimEnd()}…`;
  return budget > 30 ? `${title}\n\n${hook}` : title;
}

const icons = {
  share: (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
    </svg>
  ),
  link: (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
    </svg>
  ),
  check: (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
    </svg>
  ),
  x: (
    <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  linkedin: (
    <svg width="14" height="14" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
    </svg>
  ),
  whatsapp: (
    <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
    </svg>
  ),
};

export default function ShareBar({ title, excerpt, url, tags, variant = "compact" }: ShareBarProps) {
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copied, setCopied] = useState<"link" | "linkedin" | null>(null);

  useEffect(() => {
    // navigator solo existe en el navegador: se detecta después de montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const flash = (kind: "link" | "linkedin") => {
    setCopied(kind);
    setTimeout(() => setCopied(null), 2500);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, text: excerpt, url });
    } catch {
      // El usuario canceló el menú: no hay nada que hacer.
    }
  };

  const copyLink = async () => {
    if (await copy(url)) flash("link");
  };

  const shareLinkedin = () => {
    // Primero se dispara la copia (con la página todavía en foco) y en el mismo clic se abre
    // LinkedIn; si se esperara a la copia, Safari bloquea la pestaña nueva.
    const copying = copy(linkedinTemplate({ title, excerpt, url, tags }));
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
    copying.then((ok) => ok && flash("linkedin"));
  };

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(xText({ title, excerpt }))}&url=${encodeURIComponent(url)}&via=francobalich`;
  const waHref = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;

  const iconBtn =
    "w-9 h-9 flex items-center justify-center rounded-full glass glass-hover text-zinc-400 hover:text-zinc-100 transition-colors duration-200";
  const pillBtn =
    "inline-flex items-center gap-2 px-4 py-2 rounded-full glass glass-hover text-sm text-zinc-300 hover:text-zinc-100 transition-colors duration-200";

  if (variant === "compact") {
    return (
      <div className="relative flex gap-2 shrink-0">
        {canNativeShare ? (
          <button type="button" onClick={nativeShare} aria-label="Compartir" className={iconBtn}>
            {icons.share}
          </button>
        ) : (
          <>
            <a href={xHref} target="_blank" rel="noopener noreferrer" aria-label="Compartir en X" className={iconBtn}>
              {icons.x}
            </a>
            <button type="button" onClick={shareLinkedin} aria-label="Compartir en LinkedIn" className={iconBtn}>
              {icons.linkedin}
            </button>
          </>
        )}
        <button type="button" onClick={copyLink} aria-label="Copiar link" className={iconBtn}>
          {copied === "link" ? icons.check : icons.link}
        </button>
        <Toast copied={copied} />
      </div>
    );
  }

  return (
    <div className="relative">
      <p className="text-sm font-medium text-zinc-200 mb-1">¿Te sirvió? Compartilo</p>
      <p className="text-sm text-zinc-500 mb-4">
        En LinkedIn te copio un texto listo para pegar en tu publicación.
      </p>
      <div className="flex flex-wrap gap-2">
        {canNativeShare && (
          <button type="button" onClick={nativeShare} className={`${pillBtn} !text-blue-300 !border-blue-500/30`}>
            {icons.share} Compartir
          </button>
        )}
        <button type="button" onClick={shareLinkedin} className={pillBtn}>
          {icons.linkedin} LinkedIn
        </button>
        <a href={xHref} target="_blank" rel="noopener noreferrer" className={pillBtn}>
          {icons.x} X
        </a>
        <a href={waHref} target="_blank" rel="noopener noreferrer" className={pillBtn}>
          {icons.whatsapp} WhatsApp
        </a>
        <button type="button" onClick={copyLink} className={pillBtn}>
          {copied === "link" ? icons.check : icons.link} {copied === "link" ? "¡Copiado!" : "Copiar link"}
        </button>
      </div>
      <Toast copied={copied} />
    </div>
  );
}

function Toast({ copied }: { copied: "link" | "linkedin" | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl glass-blue text-sm text-blue-100 shadow-lg transition-all duration-300 ${
        copied ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
      }`}
    >
      {copied === "linkedin"
        ? "Texto copiado: pegalo en tu publicación de LinkedIn"
        : copied === "link"
          ? "Link copiado"
          : ""}
    </div>
  );
}
