import { msg, type ClaveMensaje } from "./mensajes";

/**
 * Vigencia del aviso Simple (BackOffice › Configuración, T109). La base exige el mismo rango con una
 * restricción CHECK (`configuracion_simple_duracion_dias_rango`) y otra vez dentro de la función
 * que cambia el valor: esta validación sirve para marcar el campo en el navegador y para volver a
 * validar en la server action, porque lo que llega del navegador no se confía.
 */
export const VIGENCIA_SIMPLE = {
  minimo: 1,
  maximo: 365,
  porDefecto: 180,
  /**
   * Días antes del vencimiento en que sale el email «tu aviso vence pronto» y aparece «Renovar»
   * (decisión del 20/12/2026). Quien decide es la base: privado.simple_dias_aviso_previo().
   */
  avisoPrevioDias: 7,
} as const;

export type ResultadoVigencia = { ok: true; dias: number } | { ok: false; clave: ClaveMensaje; mensaje: string };

function error(clave: ClaveMensaje): ResultadoVigencia {
  return { ok: false, clave, mensaje: msg(clave) };
}

/** Valida lo que se escribió en el campo (texto) o llegó a la action (texto o número). */
export function validarVigenciaSimple(entrada: unknown): ResultadoVigencia {
  if (typeof entrada === "number") {
    if (!Number.isInteger(entrada)) return error("configSoloEnteros");
    return entrada >= VIGENCIA_SIMPLE.minimo && entrada <= VIGENCIA_SIMPLE.maximo
      ? { ok: true, dias: entrada }
      : error("configVigenciaRango");
  }
  if (typeof entrada !== "string") return error("configCampoObligatorio");
  const s = entrada.trim();
  if (s === "") return error("configCampoObligatorio");
  if (!/^\d{1,6}$/.test(s)) return error("configSoloEnteros");
  return validarVigenciaSimple(Number(s));
}
