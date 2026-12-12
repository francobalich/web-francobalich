/**
 * Palabra que rota cada pocos segundos (solo CSS). Los lectores de pantalla
 * leen la lista completa; la animación es decorativa.
 */
export default function RotatingWord({ words, className = "" }: { words: string[]; className?: string }) {
  const loop = [...words, words[0]]; // repite la primera para que el ciclo cierre sin salto
  return (
    <span className={`rotating-word ${className}`}>
      <span className="sr-only">{words.join(" · ")}</span>
      <span aria-hidden className="rotating-window">
        <span className="rotating-track" style={{ ["--n" as string]: words.length }}>
          {loop.map((w, i) => (
            <span key={i} className="rotating-item">{w}</span>
          ))}
        </span>
      </span>
    </span>
  );
}
