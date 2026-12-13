# Escribir artículos con Claude (servidor MCP)

`mcp/borradores.mjs` es un servidor MCP local que le da a Claude tres herramientas:

| Herramienta | Qué hace |
|---|---|
| `crear_borrador` | Crea un artículo desde Markdown, **siempre como borrador** |
| `editar_borrador` | Edita un borrador creado por un agente (solo los campos que se manden) |
| `listar_borradores` | Lista los borradores creados por agentes, con el link al admin |

Por diseño, un agente **no puede publicar ni borrar**, ni tocar artículos que creaste desde el admin o que ya están publicados. Publicar se hace siempre desde el admin, después de revisar.

## 1. Crear la clave

1. Entrá a `https://francobalich.com/panel` → **Publicación con agentes** → **Crear clave**.
2. Copiala: se muestra una sola vez (empieza con `fbk_`). En la base solo queda su hash.
3. Si se filtra, revocala desde el mismo panel y creá otra.

La clave **nunca va al repo**: se guarda en la configuración de Claude de tu compu.

## 2. Agregarlo a Claude Code

Desde la carpeta del repo (`npm install` ya instaló el SDK):

```bash
claude mcp add francobalich-borradores --scope user \
  -e FB_AGENT_KEY=fbk_tu_clave \
  -- node "$(pwd)/mcp/borradores.mjs"
```

Para probar contra el sitio local, sumá `-e FB_SITE_URL=http://localhost:4135`. Ojo: el entorno local usa la base de producción, así que los borradores se crean igual en producción.

## 3. Claude Desktop (opcional)

En `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "francobalich-borradores": {
      "command": "node",
      "args": ["/ruta/al/repo/web-francobalich/mcp/borradores.mjs"],
      "env": { "FB_AGENT_KEY": "fbk_tu_clave" }
    }
  }
}
```

## Cómo escribir el Markdown

- El título va aparte: en el cuerpo, las secciones empiezan en `##`.
- Bloques de código con el lenguaje: ` ```ts `, ` ```sh `, ` ```python `… Se convierten en bloques de código del editor y se ven con resaltado de sintaxis. Un lenguaje desconocido queda como texto plano.
- Las imágenes y la portada se agregan después desde el admin.

## Límites

- Título: 200 caracteres · resumen: 500 · cuerpo: 150.000 · hasta 10 etiquetas.
- Hay un límite de pedidos por minuto por clave.
