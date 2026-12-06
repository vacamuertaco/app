import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@vm/db/next";
import { destinoCallback } from "@vm/validacion";
import { COOKIE_PENDIENTE, COOKIE_RECUPERACION, opcionesCookiePropia, valorRecuperacion } from "@/lib/cuenta/cookies";
import { VIGENCIA_RECUPERACION_SEGUNDOS } from "@/lib/cuenta/config";

export const dynamic = "force-dynamic";

/**
 * Vuelta de los links de Supabase Auth:
 * - token_hash + type (emails de activación y recuperación, sin depender del dispositivo).
 * - code (PKCE: acceso con Google, T36).
 * `next` solo acepta rutas internas de una lista blanca (sin open redirect).
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const ir = (ruta: string) =>
    NextResponse.redirect(new URL(ruta, request.nextUrl.origin), {
      status: 303,
    });
  const tokenHash = params.get("token_hash");
  const tipo = params.get("type");
  const code = params.get("code");
  const destino = destinoCallback(params.get("next"));

  const db = await crearClienteServidor();
  if (!db) return ir("/cuenta/ingresar?aviso=enlace");

  if (tokenHash && tipo === "recovery") {
    const { data, error } = await db.auth.verifyOtp({
      type: "recovery",
      token_hash: tokenHash,
    });
    // Supabase tiene un único vencimiento para todos los emails (24 h, el de la activación): la
    // hora del link de recuperación se controla acá con recovery_sent_at.
    const enviado = data.user?.recovery_sent_at ? Date.parse(data.user.recovery_sent_at) : NaN;
    const transcurrido = Math.floor((Date.now() - enviado) / 1000);
    if (error || !data.user || !Number.isFinite(enviado) || transcurrido > VIGENCIA_RECUPERACION_SEGUNDOS) {
      if (!error) await db.auth.signOut({ scope: "local" });
      return ir("/cuenta/nueva-contrasena");
    }
    const resto = Math.max(60, VIGENCIA_RECUPERACION_SEGUNDOS - Math.max(0, transcurrido));
    const respuesta = ir("/cuenta/nueva-contrasena");
    respuesta.cookies.set(COOKIE_RECUPERACION, valorRecuperacion(data.user.id, resto), opcionesCookiePropia(resto));
    return respuesta;
  }

  if (tokenHash && (tipo === "email" || tipo === "signup")) {
    const { error } = await db.auth.verifyOtp({
      type: "email",
      token_hash: tokenHash,
    });
    if (error) return ir("/cuenta/activar/vencido");
    const respuesta = ir("/cuenta/activada");
    respuesta.cookies.delete(COOKIE_PENDIENTE);
    return respuesta;
  }

  if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return ir(destino);
  }
  return ir("/cuenta/ingresar?aviso=enlace");
}
