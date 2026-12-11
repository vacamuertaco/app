/**
 * Rutas del BackOffice y qué exige cada una. Es la única lista que mira proxy.ts: todo lo que no
 * está acá pide sesión de Supabase Auth Y rol de BackOffice (cierra por defecto).
 */
export const RUTA_INGRESAR = "/bo/ingresar";
export const RUTA_DENEGADO = "/acceso-denegado";
export const RUTA_BO = "/bo";

/** Se pueden ver sin sesión (pantallas de ingreso, vuelta del email, sonda de salud y robots). */
const SIN_SESION = new Set<string>([
  RUTA_INGRESAR,
  "/recuperar",
  "/nueva-contrasena",
  "/auth/callback",
  "/auth/salir",
  "/api/v1/salud",
  "/robots.txt",
]);

/** Se ven con cualquier sesión válida, tenga o no rol (la pantalla de acceso denegado). */
const SOLO_SESION = new Set<string>([RUTA_DENEGADO]);

export type Exigencia = "ninguna" | "sesion" | "backoffice";

function sinBarraFinal(ruta: string): string {
  return ruta.length > 1 && ruta.endsWith("/") ? ruta.slice(0, -1) : ruta;
}

export function exigenciaDe(ruta: string): Exigencia {
  const r = sinBarraFinal(ruta);
  if (SIN_SESION.has(r)) return "ninguna";
  if (SOLO_SESION.has(r)) return "sesion";
  return "backoffice";
}

/** `next` del ingreso: solo rutas del propio BackOffice (nunca una URL externa ni el ingreso mismo). */
const DESTINO_BO = /^\/bo(?:\/[a-z0-9-]+)*\/?$/;

export function destinoBo(valor: unknown, porDefecto: string = RUTA_BO): string {
  if (typeof valor !== "string" || valor.length === 0 || valor.length > 200) return porDefecto;
  if (valor.includes("\\") || valor.includes("//")) return porDefecto;
  const ruta = valor.split(/[?#]/)[0] ?? "";
  if (!DESTINO_BO.test(ruta)) return porDefecto;
  const limpia = sinBarraFinal(ruta);
  // Volver al ingreso después de ingresar sería un bucle.
  return limpia === RUTA_INGRESAR ? porDefecto : limpia;
}
