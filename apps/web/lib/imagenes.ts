/**
 * Solo imágenes del Storage público de este Supabase (notas que sube el BackOffice y logos de
 * «Mi empresa»). La función vive en `@vm/validacion` porque el BackOffice (apps/admin) la usa para
 * comprobar que la URL que guarda es una que este sitio va a mostrar.
 */
export { imagenPermitida } from "@vm/validacion";
