import "server-only";
import { cookies } from "next/headers";
import { firmar, verificar } from "./firma";

/**
 * Cookie propia de la recuperación de contraseña: la pone /auth/callback al validar un link
 * vigente, ligada al usuario. Sin ella, una sesión común no puede cambiar la contraseña por esta
 * vía (para eso está «Cambiar contraseña», que pide la actual). HttpOnly, Secure en producción,
 * SameSite=Lax (el link llega desde el email) y firmada con HMAC.
 */
export const COOKIE_RECUPERACION = "vm_bo_recu";
export const DURACION_RECUPERACION = 60 * 60;

export const opcionesCookiePropia = (segundos: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: segundos,
});

export function valorRecuperacion(uid: string, segundos: number): string {
  return firmar("recuperacion-bo", { uid }, segundos);
}

export async function leerRecuperacion(): Promise<string | null> {
  const d = verificar<{ uid?: unknown }>("recuperacion-bo", (await cookies()).get(COOKIE_RECUPERACION)?.value);
  return d && typeof d.uid === "string" ? d.uid : null;
}

export async function borrarRecuperacion() {
  (await cookies()).delete(COOKIE_RECUPERACION);
}
