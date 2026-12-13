/**
 * «Tema» de una nota = la sección del sitio. El diseño del BackOffice (BONotas / BONotaEditor) los
 * llama Empleo, Vivienda, Vehículos y Servicios; el sitio público dice «Inmuebles» para la segunda.
 * La etiqueta es un dato (slug de la sección → texto del BackOffice): no hay `if (seccion === …)`.
 */
export const ETIQUETA_TEMA_BO: Readonly<Record<string, string>> = {
  empleos: "Empleo",
  inmuebles: "Vivienda",
  vehiculos: "Vehículos",
  servicios: "Servicios",
};

export interface Tema {
  id: number;
  slug: string;
  etiqueta: string;
}

/** Texto del tema; si la sección no está en el mapa, el nombre que tiene en la base. */
export const etiquetaTema = (slug: string, nombre: string): string => ETIQUETA_TEMA_BO[slug] ?? nombre;
