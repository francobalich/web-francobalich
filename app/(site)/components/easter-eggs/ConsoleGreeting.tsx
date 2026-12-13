"use client";

import { useEffect } from "react";

// Una vez por visita: el layout no se vuelve a montar al navegar entre páginas,
// y la marca evita el doble efecto de React en desarrollo.
let shown = false;

/** Easter egg para quien abre las herramientas de desarrollo (F12). */
export default function ConsoleGreeting() {
  useEffect(() => {
    if (shown) return;
    shown = true;
    console.log(
      "%c<FrancoBalich />",
      "font: 700 28px/1.4 ui-monospace, monospace; color: #22d3ee; text-shadow: 0 0 12px rgba(34,211,238,.5);",
    );
    console.log(
      "%cSi llegaste hasta acá, es porque sabés de programación 👀\n%cSeguime en Instagram: https://instagram.com/francobalich",
      "font: 500 14px/1.6 ui-monospace, monospace; color: #e4e4e7;",
      "font: 600 14px/1.6 ui-monospace, monospace; color: #60a5fa;",
    );
    console.log(
      "%cPD: hay un modo desarrollador escondido en el inicio. ↑↑↓↓←→←→BA",
      "font: 12px/1.6 ui-monospace, monospace; color: #71717a;",
    );
  }, []);

  return null;
}
