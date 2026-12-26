import { NextResponse, type NextRequest } from "next/server";
import { refrescarSesionConUsuario, tieneCookieDeSesion } from "@vm/db/next";
import { esRutaProtegida } from "@vm/validacion";
import { rutaConBarraCorrecta } from "./lib/listados/rutas";
import { politicaContenido } from "./lib/seguridad";

/**
 * Next 16: `proxy` reemplaza a `middleware`. En cada request:
 * 1. Arma la CSP con un nonce nuevo (Next lo aplica a sus scripts).
 * 2. Refresca la sesión de Supabase (cookies HttpOnly) validándola con getUser().
 * 3. Protege el área de la cuenta: sin sesión, a Ingresar (o a "Tu sesión se cerró" si venció).
 * Antes, normaliza la barra final (next.config: skipTrailingSlashRedirect): las secciones con URL
 * amigable (/empleo/…, /notas/…) la llevan y el resto no (PRD §14).
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  const barra = rutaConBarraCorrecta(pathname);
  if (barra) {
    // URL común, no NextURL: NextURL quita la barra final al serializar (trailingSlash: false) y
    // la redirección volvería a la misma ruta.
    const destino = new URL(`${barra}${request.nextUrl.search}`, request.url);
    return NextResponse.redirect(destino, { status: 308 });
  }

  // Si Supabase usa la URL del sitio (redirect no permitido), el link llega como "/?…" o "/&…":
  // se reenvía al callback, que valida todo.
  const params = pathname.startsWith("/&") ? new URLSearchParams(pathname.slice(2)) : searchParams;
  if (params.has("token_hash") && pathname !== "/auth/callback") {
    const destino = new URL("/auth/callback", request.nextUrl.origin);
    for (const k of ["token_hash", "type", "next"]) {
      const v = params.get(k);
      if (v) destino.searchParams.set(k, v);
    }
    return NextResponse.redirect(destino, { status: 303 });
  }

  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const csp = politicaContenido(nonce, {
    desarrollo: process.env.NODE_ENV === "development",
    https: Boolean(process.env.VERCEL),
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    google: process.env.AUTH_GOOGLE === "true",
    recaptcha: true,
  });
  const encabezados = new Headers(request.headers);
  encabezados.set("x-nonce", nonce);
  encabezados.set("Content-Security-Policy", csp);

  const teniaSesion = tieneCookieDeSesion(request.cookies.getAll().map((c) => c.name));
  const { respuesta, usuario } = await refrescarSesionConUsuario(request, encabezados);

  let final: NextResponse = respuesta;
  if (esRutaProtegida(pathname) && !usuario) {
    const destino = new URL(teniaSesion ? "/cuenta/sesion-expirada" : "/cuenta/ingresar", request.nextUrl.origin);
    destino.searchParams.set("next", pathname);
    final = NextResponse.redirect(destino, { status: 307 });
    for (const c of respuesta.cookies.getAll()) final.cookies.set(c);
  }
  final.headers.set("Content-Security-Policy", csp);
  return final;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
      // Los prefetch no necesitan CSP propia ni refresco de sesión.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
