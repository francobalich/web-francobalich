/*
 * Música y efectos de 8 bits generados con Web Audio (sin archivos).
 * Melodía original en La menor (Am · F · C · G), en loop, con un pulso al 25 %
 * para la melodía y una onda triangular para el bajo, como las consolas viejas.
 */

import { playEvenInSilentMode } from "@/lib/audioSession";

const NOTE: Record<string, number> = {};
["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"].forEach((n, i) => {
  for (let o = 1; o <= 7; o++) NOTE[`${n}${o}`] = 440 * Math.pow(2, (i - 9 + (o - 4) * 12) / 12);
});

// [nota, duración en corcheas]; null = silencio. 4 compases de 8 corcheas.
const LEAD: [string | null, number][] = [
  ["A4", 1], ["C5", 1], ["E5", 1], ["A5", 2], ["E5", 1], ["C5", 1], ["E5", 1],
  ["F5", 2], ["E5", 1], ["C5", 1], ["A4", 2], ["C5", 2],
  ["G4", 1], ["C5", 1], ["E5", 1], ["G5", 2], ["E5", 1], ["D5", 1], ["C5", 1],
  ["D5", 2], ["B4", 1], ["G4", 1], ["B4", 2], ["D5", 1], [null, 1],
];
const BASS_ROOTS = ["A2", "F2", "C3", "G2"]; // un acorde por compás, el bajo salta de octava

const EIGHTH = 60 / 150 / 2; // 150 bpm
const LOOP = 32 * EIGHTH;

export class Chiptune {
  private ctx: AudioContext;
  private master: GainNode;
  private pulse: PeriodicWave;
  private timer = 0;
  private nextLoop = 0;
  private playing = false;
  private muted: boolean;

  constructor(muted: boolean) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    playEvenInSilentMode();
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.muted = muted;
    this.master.gain.value = muted ? 0 : 0.07;
    this.master.connect(this.ctx.destination);
    this.pulse = this.makePulse(0.25);
  }

  /** Onda de pulso con ciclo de trabajo `duty` (la "voz" típica de 8 bits). */
  private makePulse(duty: number) {
    const n = 32;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return this.ctx.createPeriodicWave(real, imag);
  }

  private tone(freq: number, start: number, dur: number, type: "pulse" | OscillatorType, vol: number) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (type === "pulse") osc.setPeriodicWave(this.pulse);
    else osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, start);
    g.gain.setValueAtTime(vol, start + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, start + dur * 0.98);
    osc.connect(g).connect(this.master);
    osc.start(start);
    osc.stop(start + dur);
    return osc;
  }

  private scheduleLoop(t0: number) {
    let t = t0;
    for (const [note, len] of LEAD) {
      if (note) this.tone(NOTE[note], t, len * EIGHTH, "pulse", 0.5);
      t += len * EIGHTH;
    }
    BASS_ROOTS.forEach((root, bar) => {
      const low = NOTE[root];
      for (let i = 0; i < 8; i++) {
        this.tone(i % 2 ? low * 2 : low, t0 + (bar * 8 + i) * EIGHTH, EIGHTH, "triangle", 0.9);
      }
    });
  }

  /** Arranca (o retoma) la música. Tiene que llamarse desde un gesto del usuario. */
  start() {
    void this.ctx.resume();
    if (this.playing) return;
    this.playing = true;
    this.nextLoop = this.ctx.currentTime + 0.05;
    const tick = () => {
      // Programa el próximo loop un poco antes de que termine el actual.
      while (this.nextLoop < this.ctx.currentTime + 0.5) {
        this.scheduleLoop(this.nextLoop);
        this.nextLoop += LOOP;
      }
    };
    tick();
    this.timer = window.setInterval(tick, 200);
  }

  /** Corta la música (lo ya programado se silencia con un fade corto). */
  stop() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.timer);
    const now = this.ctx.currentTime;
    const old = this.master;
    old.gain.setTargetAtTime(0, now, 0.03);
    window.setTimeout(() => old.disconnect(), 300);
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.07;
    this.master.connect(this.ctx.destination);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.master.gain.setTargetAtTime(muted ? 0 : 0.07, this.ctx.currentTime, 0.02);
  }

  jump() {
    const t = this.ctx.currentTime;
    const osc = this.tone(330, t, 0.12, "square", 0.35);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.1);
  }

  chip() {
    const t = this.ctx.currentTime;
    this.tone(NOTE.E6, t, 0.06, "pulse", 0.45);
    this.tone(NOTE.A6, t + 0.06, 0.12, "pulse", 0.45);
  }

  /** Arpegio ascendente al agarrar el chip de IA. */
  powerUp() {
    const t = this.ctx.currentTime;
    ["A5", "C#6", "E6", "A6"].forEach((n, i) => this.tone(NOTE[n], t + i * 0.05, 0.08, "pulse", 0.4));
  }

  /** Dos notas que bajan: se terminaron los tokens del superpoder. */
  outOfTokens() {
    const t = this.ctx.currentTime;
    this.tone(NOTE.E6, t, 0.08, "pulse", 0.35);
    this.tone(NOTE.A5, t + 0.09, 0.14, "pulse", 0.35);
  }

  /** Disparo láser de un drone: barrido rápido hacia abajo. */
  laser() {
    const t = this.ctx.currentTime;
    const osc = this.tone(1400, t, 0.12, "square", 0.25);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.11);
  }

  hit() {
    const t = this.ctx.currentTime;
    const osc = this.tone(220, t, 0.35, "sawtooth", 0.4);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.32);
  }

  suspend() {
    void this.ctx.suspend();
  }

  resume() {
    void this.ctx.resume();
  }

  /**
   * Safari en iPhone solo habilita el audio al levantar el dedo (no al apoyarlo).
   * Se llama en cada pointerup/tecla: reanuda el contexto y reproduce un buffer mudo,
   * el truco clásico para destrabar el audio en iOS.
   */
  unlock() {
    if (this.ctx.state === "running") return;
    void this.ctx.resume();
    const src = this.ctx.createBufferSource();
    src.buffer = this.ctx.createBuffer(1, 1, 22050);
    src.connect(this.ctx.destination);
    src.start(0);
  }

  close() {
    clearInterval(this.timer);
    void this.ctx.close();
  }
}
