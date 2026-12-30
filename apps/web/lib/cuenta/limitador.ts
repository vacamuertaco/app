import "server-only";
import { headers } from "next/headers";
import { crearClienteServicio } from "@vm/db/admin";
import { TOPES_DIARIOS_CONTACTO } from "@/lib/contactos/topes";
import { huella } from "./firma";

/**
 * Límites por acción (ventana fija, en la base: sirve igual con muchas instancias del servidor).
 * La clave es un HMAC de IP + email: la tabla no guarda ni IPs ni emails.
 */
export const LIMITES = {
  ingreso_ip_email: { maximo: 5, ventana: 15 * 60 },
  ingreso_ip: { maximo: 30, ventana: 15 * 60 },
  ingreso_email: { maximo: 20, ventana: 60 * 60 },
  registro_ip: { maximo: 5, ventana: 60 * 60 },
  registro_email: { maximo: 3, ventana: 60 * 60 },
  reenvio_espera: { maximo: 1, ventana: 60 },
  reenvio_email: { maximo: 5, ventana: 60 * 60 },
  reenvio_ip: { maximo: 20, ventana: 60 * 60 },
  recupero_espera: { maximo: 1, ventana: 60 },
  recupero_email: { maximo: 5, ventana: 60 * 60 },
  recupero_ip: { maximo: 10, ventana: 60 * 60 },
  contrasena_usuario: { maximo: 10, ventana: 15 * 60 },
  activacion_consulta: { maximo: 400, ventana: 60 * 60 },
  contacto_ip: { maximo: 5, ventana: 60 * 60 },
  contacto_email: { maximo: 3, ventana: 60 * 60 },
  // Avisos (DA-20). El límite de negocio (5 Simple por día) lo aplica la base; estos frenan ráfagas
  // automáticas antes de llegar a ella. Guardar incluye el autoguardado del borrador (cada 30 s).
  aviso_guardar_usuario: { maximo: 240, ventana: 60 * 60 },
  aviso_publicar_usuario: { maximo: 20, ventana: 60 * 60 },
  // Mi empresa: guardar datos y subir logos (cada logo es una escritura en Storage).
  empresa_guardar_usuario: { maximo: 60, ventana: 60 * 60 },
  empresa_logo_usuario: { maximo: 20, ventana: 60 * 60 },
  // Consultas y postulaciones (T61, T62): por IP y por correo. La subida del CV se pide antes del envío;
  // `cv_token_uso` hace de un solo uso a cada permiso de subida (clave = ruta pendiente).
  contacto_enviar_ip: { maximo: 10, ventana: 60 * 60 },
  contacto_enviar_email: { maximo: 5, ventana: 60 * 60 },
  contacto_enviar_ip_dia: { maximo: TOPES_DIARIOS_CONTACTO.porIp, ventana: TOPES_DIARIOS_CONTACTO.ventana },
  contacto_enviar_email_dia: { maximo: TOPES_DIARIOS_CONTACTO.porEmail, ventana: TOPES_DIARIOS_CONTACTO.ventana },
  cv_subida_ip: { maximo: 10, ventana: 60 * 60 },
  cv_subida_email: { maximo: 5, ventana: 60 * 60 },
  cv_token_uso: { maximo: 1, ventana: 24 * 60 * 60 },
  // Denuncias (T82): por IP y por correo (si lo dejó), por hora y por día.
  denuncia_ip: { maximo: 5, ventana: 60 * 60 },
  denuncia_ip_dia: { maximo: 15, ventana: 24 * 60 * 60 },
  denuncia_email: { maximo: 5, ventana: 60 * 60 },
  denuncia_email_dia: { maximo: 10, ventana: 24 * 60 * 60 },
  // Vistas de la ficha: una persona navegando no pasa de esto; un script, sí.
  vista_ip: { maximo: 120, ventana: 60 * 60 },
} as const;

export type AccionLimitada = keyof typeof LIMITES;

export interface ResultadoLimite {
  permitido: boolean;
  /** Segundos hasta que se puede reintentar (0 si está permitido). */
  reintentarEn: number;
}

/** IP del cliente. En Vercel, x-forwarded-for lo escribe la plataforma (no se puede falsear). */
export async function ipCliente(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "sin-ip";
}

export function claveLimite(...partes: string[]): string {
  return huella(`limite|${partes.join("|")}`);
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

export async function reiniciarLimite(accion: AccionLimitada, clave: string): Promise<void> {
  if (!hayServicio()) return;
  await crearClienteServicio().rpc("reiniciar_limite", { p_clave: clave, p_accion: accion });
}
