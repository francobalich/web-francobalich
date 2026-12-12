"use client";

/**
 * Año actual calculado en el navegador. Las páginas estáticas se generan en el build,
 * así que un año calculado en el servidor quedaría fijo hasta el próximo deploy.
 */
export default function CurrentYear() {
  return <span suppressHydrationWarning>{new Date().getFullYear()}</span>;
}
