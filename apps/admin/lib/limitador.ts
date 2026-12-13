import "server-only";
import { headers } from "next/headers";
import { crearClienteServicio } from "@vm/db/admin";
import { huella } from "./firma";

/**
 * Límites de intentos del BackOffice. Usan el mismo mecanismo que apps/web (función
 * `public.consumir_limite`, ventana fija en la base, clave = HMAC de IP + email: no se guarda ni
 * la IP ni el email) con contadores propios (prefijo `bo_`), más estrictos: son dos personas.
 */
export const LIMITES = {
  bo_ingreso_ip_email: { maximo: 5, ventana: 15 * 60 },
  bo_ingreso_ip: { maximo: 30, ventana: 15 * 60 },
  bo_ingreso_email: { maximo: 10, ventana: 60 * 60 },
  bo_recupero_espera: { maximo: 1, ventana: 60 },
  bo_recupero_email: { maximo: 5, ventana: 60 * 60 },
  bo_recupero_ip: { maximo: 10, ventana: 60 * 60 },
  bo_contrasena_usuario: { maximo: 10, ventana: 15 * 60 },
  // Código de la verificación en dos pasos: 6 números, así que se limita por persona.
  bo_codigo_usuario: { maximo: 5, ventana: 15 * 60 },
  // Imágenes de notas: pedidos de subida y procesamientos (cuestan CPU) por persona.
  bo_imagen_usuario: { maximo: 40, ventana: 60 * 60 },
} as const;

export type AccionLimitada = keyof typeof LIMITES;

export interface ResultadoLimite {
  permitido: boolean;
  /** Segundos hasta que se puede reintentar (0 si está permitido). */
  reintentarEn: number;
}

/** IP del cliente. En Vercel, x-forwarded-for lo escribe la plataforma. Solo alimenta el HMAC. */
export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "sin-ip";
}

export function claveLimite(...partes: string[]): string {
  return huella(`limite-bo|${partes.join("|")}`);
}

function hayServicio(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export async function consumirLimite(accion: AccionLimitada, clave: string): Promise<ResultadoLimite> {
  if (!hayServicio()) {
    // En producción, sin limitador no se atiende (falla cerrado). En desarrollo local, se deja pasar.
    return process.env.NODE_ENV === "production" ? { permitido: false, reintentarEn: 60 } : { permitido: true, reintentarEn: 0 };
  }
  const { maximo, ventana } = LIMITES[accion];
  const { data, error } = await crearClienteServicio().rpc("consumir_limite", {
    p_clave: clave,
    p_accion: accion,
    p_maximo: maximo,
    p_ventana_segundos: ventana,
  });
  const fila = data?.[0];
  if (error || !fila) {
    console.error("limitador: no se pudo consultar", error?.code);
    return { permitido: false, reintentarEn: 60 };
  }
  return { permitido: fila.permitido, reintentarEn: fila.reintentar_en };
}

/** Consume varias claves; corta en la primera que no permite. */
export async function consumirTodos(pares: ReadonlyArray<[AccionLimitada, string]>): Promise<ResultadoLimite> {
  for (const [accion, clave] of pares) {
    const r = await consumirLimite(accion, clave);
    if (!r.permitido) return r;
  }
  return { permitido: true, reintentarEn: 0 };
}

/**
 * Intentos que quedan en la ventana actual de un contador, sin consumir ninguno
 * (`public.intentos_restantes`). Null si no se puede saber (el mensaje se muestra sin la cuenta).
 */
export async function intentosRestantes(accion: AccionLimitada, clave: string): Promise<number | null> {
  if (!hayServicio()) return null;
  const { maximo, ventana } = LIMITES[accion];
  const { data, error } = await crearClienteServicio().rpc("intentos_restantes", {
    p_clave: clave,
    p_accion: accion,
    p_maximo: maximo,
    p_ventana_segundos: ventana,
  });
  if (error || typeof data !== "number") return null;
  return data;
}

export async function reiniciarLimite(accion: AccionLimitada, clave: string): Promise<void> {
  if (!hayServicio()) return;
  await crearClienteServicio().rpc("reiniciar_limite", { p_clave: clave, p_accion: accion });
}
