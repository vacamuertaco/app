import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { opcionesCookie, type OpcionesSesion } from "./cookies";
import { entornoPublico } from "./entorno";
import type { ClienteDb } from "./index";
import type { Database } from "./types.generated";

export interface SesionServidor {
  email: string | null;
}

export interface UsuarioServidor {
  id: string;
  email: string | null;
  /** La cuenta confirmó su email (activación). */
  activado: boolean;
}

/** Cliente de servidor ligado a las cookies de la request (Server Components, route handlers, actions). */
export async function crearClienteServidor(sesion?: OpcionesSesion): Promise<ClienteDb | null> {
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
            almacen.set(name, value, opcionesCookie(options, sesion));
          }
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy ya refrescó la sesión.
        }
      },
    },
  }) as unknown as ClienteDb;
}

/**
 * Usuario autenticado, validado contra el servidor de Auth con getUser() (nunca getSession(), que
 * confía en la cookie sin verificarla). Devuelve null si no hay sesión válida.
 */
export async function obtenerUsuario(): Promise<UsuarioServidor | null> {
  const db = await crearClienteServidor();
  if (!db) return null;
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  return {
    id: data.user.id,
    email: data.user.email ?? null,
    activado: Boolean(data.user.email_confirmed_at),
  };
}

/** Compatibilidad (cabecera de apps/admin): solo el email del usuario autenticado. */
export async function obtenerSesion(): Promise<SesionServidor | null> {
  const usuario = await obtenerUsuario();
  return usuario ? { email: usuario.email } : null;
}

/**
 * ¿La request trae cookies de sesión de Supabase (válidas o no)? Sirve para distinguir "nunca
 * ingresó" de "la sesión venció" sin leer su contenido.
 */
export function tieneCookieDeSesion(nombres: readonly string[]): boolean {
  return nombres.some((n) => n.startsWith("sb-") && n.includes("-auth-token"));
}

export interface ResultadoRefresco {
  respuesta: NextResponse;
  /** Usuario validado con getUser(); null si no hay sesión válida. */
  usuario: { id: string; activado: boolean } | null;
  /** Cliente de la request (con la sesión ya refrescada), para consultas con los permisos del usuario. */
  db: ClienteDb | null;
}

/**
 * Para proxy.ts: refresca el token, reescribe las cookies de sesión (HttpOnly) en la respuesta y
 * devuelve el usuario validado. `encabezados` permite reenviar encabezados de la request (por
 * ejemplo, la CSP con su nonce).
 */
export async function refrescarSesionConUsuario(
  request: NextRequest,
  encabezados?: Headers,
  sesion?: OpcionesSesion,
): Promise<ResultadoRefresco> {
  const siguiente = () => {
    if (!encabezados) return NextResponse.next({ request });
    // Las cookies renovadas se escriben en request.cookies: hay que reflejarlas en la copia.
    encabezados.set("cookie", request.cookies.toString());
    return NextResponse.next({ request: { headers: encabezados } });
  };
  let respuesta = siguiente();
  const env = entornoPublico();
  if (!env) return { respuesta, usuario: null, db: null };

  const supabase = createServerClient<Database>(env.url, env.clavePublicable, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = siguiente();
        for (const { name, value, options } of lista) {
          respuesta.cookies.set(name, value, opcionesCookie(options, sesion));
        }
      },
    },
  });
  // getUser() valida el token contra Auth y, si hace falta, lo renueva.
  const { data, error } = await supabase.auth.getUser();
  const usuario =
    !error && data.user ? { id: data.user.id, activado: Boolean(data.user.email_confirmed_at) } : null;
  return { respuesta, usuario, db: supabase as unknown as ClienteDb };
}

/** Compatibilidad (apps/admin): refresca la sesión y devuelve solo la respuesta. */
export async function refrescarSesion(request: NextRequest, encabezados?: Headers): Promise<NextResponse> {
  return (await refrescarSesionConUsuario(request, encabezados)).respuesta;
}

export interface ResultadoRol {
  /** Rol de BackOffice activo del usuario de la sesión; null si no tiene. */
  rol: string | null;
  /** La consulta falló (no se pudo saber): quien llama debe negar el acceso. */
  error: boolean;
}

/**
 * Rol de BackOffice de quien tiene la sesión de `db`, desde `privado.rol_bo` (única fuente de
 * autorización administrativa; nunca user_metadata) vía `public.mi_rol_bo()`. El cliente nunca lo
 * decide: la función lee `auth.uid()` del token que el servidor ya validó. Solo responde con una
 * sesión que pasó la verificación en dos pasos (aal2): con solo la contraseña (aal1) es null.
 */
export async function rolBackoffice(db: ClienteDb): Promise<ResultadoRol> {
  const { data, error } = await db.rpc("mi_rol_bo");
  if (error) return { rol: null, error: true };
  return { rol: typeof data === "string" && data.length > 0 ? data : null, error: false };
}
/**
 * Rol de BackOffice de la sesión SIN mirar el nivel de aseguramiento (`public.mi_rol_bo_sin_mfa()`).
 * Solo sirve para decidir si a una sesión con contraseña (aal1) hay que pedirle el código o dar de
 * alta el segundo factor. NO autoriza nada: para eso está `rolBackoffice`.
 */
export async function rolBackofficeSinMfa(db: ClienteDb): Promise<ResultadoRol> {
  const { data, error } = await db.rpc("mi_rol_bo_sin_mfa");
  if (error) return { rol: null, error: true };
  return { rol: typeof data === "string" && data.length > 0 ? data : null, error: false };
}
export type { OpcionesSesion } from "./cookies";
