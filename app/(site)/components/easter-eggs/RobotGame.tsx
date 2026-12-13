"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Chiptune } from "./chiptune";

/*
 * "Robot Runner": un robotito salta bugs y junta chips. Se descarga solo cuando
 * alguien activa el modo desarrollador (next/dynamic), así que no suma peso a la web.
 * Se dibuja en un canvas de baja resolución escalado sin suavizado: look de 8 bits.
 */

const BEST_KEY = "fb-robot-best";
const MUTE_KEY = "fb-robot-muted";
const JUMP_BUFFER = 0.15; // s: un toque poco antes de aterrizar igual salta
const COYOTE = 0.08; // s: margen para saltar justo después de dejar el piso

// Sprites: cada carácter es un píxel ("." transparente).
const ROBOT_A = [
  "....cc....",
  ".....b....",
  "..bbbbbb..",
  "..bwbbwb..",
  "..bbbbbb..",
  "..bdddddb.",
  ".bbbbbbbbb",
  ".bbbccbbb.",
  "..bbbbbb..",
  "..bb..bb..",
  "..dd..dd..",
];
const ROBOT_B = [...ROBOT_A.slice(0, 9), "...bbbb...", "...dddd..."];
const BUG = [
  "..r..r..",
  "...rr...",
  ".rrrrrr.",
  "rrkrrkrr",
  ".rrrrrr.",
  "r.r..r.r",
];
const CHIP = [
  ".g.g.g.",
  "ggggggg",
  ".gkkkg.",
  "ggkykgg",
  ".gkkkg.",
  "ggggggg",
  ".g.g.g.",
];
// Chip de IA: power-up que activa el autopiloto unos segundos.
const AI_CHIP = [
  ".c.c.c.",
  "ccccccc",
  ".cwwwc.",
  "ccwywcc",
  ".cwwwc.",
  "ccccccc",
  ".c.c.c.",
];
// Drone de spam: un cuadricóptero que vuela alto. Se pasa por abajo (sin saltar o con un saltito).
const DRONE_A = [
  "aaa.....aaa",
  ".a.......a.",
  ".vv.....vv.",
  "..vvvvvvv..",
  "...vwvwv...",
  "..vvvvvvv..",
  ".vv.....vv.",
];
const DRONE_B = [".a.......a.", "aaa.....aaa", ...DRONE_A.slice(2)];
// Bug pesado: grande, oscuro y con un robot enemigo arriba. Solo se pasa con salto alto
// (mide ~65% de la altura máxima del salto).
const BIG_BUG = [
  "......rr......",
  "......xx......",
  "...xxxxxxxx...",
  "...xrrxxrrx...",
  "...xxxxxxxx...",
  "...xkkkkkkx...",
  "..xxxxxxxxxx..",
  "..x.xxxxxx.x..",
  "....xx..xx....",
  "..q........q..",
  "...qqqqqqqq...",
  ".qqqqqqqqqqqq.",
  "qqqkkqqqqkkqqq",
  "qqqkkqqqqkkqqq",
  "qqqqqqqqqqqqqq",
  "qqqqqqqqqqqqqq",
  "qqqqqqqqqqqqqq",
  "qqqqqqqqqqqqqq",
  ".qqqqqqqqqqqq.",
  "..qqqqqqqqqq..",
  ".q.q.q..q.q.q.",
];
// Vida extra
const HEART = [
  ".hh.hh.",
  "hhhhhhh",
  "hhhhhhh",
  ".hhhhh.",
  "..hhh..",
  "...h...",
];
const AUTOPILOT = 10; // segundos de superpoder
const MAX_LIVES = 3;
const HURT_GRACE = 1.5; // s de invencibilidad después de perder una vida
// Salto variable: al soltar, la subida se corta (pero nunca antes de MIN_HOP px).
const JUMP_CUT = 60;
const MIN_HOP = 7;
// Altura de la parte de abajo del drone sobre el piso: un saltito pasa por debajo,
// un salto alto choca. Varía un poco entre drones.
const DRONE_BOTTOM = 33;

// Niveles: la carrera de un desarrollador. Cada uno sube la velocidad máxima y suma obstáculos.
const LEVELS = [
  { name: "Trainee", min: 0, cap: 95, tip: "" },
  { name: "Junior", min: 250, cap: 108, tip: "Llegan los drones: no saltes alto debajo de ellos" },
  { name: "Semi Senior", min: 600, cap: 120, tip: "Bug pesado: solo pasa con salto alto" },
  { name: "Senior", min: 1200, cap: 132, tip: "Los drones disparan donde estás: ¡saltá!" },
  { name: "Tech Lead", min: 2000, cap: 145, tip: "Bug con drone encima: pasá con un saltito" },
  { name: "CTO", min: 3500, cap: 160, tip: "Ya no tenés a quién reportarle 😎" },
];
// Probabilidad (entre obstáculos) de cada tipo según el nivel. Los drones disparan desde Senior.
const MIX = [
  { bug: 1, drone: 0, big: 0, combo: 0 },
  { bug: 0.7, drone: 0.3, big: 0, combo: 0 },
  { bug: 0.5, drone: 0.25, big: 0.25, combo: 0 },
  { bug: 0.45, drone: 0.3, big: 0.25, combo: 0 },
  { bug: 0.35, drone: 0.25, big: 0.2, combo: 0.2 },
  { bug: 0.3, drone: 0.25, big: 0.25, combo: 0.2 },
];
const SHOOT_CHANCE = [0, 0, 0, 0.6, 0.7, 0.85];
const AI_FIRST = 20; // s: el superpoder no aparece antes
const AI_COOLDOWN = 30; // s de espera después de usarlo
const SHOT_TIME = 0.55; // s que tarda el disparo en llegar a donde estabas
const levelFor = (score: number) => LEVELS.reduce((lvl, l, i) => (score >= l.min ? i : lvl), 0);

type Tone = "cyan" | "red" | "amber";
interface Banner { id: number; title: string; sub: string; tone: Tone }
const TONES: Record<Tone, string> = {
  cyan: "border-cyan-400 shadow-[0_0_32px_rgba(34,211,238,0.45)] [&>span:first-child]:text-cyan-300",
  red: "border-red-500 shadow-[0_0_32px_rgba(239,68,68,0.45)] [&>span:first-child]:text-red-500",
  amber: "border-amber-400 shadow-[0_0_32px_rgba(251,191,36,0.45)] [&>span:first-child]:text-amber-300",
};
const JUMP_SPEED = 150;
const GRAVITY = 340; // subiendo
const FALL_GRAVITY = 560; // bajando
// Tiempo total en el aire de un salto: subida + caída desde la altura máxima.
const AIR_TIME = JUMP_SPEED / GRAVITY + Math.sqrt((2 * (JUMP_SPEED ** 2 / (2 * GRAVITY))) / FALL_GRAVITY);
// Fondo: cosas que cruzan el cielo (más tenues que el juego, para no confundir).
const MOON = [
  "..mmmm...",
  ".mmmmmm..",
  "mmmmm....",
  "mmmm.....",
  "mmmm.....",
  "mmmm.....",
  "mmmmm....",
  ".mmmmmm..",
  "..mmmm...",
];
const SATELLITE = [
  "ppp.a.ppp",
  "pppaaappp",
  "ppp.a.ppp",
];
const ROCKET_A = [
  "..w..",
  ".www.",
  ".wcw.",
  ".www.",
  ".www.",
  "rwwwr",
  "r.f.r",
  "..o..",
];
const ROCKET_B = [...ROCKET_A.slice(0, 6), "r.o.r", "..f.."];
const CAR = [
  "......w....",
  "....eeeee..",
  ".eeeeeeeeee",
  "eeeeeeeeeee",
  ".nn.....nn.",
];
const COLORS: Record<string, string> = {
  p: "#1e40af", // paneles solares
  a: "#a1a1aa", // metal
  f: "#f59e0b", // fuego
  o: "#fde047", // fuego claro
  m: "#e2e8f0", // luna
  e: "#ef4444", // auto
  n: "#3f3f46", // ruedas
  b: "#60a5fa", // cuerpo
  d: "#1d4ed8", // sombra
  w: "#ecfeff", // ojos
  c: "#22d3ee", // antena / panel
  r: "#f43f5e", // bug
  k: "#0f172a", // detalles oscuros
  g: "#34d399", // chip
  v: "#c084fc", // drone
  h: "#fb7185", // corazón
  q: "#9f1239", // bug pesado
  x: "#52525b", // robot enemigo
  y: "#fde047", // núcleo del chip
};

type Sprite = string[];
interface Thing {
  x: number;
  y: number;
  kind: "bug" | "big" | "drone" | "chip" | "ai" | "life";
  shooter?: boolean; // drone que dispara
  charge?: number; // s que lleva cargando el disparo (titila en rojo)
  fired?: boolean;
}
interface Shot { x: number; y: number; vx: number; vy: number }
interface SkyObject { kind: "satellite" | "rocket" | "car"; x: number; y: number; vx: number; vy: number }
interface Meteor { x: number; y: number; life: number }

function drawSprite(ctx: CanvasRenderingContext2D, s: Sprite, x: number, y: number) {
  for (let r = 0; r < s.length; r++) {
    for (let c = 0; c < s[r].length; c++) {
      const color = COLORS[s[r][c]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x) + c, Math.round(y) + r, 1, 1);
      }
    }
  }
}

const hit = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

type Phase = "ready" | "playing" | "over";

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export default function RobotGame({ onClose }: { onClose: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  // Tokens de IA que quedan, de 0 a 10 (para la barra del HUD), y el aviso al terminarse.
  const [tokens, setTokens] = useState(0);
  // Cartel grande del centro (superpoder, sin tokens, ascenso de nivel)
  const [banner, setBanner] = useState<Banner | null>(null);
  const [lives, setLives] = useState(MAX_LIVES);
  const [level, setLevel] = useState(0);
  // El componente solo corre en el navegador (ssr: false), así que localStorage está disponible.
  const [best, setBest] = useState(readBest);
  const input = useRef<() => void>(() => {});
  const release = useRef<() => void>(() => {});
  const [muted, setMuted] = useState(readMuted);
  const mutedRef = useRef(muted);
  const audio = useRef<Chiptune | null>(null);

  // Modo agrandado: el juego se muestra como una ventana grande sobre la página.
  // Se renderiza en un nodo propio que se mueve entre la caja de la foto y el body:
  // así no se reinicia la partida y no lo afectan los transforms de las animaciones.
  const [fs, setFs] = useState(false);
  const fsRef = useRef(false);
  const slot = useRef<HTMLDivElement>(null);
  const [host] = useState(() => document.createElement("div"));
  useLayoutEffect(() => {
    fsRef.current = fs;
    (fs ? document.body : slot.current)?.appendChild(host);
    document.documentElement.style.overflow = fs ? "hidden" : "";
  }, [fs, host]);
  useEffect(
    () => () => {
      host.remove();
      document.documentElement.style.overflow = "";
    },
    [host],
  );

  const toggleMute = () => {
    const m = !mutedRef.current;
    mutedRef.current = m;
    setMuted(m);
    audio.current?.setMuted(m);
    try { localStorage.setItem(MUTE_KEY, m ? "1" : "0"); } catch {}
  };

  useEffect(() => {
    const el = canvas.current!;
    const box = wrap.current!;
    const ctx = el.getContext("2d")!;
    let best0 = readBest();

    // Resolución lógica: 120 px de ancho, el alto según la caja (la foto era vertical).
    // Resolución lógica: al menos 120 × 150 px "de juego", escalados sin deformar.
    // En pantalla ancha se ve más pista; en una alta, más cielo.
    let W = 120;
    let H = 150;
    const resize = () => {
      const r = box.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const scale = Math.min(r.width / 120, r.height / 150);
      W = Math.round(r.width / scale);
      H = Math.round(r.height / scale);
      el.width = W;
      el.height = H;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    // Estado del juego
    let state: Phase = "ready";
    const x = 14;
    let y = 0, vy = 0, onGround = true;
    let jumpBuffer = 0, coyote = 0;
    let autopilot = 0, shownAuto = 0;
    let grace = 0; // invencibilidad: al terminarse el superpoder o al perder una vida
    let holding = false, cutPending = false; // salto variable
    let livesLeft = MAX_LIVES, lvl = 0, flash = 0;
    let shots: Shot[] = [];
    let elapsed = 0, aiReadyAt = AI_FIRST;
    let bannerTimer = 0, bannerId = 0;
    const showBanner = (title: string, sub: string, tone: Tone, ms: number) => {
      window.clearTimeout(bannerTimer);
      setBanner({ id: ++bannerId, title, sub, tone });
      bannerTimer = window.setTimeout(() => setBanner(null), ms);
    };
    // El audio se crea con el primer toque (los navegadores lo exigen así).
    const sound = () => (audio.current ??= new Chiptune(mutedRef.current));
    let speed = 0, dist = 0, chips = 0, frame = 0;
    let things: Thing[] = [];
    let shownScore = 0;
    let nextSpawn = 0;
    const stars = Array.from({ length: 24 }, () => ({ x: Math.random() * W, y: Math.random() * 0.7, s: Math.random() < 0.3 ? 2 : 1 }));
    const ground = () => H - 18;

    const reset = () => {
      y = ground() - ROBOT_A.length; vy = 0; onGround = true; jumpBuffer = 0; coyote = 0;
      autopilot = 0; shownAuto = 0; grace = 0; setTokens(0);
      window.clearTimeout(bannerTimer); setBanner(null);
      cutPending = false; livesLeft = MAX_LIVES; lvl = 0; flash = 0;
      shots = []; elapsed = 0; aiReadyAt = AI_FIRST;
      setLives(MAX_LIVES); setLevel(0);
      speed = 78; dist = 0; chips = 0; things = []; nextSpawn = 40;
      shownScore = 0;
      setScore(0);
    };
    reset();

    const total = () => Math.floor(dist / 6) + chips * 10;

    // Salta si puede; si no, el pedido queda guardado un instante (ver JUMP_BUFFER).
    const tryJump = () => {
      if (jumpBuffer > 0 && (onGround || coyote > 0)) {
        vy = -JUMP_SPEED; onGround = false; coyote = 0; jumpBuffer = 0;
        // Si ya soltaste (toque corto o salto guardado), será un saltito. El autopiloto salta alto.
        cutPending = !holding && autopilot <= 0;
        sound().jump();
      }
    };

    const jump = () => {
      holding = true;
      const a = sound();
      if (state === "ready") { state = "playing"; setPhase("playing"); a.start(); }
      if (state === "over") { reset(); state = "playing"; setPhase("playing"); a.start(); return; }
      jumpBuffer = JUMP_BUFFER;
      tryJump();
    };
    input.current = jump;
    release.current = () => {
      sound().unlock(); // iPhone: el audio se habilita al levantar el dedo
      holding = false;
      if (vy < 0) cutPending = true;
    };

    const gameOver = () => {
      state = "over";
      window.clearTimeout(bannerTimer);
      setBanner(null);
      audio.current?.stop();
      audio.current?.hit();
      const s = total();
      if (s > best0) {
        best0 = s;
        setBest(s);
        try { localStorage.setItem(BEST_KEY, String(s)); } catch {}
      }
      setPhase("over");
    };

    const update = (dt: number) => {
      if (state !== "playing") return;
      speed = Math.min(LEVELS[lvl].cap, speed + dt * 2.8);
      elapsed += dt;
      dist += speed * dt;

      // Sube con gravedad normal y cae más rápido: el salto se siente más ágil.
      vy += (vy > 0 ? FALL_GRAVITY : GRAVITY) * dt;
      y += vy * dt;
      const floor = ground() - ROBOT_A.length;
      // Salto variable: al soltar, corta la subida (una vez superada la altura mínima).
      if (cutPending && vy < 0 && floor - y >= MIN_HOP) {
        vy = Math.max(vy, -JUMP_CUT);
        cutPending = false;
      }
      if (vy >= 0) cutPending = false;
      if (flash > 0) flash -= dt;
      // Autopiloto: salta solo cuando un bug está a ~0,2 s (queda en el aire al cruzarlo).
      if (autopilot > 0) {
        autopilot -= dt;
        const next = things.find((t) => (t.kind === "bug" || t.kind === "big") && t.x + 1 >= x + 2);
        const gap = next ? next.x + 1 - (x + 9) : Infinity;
        if (onGround && gap <= speed * 0.2 && gap > 0) jumpBuffer = JUMP_BUFFER;
        const left = Math.max(0, Math.ceil((autopilot / AUTOPILOT) * 10));
        if (left !== shownAuto) setTokens((shownAuto = left));
        if (autopilot <= 0) {
          grace = 1;
          aiReadyAt = elapsed + AI_COOLDOWN;
          showBanner("Te quedaste sin tokens", "¡Volvé a controlar!", "red", 2200);
          audio.current?.outOfTokens();
        }
      }
      if (grace > 0) grace -= dt;
      jumpBuffer -= dt;
      if (y >= floor) { y = floor; vy = 0; onGround = true; coyote = COYOTE; }
      else { onGround = false; coyote -= dt; }
      tryJump(); // si tocaste justo antes de aterrizar, salta ahora

      nextSpawn -= speed * dt;
      if (nextSpawn <= 0) {
        const lastX = things.length ? things[things.length - 1].x : 0;
        if (W + 10 - lastX > 26) {
          // Entre dos obstáculos siempre hay lugar para aterrizar y volver a saltar.
          const lastObstacle = [...things].reverse().find((t) => t.kind === "bug" || t.kind === "big" || t.kind === "drone");
          const gap = lastObstacle ? W + 4 - lastObstacle.x : Infinity;
          const minGap = speed * AIR_TIME + 16;
          const bugY = ground() - BUG.length;
          const droneY = () => ground() - DRONE_BOTTOM - Math.random() * 4 - DRONE_A.length;
          const drone = (dx = 0): Thing => ({
            x: W + 4 + dx, y: droneY(), kind: "drone", shooter: Math.random() < SHOOT_CHANCE[lvl],
          });
          // Más enemigos y menos chips a medida que sube el nivel.
          const isObstacle = Math.random() < Math.min(0.88, 0.62 + lvl * 0.05);
          if (isObstacle && gap >= minGap) {
            const m = MIX[lvl];
            let r = Math.random();
            const pick = (["combo", "big", "drone", "bug"] as const).find((k) => (r -= m[k]) < 0) ?? "bug";
            if (pick === "combo") {
              // Bug abajo y drone arriba (un poco corrido) → hay que pasar con un saltito.
              things.push({ x: W + 4, y: bugY, kind: "bug" }, { ...drone(Math.random() * 8 - 4), shooter: false });
            } else if (pick === "big" && gap >= minGap + 14) {
              things.push({ x: W + 4, y: ground() - BIG_BUG.length, kind: "big" });
            } else if (pick === "drone") {
              things.push(drone());
            } else {
              things.push({ x: W + 4, y: bugY, kind: "bug" });
            }
          } else if (!isObstacle) {
            const freeAi = autopilot <= 0 && elapsed >= aiReadyAt && !things.some((t) => t.kind === "ai");
            const freeLife = livesLeft < MAX_LIVES && !things.some((t) => t.kind === "life");
            const r = Math.random();
            things.push({
              x: W + 4,
              y: ground() - 14 - Math.random() * 22, // siempre al alcance del salto
              kind: freeLife && r < 0.035 ? "life" : freeAi && r < 0.12 ? "ai" : "chip",
            });
          }
        }
        // Ritmo irregular: a veces seguidos, a veces un respiro largo.
        const rhythm = Math.random();
        nextSpawn =
          rhythm < 0.3 + lvl * 0.04 ? 18 + Math.random() * 16
          : rhythm < 0.8 ? 38 + Math.random() * (55 - lvl * 5)
          : 100 + Math.random() * 90;
      }
      for (const t of things) {
        t.x -= speed * dt;
        // Con el superpoder, los chips cercanos vuelan hacia el robot (imán).
        if (autopilot > 0 && t.kind === "chip" && t.x > x - 4 && t.x - x < 46) {
          const k = Math.min(1, dt * 9);
          t.x += (x + 2 - t.x) * k;
          t.y += (y + 2 - t.y) * k;
        }
      }
      things = things.filter((t) => t.x > -12);

      // Drones que disparan: titilan en rojo un momento y tiran a donde estás en ese instante.
      for (const t of things) {
        if (t.kind !== "drone" || !t.shooter || t.fired || t.x - x > 95 || t.x < x + 24) continue;
        t.charge = (t.charge ?? 0) + dt;
        if (t.charge >= 0.3) {
          t.fired = true;
          const ox = t.x + 5, oy = t.y + DRONE_A.length;
          const tx = x + 5, ty = y + 6; // centro del robot ahora
          shots.push({ x: ox, y: oy, vx: (tx - ox) / SHOT_TIME, vy: (ty - oy) / SHOT_TIME });
          audio.current?.laser();
        }
      }
      for (const b of shots) { b.x += b.vx * dt; b.y += b.vy * dt; }
      shots = shots.filter((b) => b.x > -4 && b.y < ground());

      // Pierde una vida (si no está protegido). Devuelve true si fue game over.
      function hurt() {
        if (grace > 0) return false;
        livesLeft--;
        setLives(livesLeft);
        if (livesLeft <= 0) { gameOver(); return true; }
        grace = HURT_GRACE;
        flash = 0.15;
        audio.current?.hit();
        return false;
      }
      for (const b of shots) {
        if (!hit(x + 2, y + 2, 7, 9, b.x - 1, b.y - 1, 3, 3)) continue;
        b.x = -100;
        if (autopilot <= 0 && hurt()) return;
      }

      // Colisiones con un margen de un píxel, para que sea justo.
      for (const t of things) {
        const hitsBug = t.kind === "bug" && hit(x + 2, y + 2, 7, 9, t.x + 1, t.y + 1, 6, 5);
        const hitsBig = t.kind === "big" && hit(x + 2, y + 2, 7, 9, t.x + 1, t.y + 1, 12, BIG_BUG.length - 1);
        const hitsDrone = t.kind === "drone" && hit(x + 2, y + 2, 7, 9, t.x + 1, t.y + 2, 9, DRONE_A.length - 2);
        if (hitsBug || hitsBig || hitsDrone) {
          t.x = -100;
          if (autopilot > 0) {
            // Con el superpoder el robot es invencible y rompe lo que toca (suma puntos).
            chips++;
            audio.current?.chip();
          } else if (hurt()) return;
        }
        if (t.kind === "life" && hit(x + 1, y, 9, 11, t.x, t.y, 7, 6)) {
          livesLeft = Math.min(MAX_LIVES, livesLeft + 1);
          setLives(livesLeft);
          audio.current?.powerUp();
          t.x = -100;
        }
        if (t.kind === "ai" && hit(x + 1, y, 9, 11, t.x, t.y, 7, 7)) {
          autopilot = AUTOPILOT;
          showBanner("¡SUPERPODER IA!", `Invencible y en piloto automático por ${AUTOPILOT} segundos`, "cyan", 1600);
          audio.current?.powerUp();
          t.x = -100;
        }
        if (t.kind === "chip" && hit(x + 1, y, 9, 11, t.x, t.y, 7, 7)) {
          chips++;
          audio.current?.chip();
          t.x = -100;
        }
      }
      const s = total();
      if (s !== shownScore) setScore((shownScore = s)); // re-render solo si cambió el puntaje
      const nextLvl = levelFor(s);
      if (nextLvl > lvl) {
        lvl = nextLvl;
        setLevel(lvl);
        showBanner(`¡Ascendiste a ${LEVELS[lvl].name}!`, LEVELS[lvl].tip, "amber", 2400);
        audio.current?.powerUp();
      }
    };

    // Cielo: la luna cruza muy lento; cada tanto, un meteorito o un objeto que pasa.
    let moonX = W * 0.65;
    let meteors: Meteor[] = [];
    let skyObject: SkyObject | null = null;
    let nextMeteor = 2 + Math.random() * 3;
    let nextObject = 4 + Math.random() * 4;
    const skyBottom = () => ground() - 30;

    const updateSky = (dt: number) => {
      moonX -= dt * 1.6;
      if (moonX < -12) moonX = W + 4;

      nextMeteor -= dt;
      if (nextMeteor <= 0) {
        meteors.push({ x: W * (0.4 + Math.random() * 0.7), y: Math.random() * skyBottom() * 0.4, life: 1 });
        nextMeteor = 3 + Math.random() * 5;
      }
      for (const m of meteors) { m.x -= 70 * dt; m.y += 32 * dt; m.life -= dt * 0.9; }
      meteors = meteors.filter((m) => m.life > 0);

      if (skyObject) {
        skyObject.x += skyObject.vx * dt;
        skyObject.y += skyObject.vy * dt;
        if (skyObject.x < -16 || skyObject.x > W + 16 || skyObject.y < -14) skyObject = null;
      } else if ((nextObject -= dt) <= 0) {
        const roll = Math.random();
        const top = skyBottom();
        skyObject =
          roll < 0.4 ? { kind: "satellite", x: -10, y: 6 + Math.random() * top * 0.4, vx: 9, vy: 0 }
          : roll < 0.75 ? { kind: "rocket", x: 10 + Math.random() * (W - 30), y: top, vx: 3, vy: -14 }
          : { kind: "car", x: W + 12, y: 8 + Math.random() * top * 0.4, vx: -7, vy: 0 };
        nextObject = 5 + Math.random() * 6;
      }
    };

    const drawSky = () => {
      ctx.globalAlpha = 0.55;
      drawSprite(ctx, MOON, moonX, Math.round(H * 0.1));
      if (skyObject) {
        const { kind, x: sx, y: sy } = skyObject;
        if (kind === "satellite") {
          drawSprite(ctx, SATELLITE, sx, sy);
          if (Math.floor(frame / 20) % 2) { ctx.fillStyle = "#f43f5e"; ctx.fillRect(Math.round(sx) + 4, Math.round(sy) - 1, 1, 1); }
        } else if (kind === "rocket") {
          drawSprite(ctx, Math.floor(frame / 5) % 2 ? ROCKET_A : ROCKET_B, sx, sy);
        } else {
          drawSprite(ctx, CAR, sx, sy + Math.sin(frame / 25) * 1.5);
        }
      }
      ctx.globalAlpha = 0.85;
      for (const m of meteors) {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i === 0 ? "#ffffff" : `rgba(103,232,249,${(1 - i / 6) * m.life})`;
          ctx.fillRect(Math.round(m.x + i * 2), Math.round(m.y - i), 1, 1);
        }
      }
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, W, H);
      // Estrellas con un poco de paralaje
      for (const s of stars) {
        const sx = ((s.x - dist * 0.08 * s.s) % W + W) % W;
        ctx.fillStyle = s.s === 2 ? "#3b82f6" : "#27272a";
        ctx.fillRect(Math.round(sx), Math.round(s.y * (H - 30)), 1, 1);
      }
      drawSky();
      // Piso: pista de circuito
      const g = ground();
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(0, g, W, 1);
      ctx.fillStyle = "#172554";
      for (let i = -((dist | 0) % 12); i < W; i += 12) {
        ctx.fillRect(i, g + 4, 6, 1);
        ctx.fillRect(i + 3, g + 9, 1, 1);
      }
      for (const t of things) {
        if ((t.kind === "ai" || t.kind === "life") && Math.floor(frame / 8) % 2) continue; // titilan
        const sprite =
          t.kind === "bug" ? BUG
          : t.kind === "big" ? BIG_BUG
          : t.kind === "drone" ? (Math.floor(frame / 3) % 2 ? DRONE_A : DRONE_B)
          : t.kind === "ai" ? AI_CHIP
          : t.kind === "life" ? HEART
          : CHIP;
        drawSprite(ctx, sprite, t.x, t.y);
        // Drone cargando el disparo: ojo rojo que titila
        if (t.kind === "drone" && t.charge && !t.fired && Math.floor(frame / 3) % 2 === 0) {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(Math.round(t.x) + 3, Math.round(t.y) + 3, 5, 3);
        }
      }
      // Con autopiloto, un halo cian alrededor del robot
      if (autopilot > 0) {
        ctx.fillStyle = "rgba(34,211,238,0.18)";
        ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 14, 15);
      }
      const legs = state === "playing" && onGround && Math.floor(frame / 6) % 2 === 1;
      const blink = grace > 0 && Math.floor(frame / 4) % 2 === 0; // titila en el segundo extra
      if (!blink) drawSprite(ctx, legs ? ROBOT_B : ROBOT_A, x, y);
      // Disparos: bola roja con estela
      for (const b of shots) {
        ctx.fillStyle = "rgba(248,113,113,0.45)";
        ctx.fillRect(Math.round(b.x - b.vx * 0.03) - 1, Math.round(b.y - b.vy * 0.03) - 1, 2, 2);
        ctx.fillStyle = "#fecaca";
        ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 2, 2);
      }
      // Destello rojo al perder una vida
      if (flash > 0) {
        ctx.fillStyle = "rgba(239,68,68,0.25)";
        ctx.fillRect(0, 0, W, H);
      }
    };

    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      frame++;
      update(dt);
      updateSky(dt);
      // Si cambió el tamaño (al agrandar o achicar), el robot y los bugs siguen pegados al piso.
      if (onGround) y = ground() - ROBOT_A.length;
      for (const t of things) {
        if (t.kind === "bug") t.y = ground() - BUG.length;
        if (t.kind === "big") t.y = ground() - BIG_BUG.length;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // Pausa al cambiar de pestaña (no gasta batería) y retoma sin saltos de tiempo.
    const onVisibility = () => {
      if (document.hidden) { cancelAnimationFrame(raf); audio.current?.suspend(); }
      else { last = performance.now(); raf = requestAnimationFrame(loop); audio.current?.resume(); }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return fsRef.current ? setFs(false) : onClose();
      if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey) return setFs((v) => !v);
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault(); // que la barra espaciadora no baje la página
        if (!e.repeat) jump(); // mantener apretado = salto alto, no saltos en cadena
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") release.current();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      cancelAnimationFrame(raf);
      audio.current?.close();
      audio.current = null;
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.clearTimeout(bannerTimer);
    };
  }, [onClose]);

  return (
    <div ref={slot} className="absolute inset-0">
      {createPortal(
        <div
          className={
            fs
              ? "fixed inset-0 z-[100] flex items-center justify-center bg-zinc-950/80 backdrop-blur-sm p-3 sm:p-8"
              : "absolute inset-0"
          }
          onPointerDown={(e) => { if (e.target === e.currentTarget) setFs(false); }}
        >
    <div
      ref={wrap}
      className={`${
        fs
          ? "relative w-full max-w-5xl h-full max-h-[720px] rounded-2xl overflow-hidden border border-cyan-400/30 bg-zinc-950 shadow-2xl"
          : "absolute inset-0"
      } select-none touch-manipulation font-mono`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        e.preventDefault();
        input.current();
      }}
      onPointerUp={() => release.current()}
      onPointerCancel={() => release.current()}
      onPointerLeave={() => release.current()}
      role="application"
      aria-label="Juego Robot Runner. Saltá con espacio, flecha arriba o tocando la pantalla. F para agrandar, Escape para salir."
    >
      <canvas ref={canvas} className="w-full h-full [image-rendering:pixelated]" />

      {/* HUD: a la izquierda, lejos de los botones */}
      <div className="absolute top-3 left-3 flex flex-col gap-1.5 font-mono pointer-events-none">
        <span className="text-cyan-300 text-base sm:text-lg font-bold tracking-widest leading-none">
          {String(score).padStart(4, "0")}
        </span>
        <span className="flex items-center gap-2.5">
          <span className="text-lg sm:text-xl leading-none tracking-wide" aria-label={`${lives} vidas`}>
            {Array.from({ length: MAX_LIVES }, (_, i) => (
              <span key={i} className={i < lives ? "text-rose-400" : "text-zinc-700"}>♥</span>
            ))}
          </span>
          <span className="text-amber-300 text-xs sm:text-sm font-bold uppercase tracking-widest">{LEVELS[level].name}</span>
        </span>
        {tokens > 0 && (
          <span className="flex items-center gap-2 text-cyan-200 text-xs sm:text-sm font-bold tracking-widest">
            IA
            <span className="flex gap-0.5" aria-label={`Superpoder: ${tokens * 10}%`}>
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className={`w-2 h-4 rounded-[1px] ${i >= tokens ? "bg-zinc-700" : tokens <= 3 ? "bg-red-500 animate-pulse" : "bg-cyan-300"}`}
                />
              ))}
            </span>
          </span>
        )}
      </div>
      {/* Avisos grandes en el centro, donde está la mirada */}
      {banner && phase === "playing" && (
        <div className="absolute inset-x-0 top-[30%] flex justify-center px-3 pointer-events-none">
          <p
            key={banner.id}
            role="status"
            className={`fade-up rounded-2xl bg-zinc-950 border-2 px-5 py-4 text-center font-bold leading-tight ${TONES[banner.tone]}`}
          >
            <span className="block text-xl sm:text-2xl">{banner.title}</span>
            {banner.sub && (
              <span className="block mt-1 text-sm sm:text-base font-medium text-zinc-200">{banner.sub}</span>
            )}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={() => setFs((v) => !v)}
        aria-label={fs ? "Achicar el juego" : "Agrandar el juego"}
        aria-pressed={fs}
        className="absolute top-2 right-20 w-8 h-8 rounded-lg bg-zinc-900/80 border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          {fs ? (
            <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
          ) : (
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          )}
        </svg>
      </button>
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? "Activar el sonido" : "Silenciar"}
        aria-pressed={muted}
        className="absolute top-2 right-11 w-8 h-8 rounded-lg bg-zinc-900/80 border border-white/10 text-zinc-300 hover:text-white text-sm"
      >
        {muted ? "🔇" : "🔊"}
      </button>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar el juego"
        className="absolute top-2 right-2 w-8 h-8 rounded-lg bg-zinc-900/80 border border-white/10 text-zinc-300 hover:text-white text-sm"
      >
        ✕
      </button>

      {phase !== "playing" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6 pointer-events-none">
          <p className="text-cyan-300 text-sm tracking-[0.3em]">
            {phase === "ready" ? "MODO DESARROLLADOR" : "GAME OVER"}
          </p>
          <p className="text-zinc-100 text-lg font-bold">
            {phase === "ready" ? "Robot Runner" : `${score} puntos`}
          </p>
          {phase === "over" && (
            <p className="text-amber-300 text-sm">Llegaste a {LEVELS[level].name}</p>
          )}
          {best > 0 && <p className="text-zinc-500 text-xs tracking-widest">RÉCORD {best}</p>}
          <p className="text-zinc-400 text-xs leading-relaxed whitespace-pre-line">
            {phase === "ready"
              ? "Saltá los bugs y juntá chips. Tenés 3 vidas.\nToque corto: saltito · Mantené: salto alto.\nEl chip de IA titila: te da un superpoder.\nEspacio, ↑ o tocá para jugar."
              : score >= best && score > 0
                ? "¡Nuevo récord! Tocá para reintentar."
                : "Tocá o apretá espacio para reintentar."}
          </p>
        </div>
      )}
    </div>,
        </div>,
        host,
      )}
    </div>
  );
}
