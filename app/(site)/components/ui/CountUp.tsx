"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

// useLayoutEffect en el cliente (para poner el 0 antes de pintar), useEffect en el servidor.
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Cuenta desde 0 hasta el número de un texto como "+120k" la primera vez que aparece.
 * Sin JavaScript (o con "reducir movimiento") se ve el valor final.
 */
export default function CountUp({ value, duration = 1400 }: { value: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const match = value.match(/^([+~]?)(\d+(?:[.,]\d+)?)(.*)$/);

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || !match) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // En una pestaña en segundo plano el navegador pausa las animaciones: se deja el valor final.
    if (document.visibilityState !== "visible") return;

    const [, prefix, num, suffix] = match;
    const target = Number(num.replace(",", "."));
    el.textContent = `${prefix}0${suffix}`;
    // Red de seguridad: pase lo que pase (pestaña pausada, sin cuadros), termina en el valor real.
    const done = window.setTimeout(() => (el.textContent = value), duration + 1500);

    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = `${prefix}${Math.round(target * eased)}${suffix}`;
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(done);
      el.textContent = value;
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
    </span>
  );
}
