import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServidor } from "@vm/db/next";

/** Intercambia el código de Supabase Auth por una sesión (cookies HttpOnly) y redirige. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const siguiente = searchParams.get("next") ?? "/";
  // Solo rutas relativas internas: evita open redirect.
  const destino = siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/";

  if (code) {
    const db = await crearClienteServidor();
    const { error } = (await db?.auth.exchangeCodeForSession(code)) ?? { error: new Error("sin_base") };
    if (!error) return NextResponse.redirect(`${origin}${destino}`);
  }
  return NextResponse.redirect(`${origin}/?auth=error`);
}
