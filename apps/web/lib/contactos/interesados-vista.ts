import { extensionCv } from "@vm/validacion";
import { mailtoResponder } from "@/lib/emails/contactos";
import { fechaInteresado, inicialesDe, type EstadoInteresado } from "./interesados-filtros";
import type { Interesado, RespuestaInteresado } from "./interesados";

/**
 * De un interesado de la base a lo que viaja al navegador (solo texto ya armado: nada de ids de
 * Storage ni de rutas de CV). Lo usan la página, las acciones de «Ver más» y el detalle.
 */

export type TonoChip = "danger" | "warning" | "info" | "neutral" | "success";

/** Medio del contacto como chip (diseño: «Formulario» en azul). La postulación es el contacto de Empleos. */
export const MEDIO_CHIP: Record<Interesado["medio"], { texto: string; tono: TonoChip }> = {
  formulario: { texto: "Formulario", tono: "info" },
  postulacion: { texto: "Postulación", tono: "success" },
};

/** Largo máximo del mensaje en la lista (la fila lo corta con puntos suspensivos igual; no hace falta mandar los 2000). */
const LARGO_MENSAJE_FILA = 200;

export interface FilaDto {
  id: number;
  iniciales: string;
  nombre: string;
  medio: { texto: string; tono: TonoChip };
  estado: EstadoInteresado;
  aviso: string;
  codigo: string;
  /** Mensaje cortado; null si la persona no escribió ninguno. */
  mensaje: string | null;
  cuando: string;
}

export interface DetalleDto extends FilaDto {
  /** Mensaje completo; null si no hay. */
  mensajeCompleto: string | null;
  email: string;
  telefono: string | null;
  /** «PDF», «DOC» o «DOCX» si hay CV, y a dónde se pide la descarga (URL firmada de 60 s, de un solo uso por clic). */
  cv: { tipo: string; href: string } | null;
  respuestas: RespuestaInteresado[];
  /** `mailto:` al interesado con el asunto «Re: {título del aviso}». */
  mailto: string;
  /** Mis avisos, con el aviso abierto (PRD §7.7: «Ver aviso» va a Mis avisos por el código). */
  hrefAviso: string;
}

export function aFila(i: Interesado, ahora: Date): FilaDto {
  const mensaje = (i.mensaje ?? "").trim();
  return {
    id: i.id,
    iniciales: inicialesDe(i.nombre),
    nombre: i.nombre,
    medio: MEDIO_CHIP[i.medio],
    estado: i.estado,
    aviso: i.avisoTitulo,
    codigo: i.avisoCodigo,
    mensaje: mensaje ? (mensaje.length > LARGO_MENSAJE_FILA ? `${mensaje.slice(0, LARGO_MENSAJE_FILA)}…` : mensaje) : null,
    cuando: fechaInteresado(i.creadoEn, ahora),
  };
}

export function aDetalle(i: Interesado, respuestas: RespuestaInteresado[], ahora: Date): DetalleDto {
  const tipo = i.cvNombre ? extensionCv(i.cvNombre) : null;
  return {
    ...aFila(i, ahora),
    mensajeCompleto: (i.mensaje ?? "").trim() || null,
    email: i.email,
    telefono: i.telefono,
    cv: i.tieneCv ? { tipo: (tipo ?? "pdf").toUpperCase(), href: `/cuenta/interesados/${i.id}/cv` } : null,
    respuestas,
    mailto: mailtoResponder(i.email, i.avisoTitulo),
    hrefAviso: `/cuenta/avisos?aviso=${i.avisoId}`,
  };
}
