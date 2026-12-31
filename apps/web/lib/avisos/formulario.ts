import type { Database } from "@vm/db";
import type { EntradaAviso } from "@vm/validacion";

/**
 * Traducciones entre el formulario de PublicarEmpleo, la fila de `aviso` y la entrada de
 * `validarAviso`. Puro (sin red): lo usan las server actions y las pruebas.
 */

export type FilaAviso = Database["public"]["Tables"]["aviso"]["Row"];

/** Columnas que leen las pantallas del anunciante (nunca `*`: no hace falta la huella ni la búsqueda). */
export const COLUMNAS_AVISO =
  "id, codigo, estado, seccion_id, categoria_id, titulo, descripcion_html, localidad_id, precio_moneda, precio_desde, precio_hasta, precio_oculto, nombre_anunciante, ocultar_anunciante, contacto_email, contacto_telefono, redireccion_url, recibir_email, recibir_whatsapp, pedir_cv, atributos, tipo_aviso_id, tipo_elegido_id, pausada_por, moderacion_motivo, creado_en, actualizado_en, publicado_en, vence_en, destaque_vence_en, eliminado_en, slug" as const;

export type AvisoPropio = Pick<
  FilaAviso,
  | "id"
  | "codigo"
  | "estado"
  | "seccion_id"
  | "categoria_id"
  | "titulo"
  | "descripcion_html"
  | "localidad_id"
  | "precio_moneda"
  | "precio_desde"
  | "precio_hasta"
  | "precio_oculto"
  | "nombre_anunciante"
  | "ocultar_anunciante"
  | "contacto_email"
  | "contacto_telefono"
  | "redireccion_url"
  | "recibir_email"
  | "recibir_whatsapp"
  | "pedir_cv"
  | "atributos"
  | "tipo_aviso_id"
  | "tipo_elegido_id"
  | "pausada_por"
  | "moderacion_motivo"
  | "creado_en"
  | "actualizado_en"
  | "publicado_en"
  | "vence_en"
  | "destaque_vence_en"
  | "eliminado_en"
  | "slug"
>;

/** Atributos de Empleos tal como los guarda la base (jsonb). */
export interface AtributosEmpleo {
  experiencia?: string;
  jornada?: string;
  regimen?: string;
  presencialidad?: string;
  vacantes?: number;
  tareas?: string[];
  requisitos?: string[];
  beneficios?: string[];
}

export function atributosEmpleo(a: unknown): AtributosEmpleo {
  return a && typeof a === "object" && !Array.isArray(a) ? (a as AtributosEmpleo) : {};
}

const texto = (fd: FormData, campo: string): string => {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
};
const todos = (fd: FormData, campo: string): string[] =>
  fd.getAll(campo).filter((v): v is string => typeof v === "string");

/**
 * Entrada de `validarAviso` desde el formulario de datos (paso 2). El nombre del anunciante no
 * viene del formulario: lo pone el servidor desde la cuenta (no hay campo en el diseño).
 */
export function entradaDesdeFormulario(fd: FormData): EntradaAviso {
  const preguntas = todos(fd, "preguntas").map((p) => p.trim()).filter(Boolean);
  const beneficios = [...new Set(todos(fd, "beneficios").map((b) => b.trim()).filter(Boolean))];
  const redirigir = texto(fd, "canal") === "web";
  return {
    titulo: texto(fd, "titulo"),
    descripcionHtml: texto(fd, "descripcionHtml"),
    categoriaId: texto(fd, "categoriaId"),
    localidadId: texto(fd, "localidadId"),
    precioMoneda: texto(fd, "precioMoneda") || "ARS",
    precioDesde: texto(fd, "precioDesde"),
    precioHasta: texto(fd, "precioHasta"),
    precioOculto: fd.get("precioOculto") === "on",
    ocultarAnunciante: fd.get("ocultarAnunciante") === "on",
    contactoEmail: texto(fd, "contactoEmail"),
    contactoTelefono: texto(fd, "contactoTelefono"),
    redirigir,
    redireccionUrl: texto(fd, "redireccionUrl"),
    recibirEmail: !redirigir && fd.get("recibirEmail") === "on",
    recibirWhatsapp: !redirigir && fd.get("recibirWhatsapp") === "on",
    pedirCv: !redirigir && fd.get("pedirCv") === "on",
    conPreguntas: !redirigir && preguntas.length > 0,
    preguntas,
    atributos: {
      experiencia: texto(fd, "experiencia"),
      jornada: texto(fd, "jornada"),
      regimen: texto(fd, "regimen"),
      presencialidad: texto(fd, "presencialidad"),
      vacantes: texto(fd, "vacantes"),
      tareas: texto(fd, "tareas"),
      requisitos: texto(fd, "requisitos"),
      beneficios,
    },
  };
}

/** Entrada de `validarAviso` desde lo guardado (para revisar y publicar). */
export function entradaDesdeAviso(
  a: AvisoPropio,
  preguntas: readonly string[],
  extra: { tipoElegido?: string | null; terminos?: boolean } = {},
): EntradaAviso {
  const at = atributosEmpleo(a.atributos);
  return {
    titulo: a.titulo ?? "",
    descripcionHtml: a.descripcion_html ?? "",
    categoriaId: a.categoria_id ?? "",
    localidadId: a.localidad_id ?? "",
    precioMoneda: a.precio_moneda,
    precioDesde: a.precio_desde ?? "",
    precioHasta: a.precio_hasta ?? "",
    precioOculto: a.precio_oculto,
    nombreAnunciante: a.nombre_anunciante ?? "",
    ocultarAnunciante: a.ocultar_anunciante,
    contactoEmail: a.contacto_email ?? "",
    contactoTelefono: a.contacto_telefono ?? "",
    redirigir: a.redireccion_url !== null,
    redireccionUrl: a.redireccion_url ?? "",
    recibirEmail: a.recibir_email,
    recibirWhatsapp: a.recibir_whatsapp,
    pedirCv: a.pedir_cv,
    conPreguntas: preguntas.length > 0,
    preguntas: [...preguntas],
    atributos: {
      experiencia: at.experiencia ?? "",
      jornada: at.jornada ?? "",
      regimen: at.regimen ?? "",
      presencialidad: at.presencialidad ?? "",
      vacantes: at.vacantes ?? "",
      tareas: at.tareas ?? [],
      requisitos: at.requisitos ?? [],
      beneficios: at.beneficios ?? [],
    },
    tipoElegido: extra.tipoElegido ?? "",
    terminos: extra.terminos ?? false,
  };
}

/** Errores que no son del paso de datos (se resuelven en Tipo y en Revisar). */
export const CAMPOS_FUERA_DE_DATOS = ["tipoElegido", "terminos"] as const;

export function erroresDelPasoDatos(errores: Partial<Record<string, string>>): Partial<Record<string, string>> {
  return Object.fromEntries(
    Object.entries(errores).filter(([k]) => !(CAMPOS_FUERA_DE_DATOS as readonly string[]).includes(k)),
  );
}

/** «U$S 2.800 a 3.400», «$ 1.800.000», «Salario a convenir» (PRD §6.3 y diseño PublicarEmpleo). */
export function textoSalario(a: {
  precio_moneda: string;
  precio_desde: number | null;
  precio_hasta: number | null;
  precio_oculto: boolean;
}): string {
  if (a.precio_oculto || (a.precio_desde === null && a.precio_hasta === null)) return "Salario a convenir";
  const s = a.precio_moneda === "USD" ? "U$S" : "$";
  const f = (n: number) => n.toLocaleString("es-AR");
  if (a.precio_desde !== null && a.precio_hasta !== null && a.precio_hasta !== a.precio_desde)
    return `${s} ${f(a.precio_desde)} a ${f(a.precio_hasta)}`;
  return `${s} ${f((a.precio_desde ?? a.precio_hasta)!)}`;
}

/** Iniciales de un título o nombre (dos palabras), como el diseño. */
export function iniciales(t: string): string {
  return (
    t
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "VM"
  );
}

/** «07/12/2026» en hora argentina. */
export function fechaCorta(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  });
}
