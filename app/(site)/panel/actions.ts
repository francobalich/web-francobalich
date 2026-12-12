"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/admin";
import { createAgentKey, revokeAgentKey } from "@/lib/agent";

export interface KeyState {
  key?: string;
  error?: string;
}

export async function createKeyAction(_prev: KeyState, form: FormData): Promise<KeyState> {
  if (!(await getAdminUser())) return { error: "Tu sesión expiró. Volvé a iniciar sesión." };
  const name = String(form.get("name") ?? "").trim() || "Claude (MCP local)";
  const { key } = await createAgentKey(name);
  revalidatePath("/panel");
  return { key };
}

export async function revokeKeyAction(form: FormData): Promise<void> {
  if (!(await getAdminUser())) return;
  const id = Number(form.get("id"));
  if (Number.isInteger(id)) await revokeAgentKey(id);
  revalidatePath("/panel");
}
