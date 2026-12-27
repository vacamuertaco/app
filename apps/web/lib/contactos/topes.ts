/**
 * Topes diarios de consultas y postulaciones (ventana de 24 h), además de los límites por hora. Los
 * números viven acá y en ningún otro lugar: la base recibe el de las confirmaciones como parámetro.
 *  - `porIp` y `porEmail`: envíos por día de una misma IP y de un mismo correo de quien contacta.
 *  - `confirmaciones`: emails de confirmación por día en total (todo el sitio). Pasado el tope, el
 *    contacto se guarda y el anunciante recibe su email igual; solo se omite la confirmación.
 */
export const TOPES_DIARIOS_CONTACTO = {
  ventana: 24 * 60 * 60,
  porIp: 20,
  porEmail: 10,
  confirmaciones: 100,
} as const;
