/**
 * Catálogo de mensajes de error TEXTUALES del PRD.
 *
 * PENDIENTE: el PRD (docs/prd-vacamuerta-co.md) todavía no está en el repo.
 * Regla de trabajo: ningún mensaje se inventa. Cada entrada se agrega citando
 * su sección del PRD, y `mensajes.test.ts` falla si falta la cita.
 *
 * Forma:  clave: { texto: "…textual del PRD…", prd: "§x.y" }
 */
export interface MensajePRD {
  readonly texto: string;
  readonly prd: string;
}

export const mensajes = {} as const satisfies Record<string, MensajePRD>;

export type ClaveMensaje = keyof typeof mensajes;
