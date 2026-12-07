/**
 * Textos de la pantalla de mantenimiento (Error.dc.html, tipo «mantenimiento»).
 *
 * El diseño muestra una hora de vuelta de ejemplo («hoy a las 23:30», «sábado 05/12»). No se
 * inventa: la hora sale de MANTENIMIENTO_VUELVE (fecha ISO 8601) y se escribe en la hora de
 * Argentina. Sin fecha válida no se muestra hora.
 */
const ZONA = "America/Argentina/Buenos_Aires";
const RESTO = "Tus avisos y tus datos están a salvo y siguen publicados cuando volvamos.";

export interface TextosMantenimiento {
  /** Párrafo principal. */
  texto: string;
  /** Pastilla con la fecha y hora de vuelta; null si no hay fecha. */
  pildora: string | null;
}

function partes(fecha: Date) {
  const f = new Intl.DateTimeFormat("es-AR", {
    timeZone: ZONA,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const p = (t: Intl.DateTimeFormatPartTypes) => f.find((x) => x.type === t)?.value ?? "";
  return {
    dia: p("weekday"),
    fecha: `${p("day")}/${p("month")}`,
    anio: p("year"),
    hora: `${p("hour")}:${p("minute")}`,
  };
}

export function leerVuelta(valor: string | undefined): Date | null {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function textosMantenimiento(vuelta: Date | null, ahora: Date = new Date()): TextosMantenimiento {
  if (!vuelta || vuelta.getTime() <= ahora.getTime()) return { texto: RESTO, pildora: null };
  const v = partes(vuelta);
  const a = partes(ahora);
  if (v.fecha === a.fecha && v.anio === a.anio) {
    return {
      texto: `El sitio vuelve hoy a las ${v.hora}. ${RESTO}`,
      pildora: `Vuelve hoy, ${v.dia} ${v.fecha}, a las ${v.hora}`,
    };
  }
  return {
    texto: `El sitio vuelve el ${v.dia} ${v.fecha} a las ${v.hora}. ${RESTO}`,
    pildora: `Vuelve el ${v.dia} ${v.fecha} a las ${v.hora}`,
  };
}
