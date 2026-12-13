import { BlocksFeature, CodeBlock, lexicalEditor, type FeatureProviderServer } from "@payloadcms/richtext-lexical";

/**
 * Editor de los artículos: el de Payload por defecto + bloques de código.
 * Las claves de los lenguajes son las del editor del admin (Monaco); `shikiLang`
 * las traduce a los nombres que usa el resaltado de la web (lib/highlight.ts).
 */
export const CODE_LANGUAGES = {
  typescript: "TypeScript",
  tsx: "TSX",
  javascript: "JavaScript",
  jsx: "JSX",
  python: "Python",
  shell: "Terminal (bash)",
  sql: "SQL",
  json: "JSON",
  html: "HTML",
  css: "CSS",
  yaml: "YAML",
  markdown: "Markdown",
  rust: "Rust",
  go: "Go",
  plaintext: "Texto plano",
} as const;

export type CodeLanguage = keyof typeof CODE_LANGUAGES;

// Separadas del editor para poder convertir Markdown con las mismas features
// (editorConfigFactory.fromFeatures en lib/agentDrafts.ts).
export const postEditorFeatures = ({ defaultFeatures }: { defaultFeatures: FeatureProviderServer[] }) => [
  ...defaultFeatures,
  BlocksFeature({ blocks: [CodeBlock({ languages: { ...CODE_LANGUAGES }, defaultLanguage: "typescript" })] }),
];

export const postEditor = lexicalEditor({ features: postEditorFeatures });

/** Nombre del lenguaje para shiki. */
export function shikiLang(lang: string | undefined): string {
  if (lang === "shell") return "bash";
  if (!lang || lang === "plaintext") return "text";
  return lang;
}

// Alias habituales en Markdown (```ts, ```sh…) → lenguaje del editor.
const ALIASES: Record<string, CodeLanguage> = {
  ts: "typescript", typescript: "typescript", tsx: "tsx",
  js: "javascript", javascript: "javascript", mjs: "javascript", cjs: "javascript", jsx: "jsx",
  py: "python", python: "python",
  sh: "shell", bash: "shell", zsh: "shell", shell: "shell", console: "shell", terminal: "shell",
  sql: "sql", json: "json", html: "html", css: "css",
  yml: "yaml", yaml: "yaml", md: "markdown", markdown: "markdown",
  rs: "rust", rust: "rust", go: "go", golang: "go",
  text: "plaintext", txt: "plaintext", plain: "plaintext", plaintext: "plaintext",
};

/**
 * Normaliza el lenguaje de cada bloque ``` de apertura para que coincida con las
 * opciones del editor (un lenguaje desconocido queda como texto plano).
 * Las líneas de cierre no se tocan.
 */
export function normalizeCodeFences(markdown: string): string {
  let inFence = false;
  return markdown
    .split("\n")
    .map((line) => {
      const m = line.match(/^([ \t]*)```\s*([^\s`]*)\s*$/);
      if (!m) return line;
      if (inFence) {
        inFence = false;
        return line;
      }
      inFence = true;
      const lang = ALIASES[m[2].toLowerCase()] ?? "plaintext";
      return `${m[1]}\`\`\`${lang}`;
    })
    .join("\n");
}
