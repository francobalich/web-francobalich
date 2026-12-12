"use client";

import { useEffect, useRef } from "react";

interface Props {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  instant?: boolean; // true = anima al cargar, false (default) = anima al scrollear
}

/**
 * Animación de entrada que nunca deja contenido invisible:
 * - `instant`: animación 100% CSS, arranca con el primer pintado (no espera al JavaScript).
 * - al scrollear: el contenido se renderiza visible; recién en el cliente se ocultan
 *   solo los bloques que todavía están fuera de pantalla, y aparecen al llegar a ellos.
 *   Si el JavaScript falla o tarda, todo se ve igual.
 */
export default function FadeIn({ children, className = "", delay = 0, instant = false }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (instant) return;
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Lo que ya está en pantalla no se toca.
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    el.classList.add("reveal-pending");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.style.transitionDelay = `${delay}ms`;
        el.classList.remove("reveal-pending");
        observer.disconnect();
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delay, instant]);

  return (
    <div
      ref={ref}
      className={`${instant ? "fade-up" : "reveal"} ${className}`}
      style={instant && delay ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
