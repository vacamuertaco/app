import "server-only";
import { diaEnArgentina, fechaCorta, htmlACuerpo, type EntradaNota } from "@vm/validacion";
import type { NotaCompleta } from "./datos";
import { urlNotaPublica } from "./revalidar";

/** El día de hoy en hora de Argentina (`AAAA-MM-DD`): fecha por defecto de una nota nueva. */
export const hoyEnArgentina = (): string => diaEnArgentina(new Date());

/** Una nota nueva: vacía, en borrador, con la fecha de hoy (BONotaEditor, estado «nueva»). */
export function entradaNueva(): EntradaNota {
  return {
    titulo: "",
    bajada: "",
    seccion: "",
    cuerpo: "",
    imagenUrl: "",
    imagenMeta: null,
    alt: "",
    credito: "",
    fuente: "",
    fuenteUrl: "",
    estado: "borrador",
    destacada: false,
    orden: "",
    fecha: hoyEnArgentina(),
  };
}

/** Una nota guardada, como la carga el editor (el cuerpo pasa de HTML a texto). */
export function entradaDeNota(n: NotaCompleta): { entrada: EntradaNota; perdidas: { formatos: string[]; estructura: boolean } } {
  const cuerpo = htmlACuerpo(n.cuerpoHtml);
  return {
    perdidas: { formatos: [...cuerpo.perdidas.formatos], estructura: cuerpo.perdidas.estructura },
    entrada: {
      titulo: n.titulo,
      bajada: n.bajada ?? "",
      seccion: n.tema,
      cuerpo: cuerpo.texto,
      imagenUrl: n.imagenUrl ?? "",
      imagenMeta: n.imagenMeta,
      alt: n.imagenAlt ?? "",
      credito: n.imagenCredito ?? "",
      fuente: n.fuente ?? "",
      fuenteUrl: n.fuenteUrl ?? "",
      estado: n.estado,
      destacada: n.destacada,
      orden: n.orden ? String(n.orden) : "",
      fecha: n.publicadaEn ? diaEnArgentina(n.publicadaEn) : hoyEnArgentina(),
    },
  };
}

type ParametrosOk = Record<string, string | string[] | undefined>;

/** El aviso de «guardada» cuando se llega desde crear (`?ok=borrador|publicada|programada`). */
export function guardadoDesdeUrl(sp: ParametrosOk, nota: NotaCompleta) {
  const ok = sp.ok;
  if (ok !== "borrador" && ok !== "publicada" && ok !== "programada") return null;
  return {
    estado: ok,
    fecha: nota.publicadaEn ? fechaCorta(diaEnArgentina(nota.publicadaEn)) : "",
    urlSitio: ok === "publicada" ? urlNotaPublica({ slug: nota.slug, id: nota.id }) : null,
    demora: sp.demora === "1",
  } as const;
}
