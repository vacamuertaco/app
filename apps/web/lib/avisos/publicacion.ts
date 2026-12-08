import "server-only";
import type { ClienteDb } from "@vm/db";
import { msg, type ClaveMensaje } from "@vm/validacion";
import { claveLimite, consumirLimite, type AccionLimitada } from "@/lib/cuenta/limitador";

/**
 * Publicación de avisos en el servidor: antispam y duplicados (DA-20).
 *
 * Capas, de afuera hacia adentro:
 * 1. Limitador por usuario (`aviso_publicar_usuario`, `aviso_guardar_usuario`): frena ráfagas. Falla
 *    CERRADO: si no se puede consultar (sin clave de servicio o con la base caída), no se publica.
 * 2. La base, con la sesión del usuario (RLS): la transición borrador -> activa solo existe si el
 *    aviso es suyo y está completo; el límite diario (configuracion.limite_avisos_diarios) y los
 *    duplicados (índice único por huella del contenido) se controlan ahí, dentro de la misma
 *    transacción, así que no hay carrera entre «contar» y «publicar».
 *
 * Nada de esto registra datos personales: los logs llevan solo códigos de error.
 */

export type ResultadoAviso<T> =
  | { ok: true; datos: T }
  | { ok: false; mensaje: string; campo?: string };

interface ErrorDb {
  code?: string;
  message?: string;
}

/** Campo del formulario al que apunta cada faltante que informa la base. */
const CAMPO_INCOMPLETO: Record<string, { campo: string; mensaje: ClaveMensaje }> = {
  titulo: { campo: "titulo", mensaje: "avisoTitulo" },
  descripcion: { campo: "descripcionHtml", mensaje: "avisoDescripcion" },
  categoria: { campo: "categoriaId", mensaje: "avisoSector" },
  localidad: { campo: "localidadId", mensaje: "avisoLocalidad" },
  anunciante: { campo: "nombreAnunciante", mensaje: "avisoEmpresa" },
  contacto_email: { campo: "contactoEmail", mensaje: "avisoMail" },
  canales: { campo: "recibirEmail", mensaje: "avisoCanales" },
};

const MENSAJE_ATRIBUTO: Record<string, ClaveMensaje> = {
  experiencia: "avisoExperiencia",
  jornada: "avisoJornada",
  presencialidad: "avisoPresencialidad",
};

/**
 * Traduce un error de la base a un mensaje para la persona (y el campo, si corresponde). Lo que no
 * se reconoce es un error genérico: nunca se muestra el texto crudo de la base.
 */
export function interpretarErrorAviso(error: ErrorDb): { mensaje: string; campo?: string } {
  const texto = error.message ?? "";
  if (error.code === "23505" && texto.includes("aviso_huella_unica")) return { mensaje: msg("avisoDuplicado") };
  if (texto === "aviso_limite_diario") return { mensaje: msg("avisoLimiteDiario") };

  const incompleto = /^aviso_incompleto:(\w+)$/.exec(texto);
  if (incompleto && CAMPO_INCOMPLETO[incompleto[1]!]) {
    const { campo, mensaje } = CAMPO_INCOMPLETO[incompleto[1]!]!;
    return { campo, mensaje: msg(mensaje) };
  }

  const atributo = /^aviso_atributo_(obligatorio|invalido):(\w+)$/.exec(texto);
  if (atributo) {
    const clave = atributo[2]!;
    const mensaje: ClaveMensaje =
      clave === "vacantes"
        ? "avisoVacantes"
        : atributo[1] === "obligatorio"
          ? (MENSAJE_ATRIBUTO[clave] ?? "avisoOpcionInvalida")
          : "avisoOpcionInvalida";
    return { campo: `atributos.${clave}`, mensaje: msg(mensaje) };
  }

  return { mensaje: msg("errorServidor") };
}

/** Consume el límite por usuario; si el limitador no responde, NO deja pasar. */
export async function controlarRafaga(
  accion: Extract<AccionLimitada, "aviso_publicar_usuario" | "aviso_guardar_usuario">,
  usuarioId: string,
): Promise<ResultadoAviso<null>> {
  try {
    const r = await consumirLimite(accion, claveLimite("aviso", usuarioId));
    return r.permitido ? { ok: true, datos: null } : { ok: false, mensaje: msg("demasiadosIntentos") };
  } catch {
    console.error("avisos: limitador no disponible");
    return { ok: false, mensaje: msg("errorServidor") };
  }
}

export interface AvisoPublicado {
  id: number;
  codigo: string | null;
  slug: string | null;
}

/**
 * Publica un borrador (o republica un vencido) del usuario. `cliente` es el cliente de servidor con
 * la sesión del usuario (nunca el de servicio): la base decide si el aviso es suyo y si puede.
 */
export async function publicarAviso(
  cliente: ClienteDb,
  usuarioId: string,
  avisoId: number,
): Promise<ResultadoAviso<AvisoPublicado>> {
  const rafaga = await controlarRafaga("aviso_publicar_usuario", usuarioId);
  if (!rafaga.ok) return rafaga;

  const { data, error } = await cliente
    .from("aviso")
    .update({ estado: "activa" })
    .eq("id", avisoId)
    .in("estado", ["borrador", "vencida"])
    .select("id, codigo, slug")
    .maybeSingle();

  if (error) {
    const interpretado = interpretarErrorAviso(error);
    if (interpretado.mensaje === msg("errorServidor")) console.error("avisos: no se pudo publicar", error.code);
    return { ok: false, ...interpretado };
  }
  // Sin fila: no existe, no es suyo o ya no está para publicar. Mismo mensaje para todo (no se
  // revela si el aviso existe).
  if (!data) return { ok: false, mensaje: msg("errorServidor") };
  return { ok: true, datos: data };
}
