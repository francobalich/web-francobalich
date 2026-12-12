"use client";

import { useEffect, useState } from "react";

interface ViewCountProps {
  slug: string;
  initial: number;
  threshold: number;
}

const format = (n: number) =>
  new Intl.NumberFormat("es-AR", { notation: "compact", maximumFractionDigits: 1 }).format(n);

/**
 * Registra la visita (una vez por sesión del navegador) y muestra el total
 * solo cuando supera el umbral.
 */
export default function ViewCount({ slug, initial, threshold }: ViewCountProps) {
  const [views, setViews] = useState(initial);
  const [admin, setAdmin] = useState<{ views: number; editUrl: string | null } | null>(null);

  // Si estás logueado en el admin, ves el número exacto y un link para editar.
  useEffect(() => {
    fetch(`/articles/${slug}/views`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.admin) setAdmin({ views: data.views, editUrl: data.editUrl });
      })
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Sin sessionStorage (modo privado estricto) se cuenta igual.
    }
    fetch(`/articles/${slug}/views`, { method: "POST", keepalive: true })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.views) setViews(data.views);
      })
      .catch(() => {});
  }, [slug]);

  if (admin) {
    return (
      <>
        <span aria-hidden>·</span>
        <span className="text-cyan-300" title="Solo lo ves vos">
          {new Intl.NumberFormat("es-AR").format(Math.max(admin.views, views))} lecturas
        </span>
        {admin.editUrl && (
          <>
            <span aria-hidden>·</span>
            <a href={admin.editUrl} className="text-cyan-300 hover:text-cyan-200 underline-offset-2 hover:underline">
              Editar
            </a>
          </>
        )}
      </>
    );
  }

  if (views < threshold) return null;

  return (
    <>
      <span aria-hidden>·</span>
      <span>{format(views)} lecturas</span>
    </>
  );
}
