/** Textos de tipos de aviso con los valores de la base (diseño Publicar / PublicarTipo). */

/** «$ 18.000», «Gratis». */
export function precioTexto(precio: number): string {
  return precio > 0 ? `$ ${precio.toLocaleString("es-AR")}` : "Gratis";
}

/** «Dura 30 días · pago único» o «No vence». */
export function duracionTexto(dias: number | null): string {
  return dias ? `Dura ${dias} ${dias === 1 ? "día" : "días"} · pago único` : "No vence";
}
