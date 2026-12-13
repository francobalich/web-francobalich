"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isDevModeOn, unlockDevMode } from "./events";

const TAPS = 7;
const WINDOW_MS = 1500; // tiempo máximo entre toques

/**
 * Como el "número de compilación" de Android: 7 toques seguidos sobre la palabra
 * activan el modo desarrollador. Desde el 4.º toque avisa cuántos faltan.
 */
export default function SevenTaps({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const count = useRef(0);
  const last = useRef(0);
  const [toast, setToast] = useState<string | null>(null);
  const hide = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(hide.current), []);

  const show = (text: string) => {
    setToast(text);
    clearTimeout(hide.current);
    hide.current = window.setTimeout(() => setToast(null), 1600);
  };

  const onTap = () => {
    const now = Date.now();
    count.current = now - last.current < WINDOW_MS ? count.current + 1 : 1;
    last.current = now;

    if (isDevModeOn()) {
      if (count.current >= 4) show("No hace falta, ya sos desarrollador 😎");
      return;
    }
    const left = TAPS - count.current;
    if (left <= 0) {
      count.current = 0;
      show("¡Ahora sos desarrollador! 🎮");
      unlockDevMode();
    } else if (left <= 3) {
      show(
        `Estás a ${left} ${left === 1 ? "paso" : "pasos"} de ser desarrollador…`,
      );
    }
  };

  return (
    <>
      <span
        onClick={onTap}
        className={`select-none [-webkit-tap-highlight-color:transparent] ${className}`}
      >
        {children}
      </span>
      {/* En el <body>: dentro del Hero, las animaciones de entrada cambian la referencia de "fixed". */}
      {toast &&
        createPortal(
          <span
            role="status"
            className="pointer-events-none fixed left-1/2 bottom-6 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950/95 backdrop-blur border border-cyan-400/30 shadow-[0_0_24px_rgba(34,211,238,0.15)] font-mono text-xs text-zinc-100 whitespace-nowrap fade-up"
          >
            <span className="text-cyan-400" aria-hidden>
              {">"}
            </span>
            {toast}
          </span>,
          document.body,
        )}
    </>
  );
}
