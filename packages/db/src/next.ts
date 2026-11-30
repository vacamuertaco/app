import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { opcionesCookie } from "./cookies";
import { entornoPublico } from "./entorno";
import type { ClienteDb } from "./index";
import type { Database } from "./types.generated";

export interface SesionServidor {
  email: string | null;
}

/** Cliente de servidor ligado a las cookies de la request (Server Components, route handlers, actions). */
export async function crearClienteServidor(): Promise<ClienteDb | null> {
  // Se lee SIEMPRE antes de mirar el entorno: eso marca la ruta como dinámica. Si dependiera de
  // que existan las variables, un build sin ellas prerenderizaría páginas con la sesión de nadie.
  const almacen = await cookies();
  const env = entornoPublico();
  if (!env) return null;
  return createServerClient<Database>(env.url, env.clavePublicable, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) {
            almacen.set(name, value, opcionesCookie(options));
          }
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy ya refrescó la sesión.
        }
      },
    },
  }) as unknown as ClienteDb;
}

/**
 * Sesión resuelta en servidor, validando la firma del JWT (getClaims), no la cookie a ciegas.
 * Devuelve null si no hay sesión o si falta configuración.
 */
export async function obtenerSesion(): Promise<SesionServidor | null> {
  const db = await crearClienteServidor();
  if (!db) return null;
  const { data, error } = await db.auth.getClaims();
  if (error || !data?.claims) return null;
  const email = data.claims["email"];
  return { email: typeof email === "string" ? email : null };
}

/** Para proxy.ts: refresca el token y reescribe las cookies de sesión (HttpOnly) en la respuesta. */
export async function refrescarSesion(request: NextRequest): Promise<NextResponse> {
  let respuesta = NextResponse.next({ request });
  const env = entornoPublico();
  if (!env) return respuesta;

  const supabase = createServerClient<Database>(env.url, env.clavePublicable, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) {
          respuesta.cookies.set(name, value, opcionesCookie(options));
        }
      },
    },
  });
  await supabase.auth.getClaims();
  return respuesta;
}
