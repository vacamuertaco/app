import "server-only";
import { randomBytes } from "node:crypto";
import type { ClienteDb } from "@vm/db";
import type { TipoLogo } from "@vm/validacion";

/**
 * Datos de «Mi empresa» (PRD §7.9): el perfil público vive en `empresa` y lo privado en
 * `anunciante`. Todo se lee con la sesión del usuario (RLS: solo su fila).
 */

export const BUCKET_LOGOS = "logos";

const COLUMNAS_ANUNCIANTE =
  "tipo, nombre_visible, razon_social, cuit, whatsapp, email_consultas, condicion_iva, email_facturas, domicilio_fiscal" as const;
const COLUMNAS_EMPRESA =
  "nombre, descripcion, anios_en_la_zona, personal, sitio_web, localidad_id, direccion, logo_url, verificacion_estado" as const;

export interface PerfilEmpresa {
  anunciante: {
    tipo: string;
    nombre_visible: string;
    razon_social: string | null;
    cuit: string | null;
    whatsapp: string | null;
    email_consultas: string | null;
    condicion_iva: string | null;
    email_facturas: string | null;
    domicilio_fiscal: string | null;
  };
  empresa: {
    nombre: string;
    descripcion: string | null;
    anios_en_la_zona: number | null;
    personal: string | null;
    sitio_web: string | null;
    localidad_id: number | null;
    direccion: string | null;
    logo_url: string | null;
    verificacion_estado: string;
  } | null;
}

export async function leerPerfilEmpresa(db: ClienteDb, usuarioId: string): Promise<PerfilEmpresa | null> {
  const [a, e] = await Promise.all([
    db.from("anunciante").select(COLUMNAS_ANUNCIANTE).eq("id", usuarioId).maybeSingle(),
    db.from("empresa").select(COLUMNAS_EMPRESA).eq("anunciante_id", usuarioId).maybeSingle(),
  ]);
  if (a.error || e.error || !a.data) return null;
  return { anunciante: a.data, empresa: e.data };
}

/** Nombre del perfil cuando todavía no hay fila en `empresa`: razón social (empresa) o nombre visible. */
export function nombreInicial(a: PerfilEmpresa["anunciante"]): string {
  return (a.tipo === "empresa" && a.razon_social) || a.nombre_visible;
}

/** Ruta del objeto en el bucket: carpeta del anunciante y nombre al azar (cambia en cada subida). */
export function rutaLogo(usuarioId: string, tipo: TipoLogo): string {
  return `${usuarioId}/${randomBytes(12).toString("hex")}.${tipo}`;
}

/**
 * Ruta del objeto a partir de la URL pública guardada, solo si está en la carpeta del usuario
 * (para borrar el logo anterior sin tocar nada ajeno).
 */
export function rutaDesdeUrl(url: string | null, usuarioId: string): string | null {
  if (!url) return null;
  const marca = `/storage/v1/object/public/${BUCKET_LOGOS}/`;
  const i = url.indexOf(marca);
  if (i < 0) return null;
  const ruta = url.slice(i + marca.length);
  return new RegExp(`^${usuarioId}/[A-Za-z0-9_-]{8,64}\\.(png|jpg|webp)$`).test(ruta) ? ruta : null;
}
