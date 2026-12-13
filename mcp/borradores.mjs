#!/usr/bin/env node
/**
 * Servidor MCP local para escribir artículos de francobalich.com desde Claude.
 *
 * Solo crea y edita BORRADORES a través de la API de agentes (/agent/drafts):
 * publicar o borrar sigue siendo exclusivo del admin.
 *
 * Variables de entorno:
 *   FB_AGENT_KEY  clave de agente (fbk_…), creada en /panel. Nunca va al repo.
 *   FB_SITE_URL   opcional, por defecto https://francobalich.com (para probar: http://localhost:4135)
 *
 * Ver docs/MCP.md para instalarlo en Claude Code o Claude Desktop.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";

const KEY = process.env.FB_AGENT_KEY ?? "";
const SITE = (process.env.FB_SITE_URL ?? "https://francobalich.com").replace(/\/+$/, "");

// Mismos valores que lib/articleTypes.ts (la API los vuelve a validar).
const TYPES = ["tutorial", "news", "opinion", "event", "announcement"];

const MARKDOWN_GUIDE = [
  "Markdown del cuerpo del artículo (sin el título: el título va aparte).",
  "Usá ## y ### para las secciones (nunca #, que es el título).",
  "Bloques de código con ``` y el lenguaje: ts, tsx, js, jsx, python, sh, sql, json, html, css, yaml, md, rust, go.",
  "Admite negrita, itálica, `código en línea`, listas, citas (>) y links. Las imágenes se agregan después desde el admin.",
].join(" ");

/** Llama a la API de agentes y devuelve el JSON, o lanza un error con el mensaje del servidor. */
async function api(path, init = {}) {
  if (!KEY) throw new Error("Falta la variable de entorno FB_AGENT_KEY (creá una clave en /panel).");
  const res = await fetch(`${SITE}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", ...init.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Error ${res.status} de ${SITE}`);
  return body;
}

const ok = (data, text) => ({ content: [{ type: "text", text: `${text}\n\n${JSON.stringify(data, null, 2)}` }] });
const fail = (e) => ({ isError: true, content: [{ type: "text", text: `No se pudo: ${e.message}` }] });

const server = new McpServer({ name: "francobalich-borradores", version: "1.0.0" });

server.registerTool(
  "listar_borradores",
  {
    title: "Listar borradores",
    description: "Lista los artículos creados por agentes en francobalich.com (id, título, slug, estado y link al admin).",
    annotations: { readOnlyHint: true },
  },
  async () => {
    try {
      const data = await api("/agent/drafts");
      return ok(data, `${data.drafts.length} borrador(es) creados por agentes.`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "crear_borrador",
  {
    title: "Crear borrador",
    description:
      "Crea un artículo en francobalich.com como BORRADOR (nunca lo publica). " +
      "Devuelve el link al admin, donde Franco lo revisa, agrega la portada y lo publica.",
    inputSchema: {
      title: z.string().min(1).max(200).describe("Título del artículo"),
      excerpt: z.string().min(1).max(500).describe("Resumen de 1 o 2 oraciones para listados y redes"),
      markdown: z.string().min(1).max(150_000).describe(MARKDOWN_GUIDE),
      type: z.enum(TYPES).optional().describe("Tipo de artículo"),
      tags: z.array(z.string().min(1).max(40)).max(10).optional().describe("Etiquetas, por ejemplo ['IA', 'Robótica']"),
      slug: z.string().optional().describe("Slug opcional; si no, se arma desde el título"),
    },
    annotations: { destructiveHint: false, idempotentHint: false },
  },
  async (args) => {
    try {
      const data = await api("/agent/drafts", { method: "POST", body: JSON.stringify(args) });
      return ok(data, `Borrador creado. Revisalo y publicalo desde el admin: ${data.editUrl}`);
    } catch (e) {
      return fail(e);
    }
  },
);

server.registerTool(
  "editar_borrador",
  {
    title: "Editar borrador",
    description:
      "Edita un borrador creado por un agente (solo los campos que mandes). " +
      "No puede tocar artículos publicados ni los que creó Franco desde el admin. Si mandás markdown, reemplaza todo el cuerpo.",
    inputSchema: {
      id: z.union([z.string(), z.number()]).describe("id del borrador (lo devuelve crear_borrador o listar_borradores)"),
      title: z.string().min(1).max(200).optional(),
      excerpt: z.string().min(1).max(500).optional(),
      markdown: z.string().min(1).max(150_000).optional().describe(MARKDOWN_GUIDE),
      type: z.enum(TYPES).optional(),
      tags: z.array(z.string().min(1).max(40)).max(10).optional(),
      slug: z.string().optional(),
    },
    annotations: { destructiveHint: false, idempotentHint: true },
  },
  async ({ id, ...fields }) => {
    try {
      const data = await api(`/agent/drafts/${encodeURIComponent(String(id))}`, {
        method: "PATCH",
        body: JSON.stringify(fields),
      });
      return ok(data, `Borrador actualizado: ${data.editUrl}`);
    } catch (e) {
      return fail(e);
    }
  },
);

await server.connect(new StdioServerTransport());
