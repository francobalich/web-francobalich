"use client";

import { useActionState, useState } from "react";
import { createKeyAction, type KeyState } from "./actions";

export default function KeyCreator() {
  const [state, action, pending] = useActionState<KeyState, FormData>(createKeyAction, {});
  const [copied, setCopied] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <form action={action} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="key-name" className="sr-only">Nombre de la clave</label>
        <input
          id="key-name"
          name="name"
          placeholder="Claude (MCP local)"
          className="flex-1 px-4 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-100 text-base placeholder:text-zinc-500 focus:border-cyan-400/60 outline-none"
        />
        <button
          type="submit"
          disabled={pending}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium transition-colors"
        >
          {pending ? "Creando…" : "Crear clave"}
        </button>
      </form>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      {state.key && (
        <div className="p-4 rounded-xl border border-cyan-400/30 bg-cyan-400/[0.06]">
          <p className="text-sm text-cyan-200 mb-2">
            Copiala ahora: por seguridad no se vuelve a mostrar. Guardala en el llavero o en la config local del MCP, nunca en el repo.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <code className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 text-zinc-100 text-sm break-all">{state.key}</code>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(state.key!).then(() => setCopied(true))}
              className="px-4 py-2 rounded-lg border border-white/10 text-sm text-zinc-300 hover:text-zinc-100 hover:border-white/20"
            >
              {copied ? "¡Copiada!" : "Copiar"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
