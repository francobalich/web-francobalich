"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { DEV_MODE_EVENT } from "./events";

// El juego se descarga recién cuando se activa el modo desarrollador.
const RobotGame = dynamic(() => import("./RobotGame"), { ssr: false });

/**
 * Caja de la foto del Hero. Con el modo desarrollador activado, la foto se va
 * y en su lugar aparece el juego; al cerrarlo, todo vuelve a la normalidad.
 */
export default function HeroPortrait({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unlock = () => setOn(true);
    window.addEventListener(DEV_MODE_EVENT, unlock);
    return () => window.removeEventListener(DEV_MODE_EVENT, unlock);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (on) {
      root.dataset.devmode = "on";
      // En el celular la foto queda debajo del texto: llevar el juego a la vista.
      const r = box.current?.getBoundingClientRect();
      if (r && (r.top < 0 || r.bottom > window.innerHeight)) {
        box.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } else {
      delete root.dataset.devmode;
    }
    return () => {
      delete root.dataset.devmode;
    };
  }, [on]);

  const close = useCallback(() => setOn(false), []);

  return (
    <div ref={box} className="relative w-64 h-80 sm:w-80 sm:h-96 lg:h-auto lg:w-96 lg:min-h-80">
      <div className={`absolute -inset-4 rounded-[2rem] glow-blue blur-2xl transition-opacity duration-500 ${on ? "opacity-70" : "opacity-40"}`} />
      <div className="absolute inset-0 rounded-3xl border border-blue-500/20 overflow-hidden bg-zinc-950">
        <div className={`absolute inset-0 transition-all duration-500 ${on ? "opacity-0 scale-95" : "opacity-100"}`} aria-hidden={on}>
          {children}
        </div>
        {on && (
          <div className="absolute inset-0 fade-up">
            <RobotGame onClose={close} />
          </div>
        )}
      </div>
    </div>
  );
}
