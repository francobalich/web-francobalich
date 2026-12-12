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

  if (views < threshold) return null;

  return (
    <>
      <span aria-hidden>·</span>
      <span>{format(views)} lecturas</span>
    </>
  );
}
