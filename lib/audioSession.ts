/**
 * En iPhone, el interruptor de silencio (o el botón de acción) silencia el audio
 * generado por código (Web Audio) y la voz del navegador, aunque el volumen esté alto.
 * Declarar la sesión de audio como "playback" hace que la página suene como un
 * reproductor de música: se escucha aunque el teléfono esté en silencio.
 * API de Safari 16.4+; en el resto de los navegadores no hace nada.
 */
export function playEvenInSilentMode() {
  if (typeof navigator === "undefined") return;
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) {
    try {
      session.type = "playback";
    } catch {}
  }
}
