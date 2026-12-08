import { sanearHtmlNota } from "@vm/validacion";
import { siglaProvincia } from "@vm/db/catalogo";
import { fechaCorta } from "../avisos/formulario";
import { RUTA_NOTAS } from "../listados/rutas";
import type { FilaNota, NotaCompleta } from "./datos";

/**
 * De las filas de `nota` a lo que muestran Notas.dc.html, FichaNota.dc.html y el bloque de la Home.
 * Puro: lo usan las páginas y las pruebas.
 */

/** URL de la nota (DA-37 A, como los avisos): `/notas/{slug}-{id}/`. */
export function rutaNota(n: { slug: string; id: number }): string {
  return `${RUTA_NOTAS}${n.slug}-${n.id}/`;
}

// Fondos de las notas sin foto (Main/Notas/FichaNota.dc.html: PH[i % 3]).
const FONDOS = [
  "linear-gradient(135deg, #0b555f 0%, #042f34 100%)",
  "linear-gradient(135deg, #5c7780 0%, #0b555f 100%)",
  "linear-gradient(135deg, #41565e 0%, #042f34 100%)",
];

/**
 * Solo imágenes del Storage público de Supabase (las sube el BackOffice): es el único origen
 * externo que la CSP deja cargar (img-src). Cualquier otra URL se trata como «sin foto».
 */
export function imagenPermitida(url: string | null, supabaseUrl: string | undefined): string | null {
  if (!url || !supabaseUrl) return null;
  let u: URL;
  let base: URL;
  try {
    u = new URL(url);
    base = new URL(supabaseUrl);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.origin !== base.origin || !u.pathname.startsWith("/storage/v1/object/public/")) return null;
  return u.href;
}

/** `url("…")` seguro para un estilo en línea (la URL ya viene validada y normalizada por URL). */
function fondoImagen(href: string): string {
  return `url("${href.replace(/["\\\n\r]/g, encodeURIComponent)}")`;
}

export interface ImagenNota {
  /** Fondo del bloque de imagen del diseño (div role=img): la foto o un degradé. */
  fondo: string;
  /** Texto alternativo; null si no hay foto (el bloque es decorativo). */
  alt: string | null;
  /** URL de la foto (permitida por la CSP) o null. */
  src: string | null;
}

function imagen(n: Pick<FilaNota, "imagen_url" | "imagen_alt">, i: number, supabaseUrl: string | undefined): ImagenNota {
  const href = imagenPermitida(n.imagen_url, supabaseUrl);
  if (href && n.imagen_alt) return { fondo: fondoImagen(href), alt: n.imagen_alt, src: href };
  return { fondo: FONDOS[i % FONDOS.length]!, alt: null, src: null };
}

function lugar(n: FilaNota): string {
  if (!n.localidad) return "";
  const p = n.localidad.provincia?.slug;
  return p ? `${n.localidad.nombre} (${siglaProvincia(p)})` : n.localidad.nombre;
}

export interface TarjetaNota {
  id: number;
  href: string;
  titulo: string;
  bajada: string;
  /** «Empleos · Neuquén Capital (NQ)». */
  meta: string;
  /** «Publicado el 18/11/2026 · Actualizado el 19/11/2026». */
  fechas: string;
  /** «Fuente: Redacción vacamuerta.co». */
  fuente: string;
  imagen: ImagenNota;
  destacada: boolean;
}

function fechas(n: Pick<FilaNota, "publicada_en" | "actualizado_en">): { pub: string; upd: string } {
  const pub = fechaCorta(n.publicada_en);
  // Una nota programada se edita antes de su fecha: «Actualizado» nunca queda antes de «Publicado».
  const upd = Date.parse(n.actualizado_en) > Date.parse(n.publicada_en) ? fechaCorta(n.actualizado_en) : pub;
  return { pub, upd };
}

export function tarjetaNota(n: FilaNota, i: number, supabaseUrl: string | undefined): TarjetaNota {
  const { pub, upd } = fechas(n);
  return {
    id: n.id,
    href: rutaNota(n),
    titulo: n.titulo,
    bajada: n.bajada ?? "",
    meta: [n.seccion?.nombre ?? "", lugar(n)].filter(Boolean).join(" · "),
    fechas: `Publicado el ${pub} · Actualizado el ${upd}`,
    fuente: `Fuente: ${n.fuente_nombre ?? "Redacción vacamuerta.co"}`,
    imagen: imagen(n, i, supabaseUrl),
    destacada: n.destacada,
  };
}

export interface FichaNota extends TarjetaNota {
  seccion: string;
  pub: string;
  upd: string;
  fuenteNombre: string;
  /** Enlace a la fuente (solo https, validado por la base); null si es redacción propia. */
  fuenteUrl: string | null;
  credito: string | null;
  /** Cuerpo saneado (lista blanca, sin atributos): se puede insertar como HTML. */
  cuerpoHtml: string;
  /** Texto plano del cuerpo, para metadatos. */
  descripcion: string;
}

function fuenteSegura(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

export function fichaNota(n: NotaCompleta, supabaseUrl: string | undefined): FichaNota {
  const t = tarjetaNota(n, 0, supabaseUrl);
  const { pub, upd } = fechas(n);
  return {
    ...t,
    seccion: n.seccion?.nombre ?? "Notas",
    pub,
    upd,
    fuenteNombre: n.fuente_nombre ?? "Redacción vacamuerta.co",
    fuenteUrl: fuenteSegura(n.fuente_url),
    credito: n.imagen_credito?.trim() || null,
    cuerpoHtml: sanearHtmlNota(n.cuerpo_html ?? ""),
    descripcion: n.bajada ?? "",
  };
}

/** Article (schema.org) de la ficha. Sin autor personal: la firma es la fuente. */
export function articulo(f: FichaNota, url: string, publicadaEn: string, actualizadaEn: string): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: f.titulo,
    description: f.bajada,
    datePublished: publicadaEn,
    dateModified: Date.parse(actualizadaEn) > Date.parse(publicadaEn) ? actualizadaEn : publicadaEn,
    mainEntityOfPage: url,
    articleSection: f.seccion,
    publisher: { "@type": "Organization", name: "vacamuerta.co" },
    ...(f.imagen.src ? { image: f.imagen.src } : {}),
    ...(f.fuenteUrl ? { isBasedOn: f.fuenteUrl } : {}),
  };
}

/** «Mostrando 6 de 12 notas». */
export function textoMostrandoNotas(mostradas: number, total: number): string {
  return `Mostrando ${Math.min(mostradas, total)} de ${total}${total === 1 ? " nota" : " notas"}`;
}
