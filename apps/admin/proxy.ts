import { NextResponse, type NextRequest } from "next/server";
import { refrescarSesionConUsuario, rolBackoffice } from "@vm/db/next";
import { RUTA_DENEGADO, RUTA_INGRESAR, exigenciaDe } from "./lib/rutas";
import { OPCIONES_SESION_BO, puedeEntrar } from "./lib/roles";
import { ENCABEZADO_NOINDEX, ENCABEZADO_SIN_CACHE, politicaContenido } from "./lib/seguridad";

/**
 * Next 16: `proxy` reemplaza a `middleware`. Es la primera barrera del BackOffice y corre en CADA
 * request (páginas, navegaciones del cliente y route handlers); la segunda barrera son
 * `exigirBackoffice()` en el layout, en las páginas y en cada server action.
 *
 * 1. Arma la CSP con un nonce nuevo por request.
 * 2. Refresca la sesión de Supabase (cookies HttpOnly) validándola con getUser().
 * 3. Todo lo que no es una pantalla de ingreso, la sonda de salud o robots pide sesión Y rol de
 *    BackOffice (`public.mi_rol_bo()`, nunca user_metadata):
 *    - sin sesión → pantalla de ingreso (o 401 en /api);
 *    - con sesión sin rol → pantalla de acceso denegado (o 403 en /api);
 *    - si no se puede verificar el rol, se niega (503): nunca se deja pasar por falla.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const exigencia = exigenciaDe(pathname);

  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const csp = politicaContenido(nonce, {
    desarrollo: process.env.NODE_ENV === "development",
    https: Boolean(process.env.VERCEL),
  });
  const encabezados = new Headers(request.headers);
  encabezados.set("x-nonce", nonce);
  encabezados.set("Content-Security-Policy", csp);

  const { respuesta, usuario, db } = await refrescarSesionConUsuario(request, encabezados, OPCIONES_SESION_BO);

  const terminar = (final: NextResponse): NextResponse => {
    // Las cookies renovadas de la sesión viajan también en las redirecciones y los rechazos.
    if (final !== respuesta) for (const c of respuesta.cookies.getAll()) final.cookies.set(c);
    final.headers.set("Content-Security-Policy", csp);
    final.headers.set(ENCABEZADO_NOINDEX.key, ENCABEZADO_NOINDEX.value);
    final.headers.set(ENCABEZADO_SIN_CACHE.key, ENCABEZADO_SIN_CACHE.value);
    return final;
  };
  const esApi = pathname.startsWith("/api/");
  const aIngresar = () => {
    if (esApi) return NextResponse.json({ error: "sin_sesion" }, { status: 401 });
    const destino = new URL(RUTA_INGRESAR, request.nextUrl.origin);
    if (request.method === "GET" && pathname !== "/") destino.searchParams.set("next", pathname);
    return NextResponse.redirect(destino, { status: 307 });
  };

  if (exigencia === "ninguna") return terminar(respuesta);

  if (!usuario || !db) return terminar(aIngresar());
  if (exigencia === "sesion") return terminar(respuesta);

  const { rol, error } = await rolBackoffice(db);
  if (error) {
    return terminar(
      esApi
        ? NextResponse.json({ error: "no_verificable" }, { status: 503 })
        : new NextResponse("No pudimos verificar tu acceso. Probá de nuevo en unos segundos.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          }),
    );
  }
  if (!puedeEntrar(rol)) {
    return terminar(
      esApi
        ? NextResponse.json({ error: "sin_permiso" }, { status: 403 })
        : NextResponse.redirect(new URL(RUTA_DENEGADO, request.nextUrl.origin), { status: 307 }),
    );
  }
  return terminar(respuesta);
}

export const config = {
  // Sin excepción para los prefetch: un encabezado de prefetch no puede saltear la barrera. Solo se
  // excluyen los archivos estáticos (assets), que no llevan datos.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
