import "server-only";
import { cookies } from "next/headers";
import { firmar, verificar } from "./firma";

/**
 * Cookies propias de los flujos de cuenta. HttpOnly, Secure (en producción) y SameSite=Lax, como
 * las de la sesión. Solo guardan datos que el usuario ya conoce (su email) y van firmadas.
 */
const opciones = (segundos: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: segundos,
});

/** Activación pendiente: permite mostrar el email y consultar si ya se activó (24 h, como el link). */
export const COOKIE_PENDIENTE = "vm_pend";
const DURACION_PENDIENTE = 24 * 60 * 60;

export interface Pendiente {
  email: string;
  /** null si no lo conocemos (ingresó con una cuenta sin activar). */
  id: string | null;
}

export async function guardarPendiente(datos: Pendiente) {
  (await cookies()).set(COOKIE_PENDIENTE, firmar("pendiente", { ...datos }, DURACION_PENDIENTE), opciones(DURACION_PENDIENTE));
}

export async function leerPendiente(): Promise<Pendiente | null> {
  const d = verificar<{ email?: unknown; id?: unknown }>("pendiente", (await cookies()).get(COOKIE_PENDIENTE)?.value);
  if (!d || typeof d.email !== "string") return null;
  return { email: d.email, id: typeof d.id === "string" ? d.id : null };
}

export async function borrarPendiente() {
  (await cookies()).delete(COOKIE_PENDIENTE);
}

/**
 * Recuperación en curso: la pone /auth/callback al validar un link de recuperación vigente, ligada
 * al usuario. Sin ella, una sesión común no puede cambiar la contraseña sin la actual.
 */
export const COOKIE_RECUPERACION = "vm_recu";
export const DURACION_RECUPERACION = 60 * 60;

export async function leerRecuperacion(): Promise<string | null> {
  const d = verificar<{ uid?: unknown }>("recuperacion", (await cookies()).get(COOKIE_RECUPERACION)?.value);
  return d && typeof d.uid === "string" ? d.uid : null;
}

export function valorRecuperacion(uid: string, segundos: number): string {
  return firmar("recuperacion", { uid }, segundos);
}

export async function borrarRecuperacion() {
  (await cookies()).delete(COOKIE_RECUPERACION);
}

export { opciones as opcionesCookiePropia };
