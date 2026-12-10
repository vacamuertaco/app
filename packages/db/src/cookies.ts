import type { CookieOptions } from "@supabase/ssr";

export interface OpcionesSesion {
  /** Vida de las cookies de sesión, en segundos. Por defecto, la de @supabase/ssr (400 días). */
  maxAge?: number;
}

/**
 * Las cookies de sesión son siempre HttpOnly: el navegador nunca las lee desde JS.
 * Por eso no existe cliente de navegador para auth; el estado de sesión se
 * resuelve en servidor y las acciones de auth pasan por route handlers/server actions.
 */
export function opcionesCookie(opciones: CookieOptions | undefined, sesion?: OpcionesSesion): CookieOptions {
  return {
    ...opciones,
    // Una app con sesiones más cortas (BackOffice) fija su propio tope; las de borrado (maxAge 0) no se tocan.
    ...(sesion?.maxAge && opciones?.maxAge !== 0 ? { maxAge: sesion.maxAge } : {}),
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
