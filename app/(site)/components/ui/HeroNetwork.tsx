/**
 * Fondo del Hero: una red de nodos y conexiones (IA, IoT, comunidad) que respira muy lento.
 * SVG estático + CSS: sin librerías ni JavaScript. Solo anima transform y opacity,
 * salvo tres "señales" que recorren conexiones. Se apaga con "reducir movimiento".
 */

// Nodos fijos en un lienzo de 1200×720 (más densos arriba a la derecha, donde no hay texto).
const NODES: [number, number][] = [
  [620, 90], [760, 60], [900, 120], [1040, 70], [1150, 160],
  [700, 210], [840, 250], [980, 230], [1110, 300], [560, 300],
  [760, 380], [920, 400], [1060, 450], [640, 470], [860, 540],
  [1000, 600], [1160, 560], [480, 150], [400, 420], [760, 660],
];

const EDGES: [number, number][] = [];
NODES.forEach(([x1, y1], i) =>
  NODES.forEach(([x2, y2], j) => {
    if (j > i && Math.hypot(x2 - x1, y2 - y1) < 190) EDGES.push([i, j]);
  }),
);

// Conexiones por las que viaja una señal (índices dentro de EDGES).
const SIGNALS = [2, Math.floor(EDGES.length / 2), EDGES.length - 3];

export default function HeroNetwork() {
  return (
    <div className="hero-network pointer-events-none absolute inset-0 -z-10" aria-hidden>
      <svg viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="hn-line" x1="0" x2="1">
            <stop offset="0" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <g className="hn-drift">
          {EDGES.map(([a, b], i) => (
            <line
              key={`e${i}`}
              x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]}
              stroke="url(#hn-line)" strokeOpacity={0.16} strokeWidth={1}
            />
          ))}
          {SIGNALS.map((edge, i) => {
            const [a, b] = EDGES[edge] ?? EDGES[0];
            return (
              <line
                key={`s${i}`}
                className="hn-signal"
                style={{ animationDelay: `${i * 2.3}s` }}
                x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]}
                stroke="#67e8f9" strokeWidth={1.5} strokeLinecap="round"
                pathLength={100} strokeDasharray="8 100"
              />
            );
          })}
          {NODES.map(([x, y], i) => (
            <circle
              key={`n${i}`}
              className="hn-node"
              style={{ animationDelay: `${(i % 7) * 0.9}s`, transformOrigin: `${x}px ${y}px` }}
              cx={x} cy={y} r={i % 4 === 0 ? 3 : 2}
              fill={i % 3 === 0 ? "#22d3ee" : "#60a5fa"}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
