import { SOPORTE_EMAIL } from "@/lib/cuenta/config";

/** Términos y Privacidad: páginas del ticket VM1-T17 (todavía no publicadas). */
export const RUTA_TERMINOS = "/terminos";
export const RUTA_PRIVACIDAD = "/privacidad";
export const MAILTO_SOPORTE = `mailto:${SOPORTE_EMAIL}`;

export const ENLACES_PIE = [
  { href: RUTA_TERMINOS, etiqueta: "Términos y condiciones" },
  { href: RUTA_PRIVACIDAD, etiqueta: "Política de privacidad" },
  { href: MAILTO_SOPORTE, etiqueta: "Contacto" },
] as const;

/** Agrega ?next= solo si es un destino válido (ya pasado por destinoSeguro). */
export function conSiguiente(ruta: string, siguiente: string | null): string {
  return siguiente && siguiente !== "/cuenta" ? `${ruta}?next=${encodeURIComponent(siguiente)}` : ruta;
}

export function esGmail(email: string): boolean {
  return /@(gmail|googlemail)\.com$/i.test(email);
}

export const URL_GMAIL = "https://mail.google.com/mail/u/0/#search/from%3Ano-responder%40vacamuerta.co";
