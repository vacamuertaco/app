import { LARGO_MAXIMO_EMAIL, REGEX_EMAIL, normalizarEmail, type ResultadoValidacion } from "./cuenta";
import { sanearHtml, textoPlano } from "./html";
import { msg, type ClaveMensaje } from "./mensajes";

/**
 * Motor genérico de validación de avisos, manejado por la DEFINICIÓN de cada categoría.
 *
 * Los campos comunes (título, descripción, rubro, ubicación, precio, anunciante, contacto,
 * preguntas) son columnas de `aviso`; lo propio de cada categoría va en `atributos` (jsonb) y se
 * describe con `DefinicionAtributo`. La misma definición está sembrada en `public.seccion_campo`,
 * y la base la vuelve a validar (`public.aviso_atributos_validos`): esta capa da los mensajes,
 * la base es la última palabra. `empleos.test.ts` verifica que las dos definiciones coincidan.
 *
 * Inmuebles (y lo que siga) entra agregando su definición, sin tocar este archivo.
 */

export type TipoAtributo = "lista" | "texto_multiple" | "entero" | "booleano";

export interface DefinicionAtributo {
  readonly clave: string;
  readonly tipo: TipoAtributo;
  /** Para `lista`: nombre de la lista en `lista_item`. */
  readonly lista?: string;
  readonly obligatorio: boolean;
  /** Para `entero`. */
  readonly min?: number;
  readonly max?: number;
  /** Para `texto_multiple`. */
  readonly maxItems?: number;
  readonly maxLargo?: number;
  /** Mensaje si falta (obligatorio) o si el valor no es válido. */
  readonly mensaje: ClaveMensaje;
}

export interface DefinicionCategoria {
  /** `seccion.slug`. */
  readonly seccion: string;
  readonly titulo: { readonly min: number; readonly max: number };
  readonly descripcion: { readonly min: number; readonly max: number };
  /** Rubro (`aviso.categoria_id`) y el mensaje si falta. */
  readonly categoria: { readonly obligatoria: boolean; readonly mensaje: ClaveMensaje };
  /** Ubicación obligatoria, salvo que un atributo tenga cierto valor (p.ej. presencialidad remota). */
  readonly ubicacion: {
    readonly obligatoria: boolean;
    readonly opcionalSi?: { readonly atributo: string; readonly valor: string };
  };
  /** Mensajes de los importes (salario, precio...). */
  readonly precio: { readonly mensajeDesde: ClaveMensaje; readonly mensajeHasta: ClaveMensaje };
  readonly anunciante: { readonly mensaje: ClaveMensaje };
  readonly preguntas: { readonly max: number; readonly maxLargo: number };
  readonly fotos: { readonly max: number };
  readonly atributos: readonly DefinicionAtributo[];
}

export const MONEDAS = ["ARS", "USD"] as const;
export type Moneda = (typeof MONEDAS)[number];

export const LARGO_MAXIMO_ANUNCIANTE = 120;
export const LARGO_MAXIMO_TELEFONO = 30;
export const LARGO_MAXIMO_URL = 500;
export const IMPORTE_MAXIMO = 999_999_999_999;
export const REGEX_URL = /^https?:\/\/\S+\.\S+$/i;

/** Lo que llega del formulario (todo `unknown`: se normaliza acá). */
export interface EntradaAviso {
  titulo?: unknown;
  descripcionHtml?: unknown;
  categoriaId?: unknown;
  localidadId?: unknown;
  precioMoneda?: unknown;
  precioDesde?: unknown;
  precioHasta?: unknown;
  precioOculto?: unknown;
  nombreAnunciante?: unknown;
  ocultarAnunciante?: unknown;
  contactoEmail?: unknown;
  contactoTelefono?: unknown;
  redirigir?: unknown;
  redireccionUrl?: unknown;
  recibirEmail?: unknown;
  recibirWhatsapp?: unknown;
  pedirCv?: unknown;
  conPreguntas?: unknown;
  preguntas?: unknown;
  atributos?: unknown;
  tipoElegido?: unknown;
  terminos?: unknown;
}

/** Fila lista para `aviso` (nombres de columna) más las preguntas y el tipo elegido. */
export interface DatosAviso {
  fila: {
    titulo: string | null;
    descripcion_html: string | null;
    categoria_id: number | null;
    localidad_id: number | null;
    precio_moneda: Moneda;
    precio_desde: number | null;
    precio_hasta: number | null;
    precio_oculto: boolean;
    nombre_anunciante: string | null;
    ocultar_anunciante: boolean;
    contacto_email: string | null;
    contacto_telefono: string | null;
    redireccion_url: string | null;
    recibir_email: boolean;
    recibir_whatsapp: boolean;
    pedir_cv: boolean;
    atributos: Record<string, string | number | boolean | string[]>;
  };
  /** Texto plano de la descripción (la base lo recalcula; acá sirve para el largo y la vista previa). */
  descripcionTexto: string;
  preguntas: string[];
  tipoElegido: string | null;
}

export interface OpcionesValidacion {
  /** `borrador`: solo formato (nada obligatorio). `publicar`: todo. */
  modo: "borrador" | "publicar";
  /** Claves vigentes de cada lista (`lista_item` activos), por nombre de lista. */
  listas: Readonly<Record<string, readonly string[]>>;
  /** Rubros vigentes de la sección (si se pasan, se valida la pertenencia). */
  categorias?: readonly number[];
  /** Tipos de aviso vigentes (códigos). */
  tipos?: readonly string[];
  /** Si el tipo elegido permite recibir por WhatsApp (PRD §6.3: Simple no). */
  tipoPermiteWhatsapp?: boolean;
}

const aTexto = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const aBooleano = (v: unknown): boolean => v === true || v === "on" || v === "true" || v === "1" || v === 1;

function aEnteroPositivo(v: unknown): number | null | "invalido" {
  const t = aTexto(v);
  if (t === "") return null;
  if (!/^\d{1,15}$/.test(t)) return "invalido";
  const n = Number(t);
  return n >= 1 && Number.isSafeInteger(n) ? n : "invalido";
}

/** Importe en enteros: acepta «1.800.000» o «1800000» (PRD §6.3: solo dígitos). */
function aImporte(v: unknown): number | null | "invalido" {
  const t = aTexto(v).replace(/[.\s]/g, "");
  if (t === "") return null;
  if (!/^\d{1,12}$/.test(t)) return "invalido";
  const n = Number(t);
  return n >= 1 && n <= IMPORTE_MAXIMO ? n : "invalido";
}

/** Lista de líneas: un arreglo o un texto con una por línea; sin vacías. */
function aLineas(v: unknown): string[] {
  const crudo = Array.isArray(v) ? v : typeof v === "string" ? v.split(/\r?\n/) : [];
  return crudo.map(aTexto).filter((l) => l !== "");
}

export function validarAviso(
  def: DefinicionCategoria,
  entrada: EntradaAviso,
  op: OpcionesValidacion,
): ResultadoValidacion<DatosAviso> {
  const errores: Record<string, string> = {};
  const publicar = op.modo === "publicar";
  const error = (campo: string, clave: ClaveMensaje) => {
    errores[campo] ??= msg(clave);
  };

  // Título
  const titulo = aTexto(entrada.titulo).replace(/\s+/g, " ");
  if (titulo.length > def.titulo.max) error("titulo", "avisoTituloLargo");
  else if (publicar && titulo.length < def.titulo.min) error("titulo", "avisoTitulo");

  // Descripción: se sanea SIEMPRE en el servidor; el largo se mide sobre el texto plano.
  const descripcionHtml = sanearHtml(typeof entrada.descripcionHtml === "string" ? entrada.descripcionHtml : "");
  const descripcionTexto = textoPlano(descripcionHtml);
  if (descripcionTexto.length > def.descripcion.max) error("descripcionHtml", "avisoDescripcionLarga");
  else if (publicar && descripcionTexto.length < def.descripcion.min) error("descripcionHtml", "avisoDescripcion");

  // Rubro
  const categoria = aEnteroPositivo(entrada.categoriaId);
  if (categoria === "invalido" || (categoria !== null && op.categorias && !op.categorias.includes(categoria)))
    error("categoriaId", def.categoria.mensaje);
  else if (publicar && def.categoria.obligatoria && categoria === null) error("categoriaId", def.categoria.mensaje);

  // Atributos de la categoría
  const crudos =
    entrada.atributos && typeof entrada.atributos === "object" && !Array.isArray(entrada.atributos)
      ? (entrada.atributos as Record<string, unknown>)
      : {};
  const atributos: DatosAviso["fila"]["atributos"] = {};
  for (const a of def.atributos) {
    const campo = `atributos.${a.clave}`;
    const v = crudos[a.clave];
    if (a.tipo === "lista") {
      const t = aTexto(v);
      if (t === "") {
        if (publicar && a.obligatorio) error(campo, a.mensaje);
      } else if (!(op.listas[a.lista!] ?? []).includes(t)) error(campo, "avisoOpcionInvalida");
      else atributos[a.clave] = t;
    } else if (a.tipo === "entero") {
      const t = aTexto(v);
      const n = /^\d{1,6}$/.test(t) ? Number(t) : t === "" ? null : Number.NaN;
      if (n === null) {
        if (publicar && a.obligatorio) error(campo, a.mensaje);
      } else if (Number.isNaN(n) || n < (a.min ?? 0) || n > (a.max ?? Number.MAX_SAFE_INTEGER)) error(campo, a.mensaje);
      else atributos[a.clave] = n;
    } else if (a.tipo === "texto_multiple") {
      const lineas = aLineas(v);
      if (lineas.length === 0) {
        if (publicar && a.obligatorio) error(campo, a.mensaje);
      } else if (a.maxItems !== undefined && lineas.length > a.maxItems) error(campo, "avisoDemasiadosItems");
      else if (a.maxLargo !== undefined && lineas.some((l) => l.length > a.maxLargo!)) error(campo, "avisoItemLargo");
      else atributos[a.clave] = lineas;
    } else {
      if (v !== undefined) atributos[a.clave] = aBooleano(v);
    }
  }

  // Ubicación (opcional si, p.ej., la presencialidad es remota: se descarta)
  const exencion = def.ubicacion.opcionalSi;
  const sinUbicacion = exencion !== undefined && atributos[exencion.atributo] === exencion.valor;
  let localidad = aEnteroPositivo(entrada.localidadId);
  if (sinUbicacion) localidad = null;
  else if (localidad === "invalido") error("localidadId", "avisoLocalidad");
  else if (publicar && def.ubicacion.obligatoria && localidad === null) error("localidadId", "avisoLocalidad");

  // Precio / salario: opcional; si hay ambos, hasta >= desde.
  const monedaTexto = aTexto(entrada.precioMoneda).toUpperCase();
  const moneda: Moneda = (MONEDAS as readonly string[]).includes(monedaTexto) ? (monedaTexto as Moneda) : "ARS";
  if (monedaTexto !== "" && monedaTexto !== moneda) error("precioMoneda", "avisoOpcionInvalida");
  const desde = aImporte(entrada.precioDesde);
  const hasta = aImporte(entrada.precioHasta);
  if (desde === "invalido") error("precioDesde", def.precio.mensajeDesde);
  if (hasta === "invalido") error("precioHasta", def.precio.mensajeHasta);
  if (typeof desde === "number" && typeof hasta === "number" && hasta < desde) error("precioHasta", "avisoImporteRango");

  // Anunciante
  const nombreAnunciante = aTexto(entrada.nombreAnunciante).replace(/\s+/g, " ");
  if (nombreAnunciante.length > LARGO_MAXIMO_ANUNCIANTE) error("nombreAnunciante", def.anunciante.mensaje);
  else if (publicar && nombreAnunciante === "") error("nombreAnunciante", def.anunciante.mensaje);

  // Contacto
  const email = normalizarEmail(aTexto(entrada.contactoEmail));
  if (email !== "" && (email.length > LARGO_MAXIMO_EMAIL || !REGEX_EMAIL.test(email))) error("contactoEmail", "avisoMail");
  else if (publicar && email === "") error("contactoEmail", "avisoMail");

  const telefono = aTexto(entrada.contactoTelefono);
  if (telefono !== "" && (telefono.replace(/\D/g, "").length < 8 || telefono.length > LARGO_MAXIMO_TELEFONO))
    error("contactoTelefono", "avisoTelefono");

  // Postulación: redirección a la web del anunciante, canales, CV y preguntas.
  const redirigir = aBooleano(entrada.redirigir);
  const url = redirigir ? aTexto(entrada.redireccionUrl) : "";
  if (redirigir && url !== "" && (url.length > LARGO_MAXIMO_URL || !REGEX_URL.test(url)))
    error("redireccionUrl", "avisoUrl");
  else if (redirigir && publicar && url === "") error("redireccionUrl", "avisoUrl");

  const recibirEmail = aBooleano(entrada.recibirEmail);
  const recibirWhatsapp = aBooleano(entrada.recibirWhatsapp);
  if (publicar && !redirigir && !recibirEmail && !recibirWhatsapp) error("recibirEmail", "avisoCanales");
  if (publicar && !redirigir && recibirWhatsapp && op.tipoPermiteWhatsapp === false)
    error("recibirWhatsapp", "avisoWhatsappTipo");

  const conPreguntas = !redirigir && aBooleano(entrada.conPreguntas);
  const preguntas = conPreguntas ? aLineas(entrada.preguntas) : [];
  if (preguntas.length > def.preguntas.max) error("preguntas", "avisoPreguntasMax");
  else if (preguntas.some((p) => p.length > def.preguntas.maxLargo)) error("preguntas", "avisoPreguntaLarga");
  else if (publicar && conPreguntas && preguntas.length === 0) error("preguntas", "avisoPreguntas");

  // Tipo elegido y condiciones (solo al publicar).
  const tipoElegido = aTexto(entrada.tipoElegido);
  if (tipoElegido !== "" && op.tipos && !op.tipos.includes(tipoElegido)) error("tipoElegido", "avisoTipo");
  else if (publicar && tipoElegido === "") error("tipoElegido", "avisoTipo");
  if (publicar && !aBooleano(entrada.terminos)) error("terminos", "avisoTerminos");

  if (Object.keys(errores).length > 0) return { ok: false, errores };

  return {
    ok: true,
    datos: {
      fila: {
        titulo: titulo || null,
        descripcion_html: descripcionHtml || null,
        categoria_id: categoria as number | null,
        localidad_id: localidad as number | null,
        precio_moneda: moneda,
        precio_desde: desde as number | null,
        precio_hasta: hasta as number | null,
        precio_oculto: aBooleano(entrada.precioOculto),
        nombre_anunciante: nombreAnunciante || null,
        ocultar_anunciante: aBooleano(entrada.ocultarAnunciante),
        contacto_email: email || null,
        contacto_telefono: telefono || null,
        redireccion_url: url || null,
        recibir_email: redirigir ? false : recibirEmail,
        recibir_whatsapp: redirigir ? false : recibirWhatsapp,
        pedir_cv: !redirigir && aBooleano(entrada.pedirCv),
        atributos,
      },
      descripcionTexto,
      preguntas,
      tipoElegido: tipoElegido || null,
    },
  };
}
