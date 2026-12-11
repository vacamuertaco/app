import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@vm/db/next";
import { COOKIE_ACTIVIDAD } from "@/lib/actividad";
import { borrarRecuperacion } from "@/lib/cookies";
import { origenPropio } from "@/lib/origen";
import { OPCIONES_SESION_BO } from "@/lib/roles";

/**
 * Cierra la sesión: la invalida en Supabase Auth en todos los dispositivos (signOut global revoca
 * los refresh tokens) y borra las cookies. Solo POST: un GET no debe poder desloguear (CSRF por
 * enlace), y el POST de otro sitio se rechaza.
 */
export async function POST(request: NextRequest) {
  if (!origenPropio(request)) return new NextResponse(null, { status: 403 });
  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (db) {
    try {
      const { error } = await db.auth.signOut({ scope: "global" });
      if (error) throw error;
    } catch {
      // Si Auth no pudo revocar los tokens, igual se borran las cookies de este navegador: la
      // persona no queda trabada en una pantalla de error. Sin mostrar el detalle ni la sesión.
      console.error("[bo] No se pudo revocar la sesión en Auth al salir.");
      try {
        await db.auth.signOut({ scope: "local" });
      } catch {
        /* sin más recursos: el redirect de abajo igual vuelve al ingreso */
      }
    }
  }
  await borrarRecuperacion();
  const respuesta = NextResponse.redirect(new URL("/bo/ingresar", request.nextUrl.origin), { status: 303 });
  respuesta.cookies.set(COOKIE_ACTIVIDAD, "", { path: "/", maxAge: 0 });
  return respuesta;
}
