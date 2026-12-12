"use client";

import { useEffect, useState } from "react";

/** Barra fina arriba que marca cuánto del artículo se leyó. */
export default function ReadingProgress({ targetId }: { targetId: string }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      const read = Math.min(Math.max(-rect.top / Math.max(total, 1), 0), 1);
      setProgress(read);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [targetId]);

  return (
    <div className="fixed top-0 left-0 right-0 h-0.5 z-[60] pointer-events-none" aria-hidden>
      <div
        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 origin-left"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
