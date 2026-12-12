"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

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

  /** Lee desde la oración `from`; cada oración encadena la siguiente al terminar. */
  const speakFrom = useCallback(function speakFrom(from: number) {
    const synth = window.speechSynthesis;
    synth.cancel();
    if (from >= sentences.length) {
      playingRef.current = false;
      setPlaying(false);
      setIndex(0);
      return;
    }
    const u = new SpeechSynthesisUtterance(sentences[from]);
    u.lang = voiceRef.current?.lang ?? "es-AR";
    if (voiceRef.current) u.voice = voiceRef.current;
    u.rate = speedRef.current;
    u.onend = () => {
      if (!playingRef.current) return;
      setIndex(from + 1);
      speakFrom(from + 1);
    };
    u.onerror = (e) => {
      // "interrupted"/"canceled" son nuestros propios cancel(); cualquier otro error frena la lectura.
      if (e.error !== "interrupted" && e.error !== "canceled") {
        playingRef.current = false;
        setPlaying(false);
      }
    };
    setIndex(from);
    synth.speak(u);
  }, [sentences]);

  const toggle = () => {
    if (playingRef.current) {
      // Se cancela en vez de pausar: pause/resume falla en Chrome para Android.
      playingRef.current = false;
      setPlaying(false);
      window.speechSynthesis.cancel();
    } else {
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

  return (
    <div className="flex items-center gap-4 p-3 pr-4 rounded-2xl glass mb-10">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pausar" : "Escuchar el artículo"}
        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-blue-600 hover:bg-blue-500 text-white transition-colors duration-200"
      >
        {playing ? (
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
          </svg>
        ) : (
          <svg width="16" height="16" fill="currentColor" viewBox="0 0 24 24" aria-hidden className="ml-0.5">
            <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
          </svg>
        )}
      </button>

      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2 mb-1.5">
          <span className="text-sm font-medium text-zinc-200">Escuchar el artículo</span>
          <span className="text-xs text-zinc-500 tabular-nums">
            {index > 0 || playing ? `Quedan ~${remaining} min` : `~${Math.max(1, Math.round(minutes / speed))} min`}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={Math.max(0, total - 1)}
          step={1}
          value={index}
          onChange={seek}
          aria-label="Ir a otra parte del artículo"
          className="w-full h-1 rounded-full appearance-none cursor-pointer accent-blue-500"
          style={{ background: `linear-gradient(to right, #3b82f6 ${pct}%, rgba(255,255,255,0.1) ${pct}%)` }}
        />
      </div>

      <button
        type="button"
        onClick={cycleSpeed}
        aria-label="Cambiar velocidad"
        className="shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-100 border border-white/10 hover:border-white/20 tabular-nums transition-colors duration-200"
      >
        {speed}x
      </button>
    </div>
  );
}
