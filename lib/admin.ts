import { headers } from "next/headers";
import { getPayloadClient } from "@/lib/payload";

/**
 * Usuario logueado en el admin de Payload (cookie de sesión), o null.
 * Todos los usuarios de la colección `users` son administradores del sitio.
 */
export async function getAdminUser(requestHeaders?: Headers) {
  try {
    const payload = await getPayloadClient();
    const { user } = await payload.auth({ headers: requestHeaders ?? (await headers()) });
    return user && user.collection === "users" ? user : null;
  } catch {
    return null;
  }
}
