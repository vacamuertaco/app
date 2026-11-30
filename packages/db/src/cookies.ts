import type { CookieOptions } from "@supabase/ssr";

/**
 * Las cookies de sesión son siempre HttpOnly: el navegador nunca las lee desde JS.
 * Por eso no existe cliente de navegador para auth; el estado de sesión se
 * resuelve en servidor y las acciones de auth pasan por route handlers/server actions.
 */
export function opcionesCookie(opciones: CookieOptions | undefined): CookieOptions {
  return {
    ...opciones,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}
