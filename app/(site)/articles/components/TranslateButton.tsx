"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "Leer en inglés" con el traductor que trae el navegador (Translator API de
 * Chrome). Traduce en la compu del lector: gratis, sin claves y sin mandar el
 * texto a ningún servidor. Si el navegador no lo soporta, el botón no aparece.
 *
 * Traduce los nodos de texto de los elementos marcados con `data-translate`,
 * así se conservan los links, negritas y el código queda sin tocar.
 */

type Availability = "unavailable" | "downloadable" | "downloading" | "available";

interface TranslatorInstance {
  translate(text: string): Promise<string>;
  destroy?(): void;
}

interface TranslatorStatic {
  availability(opts: { sourceLanguage: string; targetLanguage: string }): Promise<Availability>;
  create(opts: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: EventTarget) => void;
  }): Promise<TranslatorInstance>;
}

type Status = "idle" | "downloading" | "translating" | "translated" | "error";

const SOURCE = "es";
const TARGET = "en";
const SKIP = "pre, code, kbd, samp, script, style, svg, [data-no-translate]";
const PARALLEL = 4;

function getTranslator(): TranslatorStatic | null {
  if (typeof self === "undefined") return null;
  return ((self as unknown as { Translator?: TranslatorStatic }).Translator) ?? null;
}

function collectTextNodes(): Text[] {
  const nodes: Text[] = [];
  document.querySelectorAll<HTMLElement>("[data-translate]").forEach((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !/\p{L}/u.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (node.parentElement?.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  });
  return nodes;
}

export default function TranslateButton() {
  const [supported, setSupported] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState(0);
  const originals = useRef(new Map<Text, string>());
  const cache = useRef(new Map<Text, string>());

  useEffect(() => {
    const T = getTranslator();
    if (!T) return;
    T.availability({ sourceLanguage: SOURCE, targetLanguage: TARGET })
      .then((a) => setSupported(a !== "unavailable"))
      .catch(() => setSupported(false));
  }, []);

  function setLang(lang: string) {
    document.querySelectorAll<HTMLElement>("[data-translate]").forEach((el) => {
      el.lang = lang;
    });
  }

  function restore() {
    originals.current.forEach((text, node) => {
      node.nodeValue = text;
    });
    setLang(SOURCE);
    setStatus("idle");
  }

  async function translate() {
    // Ya se tradujo antes: se vuelve a aplicar sin pedir nada al traductor.
    if (cache.current.size > 0) {
      cache.current.forEach((text, node) => {
        node.nodeValue = text;
      });
      setLang(TARGET);
      setStatus("translated");
      return;
    }

    const T = getTranslator();
    if (!T) return;

    try {
      setStatus("downloading");
      setProgress(0);
      const translator = await T.create({
        sourceLanguage: SOURCE,
        targetLanguage: TARGET,
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => {
            setProgress(Math.round(((e as ProgressEvent).loaded ?? 0) * 100));
          });
        },
      });

      setStatus("translating");
      setProgress(0);
      const nodes = collectTextNodes();
      let done = 0;

      for (let i = 0; i < nodes.length; i += PARALLEL) {
        await Promise.all(
          nodes.slice(i, i + PARALLEL).map(async (node) => {
            const original = node.nodeValue ?? "";
            // Conserva los espacios de los bordes (separan links y negritas del resto).
            const lead = original.match(/^\s*/)?.[0] ?? "";
            const trail = original.match(/\s*$/)?.[0] ?? "";
            const translated = await translator.translate(original.trim());
            originals.current.set(node, original);
            const result = lead + translated + trail;
            cache.current.set(node, result);
            node.nodeValue = result;
          }),
        );
        done = Math.min(nodes.length, i + PARALLEL);
        setProgress(Math.round((done / nodes.length) * 100));
      }

      translator.destroy?.();
      setLang(TARGET);
      setStatus("translated");
    } catch {
      // Si falla a mitad de camino, se deja el artículo como estaba.
      restore();
      cache.current.clear();
      setStatus("error");
    }
  }

  if (!supported) return null;

  const busy = status === "downloading" || status === "translating";
  const label =
    status === "downloading"
      ? `Preparando traductor${progress ? ` ${progress}%` : "…"}`
      : status === "translating"
        ? `Traduciendo ${progress}%`
        : status === "translated"
          ? "Ver original en español"
          : status === "error"
            ? "No se pudo traducir. Reintentar"
            : "Read in English";

  return (
    <button
      type="button"
      onClick={status === "translated" ? restore : translate}
      disabled={busy}
      data-no-translate
      aria-live="polite"
      className="group inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500 hover:text-cyan-300 disabled:cursor-wait disabled:hover:text-zinc-500 transition-colors duration-200"
    >
      <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden className={busy ? "animate-spin" : ""}>
        {busy ? (
          <path strokeLinecap="round" d="M12 3a9 9 0 1 0 9 9" />
        ) : (
          <path strokeLinecap="round" strokeLinejoin="round" d="m10.5 21 5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 0 1 6-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 0 1-3.827-5.802" />
        )}
      </svg>
      {label}
    </button>
  );
}
