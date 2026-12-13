import { NextResponse, type NextRequest } from "next/server";
import { refrescarSesionConUsuario, rolBackoffice, rolBackofficeSinMfa } from "@vm/db/next";
import { COOKIE_ACTIVIDAD, leerActividad, opcionesCookieActividad, valorActividad } from "./lib/actividad";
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
 * 3. Inactividad: la sesión vence a las 8 h sin actividad (cookie firmada `vm_bo_act`); al vencer se
 *    revoca en Auth, se borran las cookies y se vuelve al ingreso.
 * 4. Todo lo que no es una pantalla de ingreso, la sonda de salud o robots pide sesión Y rol de
 *    BackOffice (`public.mi_rol_bo()`, nunca user_metadata), y esa función solo responde con una
 *    sesión que pasó la verificación en dos pasos (aal2):
 *    - sin sesión, o con la verificación en dos pasos pendiente → pantalla de ingreso (o 401 en /api);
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
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  });
  const encabezados = new Headers(request.headers);
  encabezados.set("x-nonce", nonce);
  encabezados.set("Content-Security-Policy", csp);

  const { respuesta, usuario, db } = await refrescarSesionConUsuario(request, encabezados, OPCIONES_SESION_BO);

  const terminar = (final: NextResponse, copiarCookies = true): NextResponse => {
    // Las cookies renovadas de la sesión viajan también en las redirecciones y los rechazos.
    if (copiarCookies && final !== respuesta) for (const c of respuesta.cookies.getAll()) final.cookies.set(c);
    final.headers.set("Content-Security-Policy", csp);
    final.headers.set(ENCABEZADO_NOINDEX.key, ENCABEZADO_NOINDEX.value);
    final.headers.set(ENCABEZADO_SIN_CACHE.key, ENCABEZADO_SIN_CACHE.value);
    return final;
  };
  const esApi = pathname.startsWith("/api/");
  const aIngresar = (motivo: "sin_sesion" | "mfa_requerida" = "sin_sesion") => {
    if (esApi) return NextResponse.json({ error: motivo }, { status: 401 });
    const destino = new URL(RUTA_INGRESAR, request.nextUrl.origin);
    if (request.method === "GET" && pathname !== "/") destino.searchParams.set("next", pathname);
    return NextResponse.redirect(destino, { status: 307 });
  };
  const noVerificable = () =>
    esApi
      ? NextResponse.json({ error: "no_verificable" }, { status: 503 })
      : new NextResponse("No pudimos verificar tu acceso. Probá de nuevo en unos segundos.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });

  // Inactividad: sin la cookie de actividad vigente la sesión se cierra (se revoca en Auth y se
  // borran las cookies; no se copian las renovadas).
  // /auth/callback abre una sesión nueva (y pone la cookie de actividad) y /auth/salir la cierra: con
  // una sesión vieja y vencida igual tienen que correr, o el link del email se perdería.
  const exentaDeVencimiento = pathname === "/auth/callback" || pathname === "/auth/salir";
  let renovarActividad = false;
  if (usuario && db && !exentaDeVencimiento) {
    const actividad = leerActividad(request.cookies.get(COOKIE_ACTIVIDAD)?.value);
    if (!actividad.vigente) {
      try {
        await db.auth.signOut({ scope: "global" });
      } catch {
        // Aunque Auth no responda, se borran las cookies de este navegador.
      }
      const final = esApi
        ? NextResponse.json({ error: "sesion_vencida" }, { status: 401 })
        : NextResponse.redirect(new URL(RUTA_INGRESAR, request.nextUrl.origin), { status: 303 });
      for (const c of request.cookies.getAll()) {
        if (c.name.startsWith("sb-") || c.name === COOKIE_ACTIVIDAD) final.cookies.set(c.name, "", { path: "/", maxAge: 0 });
      }
      return terminar(final, false);
    }
    renovarActividad = actividad.renovar;
  }
  const seguir = (): NextResponse => {
    if (renovarActividad) respuesta.cookies.set(COOKIE_ACTIVIDAD, valorActividad(), opcionesCookieActividad());
    return terminar(respuesta);
  };

  if (exigencia === "ninguna") return seguir();

  if (!usuario || !db) return terminar(aIngresar());
  if (exigencia === "sesion") return seguir();

  const { rol, error } = await rolBackoffice(db);
  if (error) return terminar(noVerificable());
  if (puedeEntrar(rol)) return seguir();
  if (rol === null) {
    // ¿Tiene rol pero todavía no confirmó el código (aal1)? Entonces va al ingreso, que sabe qué paso sigue.
    const sinMfa = await rolBackofficeSinMfa(db);
    if (sinMfa.error) return terminar(noVerificable());
    if (puedeEntrar(sinMfa.rol)) return terminar(aIngresar("mfa_requerida"));
  }
  return terminar(
    esApi
      ? NextResponse.json({ error: "sin_permiso" }, { status: 403 })
      : NextResponse.redirect(new URL(RUTA_DENEGADO, request.nextUrl.origin), { status: 307 }),
  );
}

export const config = {
  // Sin excepción para los prefetch: un encabezado de prefetch no puede saltear la barrera. Solo se
  // excluyen los archivos estáticos (assets), que no llevan datos.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
