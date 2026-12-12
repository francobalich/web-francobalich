/** Evento que activa el modo desarrollador (el juego del Hero). */
export const DEV_MODE_EVENT = "fb:devmode";

export function unlockDevMode() {
  window.dispatchEvent(new Event(DEV_MODE_EVENT));
}

/** El juego está abierto si el <html> tiene esta marca (la pone HeroPortrait). */
export function isDevModeOn() {
  return document.documentElement.dataset.devmode === "on";
}
