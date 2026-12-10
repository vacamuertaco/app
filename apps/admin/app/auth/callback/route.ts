import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor, rolBackofficeSinMfa } from "@vm/db/next";
import { COOKIE_ACTIVIDAD, opcionesCookieActividad, valorActividad } from "@/lib/actividad";
import { COOKIE_RECUPERACION, opcionesCookiePropia, valorRecuperacion } from "@/lib/cookies";
import { OPCIONES_SESION_BO, puedeEntrar } from "@/lib/roles";

export const dynamic = "force-dynamic";

/** El link de recuperación dura 1 hora (Supabase usa un único vencimiento para todos los emails). */
const VIGENCIA_RECUPERACION_SEGUNDOS = 60 * 60;

/**
 * Vuelta del link del email de «Olvidé mi contraseña» (`token_hash` + `type=recovery`). No hay otro
 * flujo: ni registro, ni OAuth, ni intercambio de `code`. Siempre termina en /nueva-contrasena, que
 * muestra «Este link venció» si algo no cierra. La persona tiene que seguir teniendo rol (sin mirar
 * el nivel: el link abre una sesión aal1, y para cambiar la contraseña con la verificación en dos
 * pasos activa se pide el código en /nueva-contrasena).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const ir = (ruta: string) => NextResponse.redirect(new URL(ruta, request.nextUrl.origin), { status: 303 });
  const tokenHash = params.get("token_hash");
  if (!tokenHash || params.get("type") !== "recovery") return ir("/bo/ingresar");

  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!db) return ir("/nueva-contrasena");
  const { data, error } = await db.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
  if (error || !data.user) return ir("/nueva-contrasena");

  // Un único vencimiento para todos los emails: la hora del link se controla acá.
  const enviado = data.user.recovery_sent_at ? Date.parse(data.user.recovery_sent_at) : NaN;
  const transcurrido = Math.floor((Date.now() - enviado) / 1000);
  const { rol, error: errorRol } = await rolBackofficeSinMfa(db);
  if (!Number.isFinite(enviado) || transcurrido > VIGENCIA_RECUPERACION_SEGUNDOS || errorRol || !puedeEntrar(rol)) {
    await db.auth.signOut({ scope: "local" });
    return ir("/nueva-contrasena");
  }
  const resto = Math.max(60, VIGENCIA_RECUPERACION_SEGUNDOS - Math.max(0, transcurrido));
  const respuesta = ir("/nueva-contrasena");
  respuesta.cookies.set(COOKIE_RECUPERACION, valorRecuperacion(data.user.id, resto), opcionesCookiePropia(resto));
  // La sesión que abrió el link cuenta como actividad (si no, el proxy la daría por vencida).
  respuesta.cookies.set(COOKIE_ACTIVIDAD, valorActividad(), opcionesCookieActividad());
  return respuesta;
}
