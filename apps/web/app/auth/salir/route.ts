import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@vm/db/next";

/** Cierra la sesión. Solo POST: un GET no debe poder desloguear (CSRF por enlace). */
export async function POST(request: NextRequest) {
  const db = await crearClienteServidor();
  await db?.auth.signOut();
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
