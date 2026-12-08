import type { DefinicionCategoria } from "./aviso";

/**
 * Definición de Empleos: PRD §6.3 (campos, reglas y mensajes), DA-06 (rubros y listas
 * sembradas) y el diseño PublicarEmpleo.dc.html. Espejo de las filas de `public.seccion_campo`
 * con `seccion = empleos` (la prueba lo verifica contra la migración).
 *
 * - Rubro = `aviso.categoria_id` (DA-06: 11 rubros, sin subrubros). El diseño lo llama «Sector».
 * - Ubicación obligatoria salvo presencialidad remota (PRD §6.3).
 * - Salario opcional (moneda, desde, hasta, «No mostrar salario»).
 * - Preguntas hasta 5 (PRD §6.3); sin fotos (DA-15 aplica a otras categorías).
 */
export const DEFINICION_EMPLEOS = {
  seccion: "empleos",
  titulo: { min: 5, max: 80 },
  descripcion: { min: 40, max: 5000 },
  categoria: { obligatoria: true, mensaje: "avisoSector" },
  ubicacion: { obligatoria: true, opcionalSi: { atributo: "presencialidad", valor: "remoto" } },
  precio: { mensajeDesde: "avisoImporteDesde", mensajeHasta: "avisoImporteHasta" },
  anunciante: { mensaje: "avisoEmpresa" },
  preguntas: { max: 5, maxLargo: 200 },
  fotos: { max: 0 },
  atributos: [
    { clave: "experiencia", tipo: "lista", lista: "empleo_experiencia", obligatorio: true, mensaje: "avisoExperiencia" },
    { clave: "jornada", tipo: "lista", lista: "empleo_jornada", obligatorio: true, mensaje: "avisoJornada" },
    { clave: "regimen", tipo: "lista", lista: "empleo_regimen", obligatorio: false, mensaje: "avisoOpcionInvalida" },
    {
      clave: "presencialidad",
      tipo: "lista",
      lista: "empleo_presencialidad",
      obligatorio: true,
      mensaje: "avisoPresencialidad",
    },
    { clave: "vacantes", tipo: "entero", obligatorio: false, min: 1, max: 99, mensaje: "avisoVacantes" },
    { clave: "tareas", tipo: "texto_multiple", obligatorio: false, maxItems: 20, maxLargo: 200, mensaje: "avisoItemLargo" },
    // «Qué buscamos *»: obligatorio en el diseño (PublicarEmpleo). La base lo tiene opcional
    // (seccion_campo): la app es más estricta hasta que se decida si se siembra obligatorio.
    {
      clave: "requisitos",
      tipo: "texto_multiple",
      obligatorio: true,
      maxItems: 20,
      maxLargo: 200,
      mensaje: "avisoRequisitos",
    },
    {
      clave: "beneficios",
      tipo: "texto_multiple",
      obligatorio: false,
      maxItems: 20,
      maxLargo: 200,
      mensaje: "avisoItemLargo",
    },
  ],
} as const satisfies DefinicionCategoria;

/**
 * Claves sembradas de las listas de Empleos (DA-06 + `empleo_presencialidad` de la migración de
 * avisos). La fuente de verdad es `lista_item`: el servidor pasa las vigentes a `validarAviso`.
 * Esto es la copia para pruebas y para la vista previa sin conexión.
 */
export const LISTAS_EMPLEOS_SEMBRADAS = {
  empleo_experiencia: ["sin_experiencia", "junior", "semi_senior", "senior"],
  empleo_jornada: ["completa", "parcial"],
  empleo_regimen: ["dias_fijos", "rotativo_14x14", "rotativo_7x7", "otro"],
  empleo_presencialidad: ["presencial", "hibrido", "remoto"],
} as const satisfies Record<string, readonly string[]>;

/** Rubros de Empleos sembrados por DA-06 (slugs), en orden. */
export const RUBROS_EMPLEOS_SEMBRADOS = [
  "petroleo-y-gas",
  "construccion-y-obra-civil",
  "mantenimiento-y-servicios-industriales",
  "transporte-y-logistica",
  "gastronomia-y-hoteleria",
  "seguridad",
  "administracion-y-oficina",
  "salud",
  "comercio-y-ventas",
  "oficios",
  "educacion",
] as const;
