import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@vm/db/next";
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
  await db?.auth.signOut({ scope: "global" });
  await borrarRecuperacion();
  return NextResponse.redirect(new URL("/ingresar", request.nextUrl.origin), { status: 303 });
}
