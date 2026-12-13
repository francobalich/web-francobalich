"use client";

import { useEffect, useRef, useState } from "react";
import { playEvenInSilentMode } from "@/lib/audioSession";

const SPEEDS = [1, 1.25, 1.5, 0.75];

function fmt(s: number) {
  if (!Number.isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

/** Reproductor "Escuchar el artículo": play/pausa, barra de progreso y velocidad. */
export default function AudioPlayer({ src, durationSeconds }: { src: string; durationSeconds: number | null }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationSeconds ?? 0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime = () => setCurrent(a.currentTime);
    const onMeta = () => Number.isFinite(a.duration) && setDuration(a.duration);
    const onEnd = () => setPlaying(false);
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("loadedmetadata", onMeta);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("loadedmetadata", onMeta);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  const toggle = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      playEvenInSilentMode();
      await a.play().catch(() => {});
      setPlaying(!a.paused);
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const t = Number(e.target.value);
    if (audioRef.current) audioRef.current.currentTime = t;
    setCurrent(t);
  };

  const pct = duration ? (current / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-4 p-3 pr-4 rounded-2xl glass mb-10">
      <audio ref={audioRef} src={src} preload="metadata" />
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
            {current > 0 ? `${fmt(current)} / ` : ""}
            {fmt(duration)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={1}
          value={current}
          onChange={seek}
          aria-label="Posición del audio"
          className="w-full h-1 rounded-full appearance-none cursor-pointer bg-white/10 accent-blue-500"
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
