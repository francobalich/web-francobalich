"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { playEvenInSilentMode } from "@/lib/audioSession";

const SPEEDS = [1, 1.25, 1.5, 0.75];
const PREFERRED_LANGS = ["es-AR", "es-US", "es-419", "es-MX", "es-ES"];

/** Corta en oraciones cortas: Chrome corta las lecturas largas a los ~15 segundos. */
function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?…\n]+[.!?…]*|\n+/g) ?? [text];
  const out: string[] = [];
  for (const raw of parts) {
    const s = raw.trim();
    if (!s) continue;
    if (s.length <= 220) {
      out.push(s);
      continue;
    }
    // Oración muy larga: se corta por comas o espacios.
    let rest = s;
    while (rest.length > 220) {
      const cut = Math.max(rest.lastIndexOf(", ", 220), rest.lastIndexOf(" ", 220));
      const at = cut > 80 ? cut + 1 : 220;
      out.push(rest.slice(0, at).trim());
      rest = rest.slice(at);
    }
    if (rest.trim()) out.push(rest.trim());
  }
  return out;
}

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  for (const lang of PREFERRED_LANGS) {
    const matches = voices.filter((v) => v.lang.replace("_", "-") === lang);
    // Entre varias del mismo idioma, se prefieren las de mejor calidad ("Premium", "Enhanced", "Google", "Natural").
    const best = matches.find((v) => /premium|enhanced|natural|google/i.test(v.name)) ?? matches[0];
    if (best) return best;
  }
  return voices.find((v) => v.lang.toLowerCase().startsWith("es")) ?? null;
}

/**
 * "Escuchar el artículo" con la voz del navegador (Web Speech API): gratis y sin servidor.
 * La barra permite saltar entre oraciones y la velocidad se puede cambiar en vivo.
 */
export default function SpeechPlayer({ text, minutes }: { text: string; minutes: number }) {
  const [supported, setSupported] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState(1);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const playingRef = useRef(false);
  const speedRef = useRef(1);
  const genRef = useRef(0);

  const sentences = useMemo(() => splitSentences(text), [text]);
  const total = sentences.length;

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      voiceRef.current = pickVoice(synth.getVoices());
    };
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
    // El soporte solo se puede detectar en el navegador, después de montar.
    setSupported(true);
    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
      synth.cancel();
    };
  }, []);

  /**
   * Lee desde la oración `from`; cada oración encadena la siguiente al terminar.
   * Cada lectura lleva un número: así los eventos de una lectura cancelada se ignoran
   * (Safari dispara `onend`, no `onerror`, al cancelar, y eso pisaba la lectura nueva).
   */
  const speakFrom = useCallback(function speakFrom(from: number) {
    const synth = window.speechSynthesis;
    const gen = ++genRef.current;
    const busy = synth.speaking || synth.pending;
    if (busy) synth.cancel();
    if (from >= sentences.length) {
      playingRef.current = false;
      setPlaying(false);
      setIndex(0);
      return;
    }
    // En iOS las voces pueden llegar tarde y sin el evento "voiceschanged".
    if (!voiceRef.current) voiceRef.current = pickVoice(synth.getVoices());
    const u = new SpeechSynthesisUtterance(sentences[from]);
    u.lang = voiceRef.current?.lang ?? "es-ES";
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = speedRef.current;
    u.onend = () => {
      if (gen !== genRef.current || !playingRef.current) return;
      setIndex(from + 1);
      speakFrom(from + 1);
    };
    u.onerror = (e) => {
      if (gen !== genRef.current) return;
      // "interrupted"/"canceled" son nuestros propios cancel(); cualquier otro error frena la lectura.
      if (e.error !== "interrupted" && e.error !== "canceled") {
        playingRef.current = false;
        setPlaying(false);
      }
    };
    setIndex(from);
    // Safari descarta un speak() que llega justo después de cancel(): se espera un instante.
    // Sin nada que cancelar (el primer toque) se habla en el mismo gesto, que iOS exige.
    if (busy) setTimeout(() => gen === genRef.current && synth.speak(u), 80);
    else synth.speak(u);
  }, [sentences]);

  const toggle = () => {
    if (playingRef.current) {
      // Se cancela en vez de pausar: pause/resume falla en Chrome para Android.
      playingRef.current = false;
      setPlaying(false);
      genRef.current++;
      window.speechSynthesis.cancel();
    } else {
      playEvenInSilentMode();
      playingRef.current = true;
      setPlaying(true);
      speakFrom(index);
    }
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    speedRef.current = next;
    setSpeed(next);
    if (playingRef.current) speakFrom(index); // aplica la velocidad desde la oración actual
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const to = Number(e.target.value);
    setIndex(to);
    if (playingRef.current) speakFrom(to);
  };

  if (!supported || total === 0) return null;

  const pct = total > 1 ? (index / (total - 1)) * 100 : 0;
  const remaining = Math.max(1, Math.round((minutes * (total - index)) / total / speed));

  const label = index > 0 || playing ? `Quedan ${remaining} min` : `${Math.max(1, Math.round(minutes / speed))} min`;

  return (
    <div
      className={`group/player mb-8 transition-colors duration-300 ${
        playing ? "sticky top-16 z-30 -mx-4 px-4 pt-3 pb-2 bg-zinc-950/80 backdrop-blur-md" : ""
      }`}
    >
      {/* Línea de progreso finita; el punto aparece al pasar el mouse */}
      <input
        type="range"
        min={0}
        max={Math.max(0, total - 1)}
        step={1}
        value={index}
        onChange={seek}
        aria-label="Ir a otra parte del artículo"
        className="range-hairline block w-full cursor-pointer"
        style={{
          background: `linear-gradient(to right, #3b82f6, #22d3ee ${pct}%, rgba(255,255,255,0.08) ${pct}%)`,
        }}
      />
      <div className="flex items-center gap-3 mt-2.5">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pausar" : "Escuchar el artículo"}
          className={`relative w-8 h-8 shrink-0 flex items-center justify-center rounded-full border text-blue-300 transition-all duration-300 ${
            playing
              ? "border-cyan-400/60 shadow-[0_0_16px_-2px_rgba(34,211,238,0.55)]"
              : "border-blue-400/40 hover:border-cyan-400/60 hover:shadow-[0_0_14px_-4px_rgba(34,211,238,0.5)]"
          }`}
        >
          {playing ? (
            <svg width="11" height="11" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
            </svg>
          ) : (
            <svg width="11" height="11" fill="currentColor" viewBox="0 0 24 24" aria-hidden className="ml-0.5">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
            </svg>
          )}
        </button>

        {/* Onda: se anima mientras lee */}
        <span className="flex items-end gap-[2px] h-3" aria-hidden>
          {[0, 1, 2, 3, 4].map((b) => (
            <span
              key={b}
              className={`w-[2px] rounded-full bg-gradient-to-t from-blue-500 to-cyan-300 ${playing ? "eq-bar" : ""}`}
              style={{ height: playing ? undefined : `${[40, 70, 100, 60, 35][b]}%`, animationDelay: `${b * 0.12}s`, opacity: playing ? 1 : 0.45 }}
            />
          ))}
        </span>

        <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
          Escuchar
          <span className="text-zinc-600"> · </span>
          <span className="tabular-nums text-zinc-500">{label}</span>
        </span>

        <button
          type="button"
          onClick={cycleSpeed}
          aria-label="Cambiar velocidad"
          className="ml-auto text-[11px] font-medium tabular-nums tracking-wider text-zinc-500 hover:text-cyan-300 transition-colors duration-200"
        >
          {speed}×
        </button>
      </div>

    </div>
  );
}
