import { sanearHtml } from "@vm/validacion";
import { fechaCorta, iniciales } from "../avisos/formulario";
import { imagenPermitida } from "../imagenes";
import type { AvisoPublico, CatalogoPublico, Faceta, FilaListado } from "./datos";
import { alternar, escribirFiltros, FILTROS_LISTA, type FiltroLista, type FiltrosEmpleo } from "./filtros";
import { RUTA_EMPLEOS, rutaFichaEmpleo } from "./rutas";

/**
 * De las filas de la base a lo que muestran las pantallas (Empleos.dc.html y FichaEmpleo.dc.html),
 * con las etiquetas del catálogo (nunca las claves). Puro: lo usan las páginas y las pruebas.
 */

const ZONA = "America/Argentina/Buenos_Aires";

/** Día calendario en hora argentina (para «hoy», «ayer», «hace N días»). */
function diaAr(fecha: Date): number {
  const [d, m, a] = fecha.toLocaleDateString("es-AR", { timeZone: ZONA, day: "numeric", month: "numeric", year: "numeric" }).split("/").map(Number);
  return Date.UTC(a!, m! - 1, d!) / 86_400_000;
}

/** «hoy», «ayer», «hace 3 días» (hora argentina). */
export function antiguedad(iso: string, ahora = new Date()): string {
  const dias = Math.max(0, diaAr(ahora) - diaAr(new Date(iso)));
  return dias === 0 ? "hoy" : dias === 1 ? "ayer" : `hace ${dias} días`;
}

/** «U$S 2.800 a 3.400», «$ 2.500.000» o null si no se informa. */
export function salarioPublico(a: Pick<FilaListado, "precio_moneda" | "precio_desde" | "precio_hasta" | "precio_oculto">): string | null {
  if (a.precio_oculto || (a.precio_desde === null && a.precio_hasta === null)) return null;
  const s = a.precio_moneda === "USD" ? "U$S" : "$";
  const f = (n: number) => n.toLocaleString("es-AR");
  if (a.precio_desde !== null && a.precio_hasta !== null && a.precio_hasta !== a.precio_desde)
    return `${s} ${f(a.precio_desde)} a ${f(a.precio_hasta)}`;
  return `${s} ${f((a.precio_desde ?? a.precio_hasta)!)}`;
}

const texto = (v: unknown): string => (typeof v === "string" ? v : "");
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : []);

function etiqueta(c: CatalogoPublico, l: keyof CatalogoPublico["listas"], clave: string): string {
  return c.listas[l].find((o) => o.clave === clave)?.etiqueta ?? "";
}

function lugar(c: CatalogoPublico, localidadId: number | null, presencialidad: string): string {
  for (const p of c.provincias) {
    const l = p.localidades.find((x) => x.id === localidadId);
    if (l) return l.etiqueta;
  }
  return presencialidad === "remoto" ? "Remoto" : "No informada";
}

// Colores del logo con iniciales (Empleos.dc.html: teal, mid, soft), fijos por empresa.
const LOGOS: ReadonlyArray<[string, string]> = [
  ["#042f34", "#ffffff"],
  ["#0b555f", "#ffffff"],
  ["#e4eef0", "#042f34"],
];
function colorLogo(nombre: string): [string, string] {
  let h = 0;
  for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return LOGOS[h % LOGOS.length]!;
}

export type Destaque = "premium" | "destacado" | null;

/**
 * Logo de «Mi empresa» para mostrar: nunca en un aviso confidencial y solo si la URL es del Storage
 * de este Supabase (misma regla que las imágenes de las notas y la CSP).
 */
export function logoPublico(f: { ocultar_anunciante: boolean; logo_url?: string | null }): string | null {
  if (f.ocultar_anunciante) return null;
  const url = imagenPermitida(f.logo_url ?? null, process.env.NEXT_PUBLIC_SUPABASE_URL);
  return url && new URL(url).pathname.startsWith("/storage/v1/object/public/logos/") ? url : null;
}

export interface TarjetaEmpleo {
  id: number;
  href: string;
  titulo: string;
  empresa: string;
  confidencial: boolean;
  iniciales: string;
  /** Logo de «Mi empresa» (sin logo: iniciales). */
  logo: string | null;
  logoStyle: string;
  destaque: Destaque;
  cardStyle: string;
  fechas: string;
  lugar: string;
  jornada: string;
  modo: string;
  nivel: string;
  salario: string;
  salaryStyle: string;
  antiguedad: string;
}

const BASE_TARJETA =
  "display: grid; grid-template-columns: 56px minmax(0, 1fr) auto; gap: 20px; align-items: start; padding: 24px; border-radius: 12px; background: #ffffff; ";

export function tarjetaEmpleo(f: FilaListado, c: CatalogoPublico, ahora = new Date()): TarjetaEmpleo {
  const at = f.atributos ?? {};
  const presencialidad = texto(at.presencialidad);
  const regimen = texto(at.regimen);
  const codigoTipo = c.tipos.find((t) => t.id === f.tipo_aviso_id)?.codigo;
  const destaque: Destaque = codigoTipo === "premium" ? "premium" : codigoTipo === "destacado" ? "destacado" : null;
  const nombre = f.ocultar_anunciante ? "" : (f.nombre_publico ?? "");
  const [fondo, letra] = colorLogo(nombre);
  const salario = salarioPublico(f);
  const pub = fechaCorta(f.publicado_en);
  const act = fechaCorta(f.actualizado_en);
  return {
    id: f.id,
    href: rutaFichaEmpleo(f),
    titulo: f.titulo,
    empresa: f.ocultar_anunciante ? "Empresa confidencial" : nombre,
    confidencial: f.ocultar_anunciante,
    iniciales: iniciales(nombre),
    logo: logoPublico(f),
    logoStyle: `width: 56px; height: 56px; border-radius: 12px; background: ${fondo}; color: ${letra}; font-family: Archivo, sans-serif; font-weight: 800; font-size: 19px; display: inline-flex; align-items: center; justify-content: center`,
    destaque,
    cardStyle:
      destaque === "premium"
        ? BASE_TARJETA + "border: 1.5px solid #fdc732; box-shadow: 0 4px 20px rgba(4,47,52,.08);"
        : destaque === "destacado"
          ? BASE_TARJETA + "border: 1px solid #9fb8be; box-shadow: 0 4px 20px rgba(4,47,52,.06);"
          : BASE_TARJETA + "border: 1px solid #d5e2e5;",
    fechas: `Publicado el ${pub} · Actualizado el ${Date.parse(f.actualizado_en) > Date.parse(f.publicado_en) ? act : pub}`,
    lugar: lugar(c, f.localidad_id, presencialidad),
    jornada: etiqueta(c, "jornada", texto(at.jornada)) || "No informado",
    modo: [etiqueta(c, "presencialidad", presencialidad), regimen && regimen !== "otro" ? etiqueta(c, "regimen", regimen) : ""]
      .filter(Boolean)
      .join(" · "),
    nivel: etiqueta(c, "experiencia", texto(at.experiencia)),
    salario: salario ?? "No informado",
    salaryStyle: salario
      ? "font-size: 17px; font-weight: 700; color: #16232b; margin-top: 2px"
      : "font-size: 15px; font-weight: 500; color: #41565e; margin-top: 2px",
    antiguedad: antiguedad(f.publicado_en, ahora),
  };
}

/** Tarjeta de «Oportunidades laborales destacadas» de la Home (Main.dc.html, variante Simple). */
export interface TarjetaInicio {
  id: number;
  href: string;
  titulo: string;
  /** «Andes Wellservice S.A.» o «Empresa confidencial · Petróleo y gas». */
  subtitulo: string;
  confidencial: boolean;
  iniciales: string;
  /** Logo de «Mi empresa» (sin logo: iniciales). */
  logo: string | null;
  /** Colores del logo con iniciales (fijos por empresa). */
  logoFondo: string;
  logoLetra: string;
  /** Primera línea: diagrama (régimen) o jornada, con la modalidad. */
  icono: "diagrama" | "jornada";
  condiciones: string;
  lugar: string;
  /** «Publicado 17/11/2026». */
  publicado: string;
  pub: string;
  upd: string;
}

/** Si todos los avisos se publicaron en los últimos 7 días («Puestos publicados esta semana…»). */
export function publicadosEstaSemana(filas: Pick<FilaListado, "publicado_en">[], ahora = new Date()): boolean {
  return filas.every((f) => ahora.getTime() - Date.parse(f.publicado_en) <= 7 * 86_400_000);
}

export function tarjetaInicio(f: FilaListado, c: CatalogoPublico): TarjetaInicio {
  const at = f.atributos ?? {};
  const presencialidad = texto(at.presencialidad);
  const regimen = texto(at.regimen);
  const jornada = etiqueta(c, "jornada", texto(at.jornada));
  const modo = etiqueta(c, "presencialidad", presencialidad);
  const conRegimen = regimen !== "" && regimen !== "otro" && etiqueta(c, "regimen", regimen) !== "";
  const primera = conRegimen ? etiqueta(c, "regimen", regimen) : jornada ? `Jornada ${jornada.toLowerCase()}` : "";
  const nombre = f.ocultar_anunciante ? "" : (f.nombre_publico ?? "");
  const [fondo, letra] = colorLogo(nombre);
  const rubro = c.rubros.find((r) => r.id === f.categoria_id)?.nombre ?? "";
  const pub = fechaCorta(f.publicado_en);
  const upd = Date.parse(f.actualizado_en) > Date.parse(f.publicado_en) ? fechaCorta(f.actualizado_en) : pub;
  return {
    id: f.id,
    href: rutaFichaEmpleo(f),
    titulo: f.titulo,
    subtitulo: f.ocultar_anunciante ? ["Empresa confidencial", rubro].filter(Boolean).join(" · ") : nombre,
    confidencial: f.ocultar_anunciante,
    iniciales: f.ocultar_anunciante ? "" : iniciales(nombre),
    logo: logoPublico(f),
    logoFondo: fondo,
    logoLetra: letra,
    icono: conRegimen ? "diagrama" : "jornada",
    condiciones: [primera, modo].filter(Boolean).join(" · "),
    lugar: lugar(c, f.localidad_id, presencialidad),
    publicado: `Publicado ${pub}`,
    pub,
    upd,
  };
}

// ------------------------------------------------------------------------------------- filtros

export interface OpcionFiltro {
  valor: string;
  label: string;
  count: string;
  checked: boolean;
  disabled: boolean;
  /** Query string al marcar/desmarcar esta opción (vuelve a la primera página). */
  href: string;
}

export interface GrupoFiltro {
  clave: FiltroLista | "fecha";
  title: string;
  kind: "checkbox" | "radio";
  opts: OpcionFiltro[];
  /** Cuántas se muestran antes de «Ver más (n)»; 0 = todas. */
  visibles: number;
}

const conteo = (facetas: Faceta[], faceta: string, valor: string) =>
  facetas.find((f) => f.faceta === faceta && f.valor === valor)?.cantidad ?? 0;

function opcion(f: FiltrosEmpleo, clave: FiltroLista, valor: string, label: string, n: number): OpcionFiltro {
  const checked = f.listas[clave].includes(valor);
  return { valor, label, count: `(${n})`, checked, disabled: n === 0 && !checked, href: escribirFiltros(alternar(f, clave, valor)) };
}

/**
 * Grupos de filtros con conteos vivos (PRD §5.3.1). Localidad y Sector, por cantidad (las
 * marcadas primero); el resto, en el orden de Configuración. Una opción en 0 y sin marcar queda
 * deshabilitada. Orden de los grupos: el del diseño y, al final, los que pidió el fundador.
 */
export function gruposFiltros(f: FiltrosEmpleo, facetas: Faceta[], c: CatalogoPublico): GrupoFiltro[] {
  const porCantidad = (opts: OpcionFiltro[]) =>
    [...opts].sort((a, b) => Number(b.checked) - Number(a.checked) || conteoDe(b) - conteoDe(a));
  const conteoDe = (o: OpcionFiltro) => Number(o.count.slice(1, -1));

  const localidades = c.provincias.flatMap((p) => p.localidades);
  const optsLocalidad = porCantidad(
    localidades
      .map((l) => opcion(f, "localidad", l.slug, l.etiqueta, conteo(facetas, "localidad", l.slug)))
      .filter((o) => o.checked || conteoDe(o) > 0),
  );
  const sinLocalidad = conteo(facetas, "localidad", "no-informada");
  if (sinLocalidad > 0 || f.listas.localidad.includes("no-informada"))
    optsLocalidad.push(opcion(f, "localidad", "no-informada", "No informada", sinLocalidad));

  const deLista = (clave: "experiencia" | "jornada" | "regimen" | "presencialidad") =>
    c.listas[clave].map((o) => opcion(f, clave, o.clave, o.etiqueta, conteo(facetas, clave, o.clave)));

  const sinFecha = { ...f, fecha: null, pagina: 1 };
  const fechas: [FiltrosEmpleo["fecha"], string][] = [
    [null, "Cualquier fecha"],
    ["hoy", "Hoy"],
    ["ayer", "Ayer"],
    ["7", "Última semana"],
    ["15", "Últimos 15 días"],
    ["30", "Últimos 30 días"],
  ];
  const optsFecha: OpcionFiltro[] = fechas.map(([valor, label]) => {
    const n = conteo(facetas, "fecha", valor ?? "cualquiera");
    const checked = f.fecha === valor;
    return {
      valor: valor ?? "",
      label,
      count: `(${n})`,
      checked,
      disabled: n === 0 && !checked,
      href: escribirFiltros({ ...sinFecha, fecha: valor }),
    };
  });

  const grupos: GrupoFiltro[] = [
    { clave: "localidad", title: "Localidad", kind: "checkbox", opts: optsLocalidad, visibles: 6 },
    {
      clave: "rubro",
      title: "Sector",
      kind: "checkbox",
      opts: porCantidad(c.rubros.map((r) => opcion(f, "rubro", r.slug, r.nombre, conteo(facetas, "rubro", r.slug)))),
      visibles: 7,
    },
    { clave: "jornada", title: "Carga laboral", kind: "checkbox", opts: deLista("jornada"), visibles: 0 },
    { clave: "fecha", title: "Fecha de publicación", kind: "radio", opts: optsFecha, visibles: 0 },
    { clave: "presencialidad", title: "Presencialidad", kind: "checkbox", opts: deLista("presencialidad"), visibles: 0 },
    { clave: "experiencia", title: "Experiencia", kind: "checkbox", opts: deLista("experiencia"), visibles: 0 },
    { clave: "regimen", title: "Régimen", kind: "checkbox", opts: deLista("regimen"), visibles: 0 },
    {
      clave: "tipo",
      title: "Tipo de aviso",
      kind: "checkbox",
      opts: c.tipos.map((t) => opcion(f, "tipo", t.codigo, t.nombre, conteo(facetas, "tipo", t.codigo))),
      visibles: 0,
    },
  ];
  return grupos;
}

export interface Chip {
  label: string;
  href: string;
}

/** Filtros activos como chips (cada uno con la URL que lo quita). */
export function chipsFiltros(f: FiltrosEmpleo, grupos: GrupoFiltro[]): Chip[] {
  const chips: Chip[] = [];
  if (f.q) chips.push({ label: `«${f.q}»`, href: escribirFiltros({ ...f, q: "", pagina: 1 }) });
  for (const clave of FILTROS_LISTA) {
    const g = grupos.find((x) => x.clave === clave);
    for (const v of f.listas[clave]) {
      const label = g?.opts.find((o) => o.valor === v)?.label;
      if (label) chips.push({ label, href: escribirFiltros(alternar(f, clave, v)) });
    }
  }
  if (f.fecha) {
    const label = grupos.find((x) => x.clave === "fecha")?.opts.find((o) => o.valor === f.fecha)?.label;
    if (label) chips.push({ label, href: escribirFiltros({ ...f, fecha: null, pagina: 1 }) });
  }
  return chips;
}

/** «Mostrando 1–10 · actualizado hoy». */
export function textoMostrando(mostrados: number, filas: FilaListado[], ahora = new Date()): string {
  if (!filas.length) return "";
  const ultima = filas.reduce((m, f) => (f.actualizado_en > m ? f.actualizado_en : m), filas[0]!.actualizado_en);
  return `Mostrando 1–${mostrados} · actualizado ${antiguedad(ultima, ahora)}`;
}

export function hrefListado(query: string): string {
  return query ? `${RUTA_EMPLEOS}?${query}` : RUTA_EMPLEOS;
}

// --------------------------------------------------------------------------------------- ficha

export interface FichaPublica {
  id: number;
  codigo: string;
  titulo: string;
  empresa: string;
  confidencial: boolean;
  /** Logo de «Mi empresa» (sin logo: el ícono del diseño). Nunca si es confidencial. */
  logo: string | null;
  lugar: string;
  rubro: { nombre: string; href: string } | null;
  fechas: { publicado: string; actualizado: string };
  resumen: { clave: "ubicacion" | "sector" | "experiencia" | "carga" | "presencialidad" | "vacantes"; dt: string; dd: string }[];
  /** HTML saneado (lista blanca) de «Sobre el puesto». */
  descripcionHtml: string;
  tareas: string[];
  requisitos: string[];
  beneficios: string[];
  preguntas: { id: number; texto: string }[];
  /** El aviso pide CV al postularse (T62). */
  pedirCv: boolean;
  salario: string | null;
  jornada: string;
  /** Postulación en la web de la empresa (único canal que funciona antes de la Fase 5). */
  redireccion: string | null;
  destaque: Destaque;
}

export function fichaPublica(a: AvisoPublico, c: CatalogoPublico): FichaPublica {
  const at = a.atributos ?? {};
  const presencialidad = texto(at.presencialidad);
  const regimen = texto(at.regimen);
  const rubro = c.rubros.find((r) => r.id === a.categoria_id) ?? null;
  const nombre = a.ocultar_anunciante ? "" : (a.nombre_publico ?? "");
  const jornada = etiqueta(c, "jornada", texto(at.jornada));
  const lugarTexto = lugar(c, a.localidad_id, presencialidad);
  const codigoTipo = c.tipos.find((t) => t.id === a.tipo_aviso_id)?.codigo;
  const vacantes = typeof at.vacantes === "number" ? at.vacantes : null;
  const resumen: FichaPublica["resumen"] = [
    { clave: "ubicacion", dt: "Ubicación", dd: lugarTexto },
    { clave: "sector", dt: "Sector", dd: rubro?.nombre ?? "No informado" },
    { clave: "experiencia", dt: "Nivel de experiencia", dd: etiqueta(c, "experiencia", texto(at.experiencia)) || "No informado" },
    {
      clave: "carga",
      dt: "Carga laboral",
      dd: [jornada, regimen && regimen !== "otro" ? etiqueta(c, "regimen", regimen) : ""].filter(Boolean).join(" · ") || "No informado",
    },
    { clave: "presencialidad", dt: "Presencialidad", dd: etiqueta(c, "presencialidad", presencialidad) || "No informado" },
  ];
  if (vacantes) resumen.push({ clave: "vacantes", dt: "Vacantes", dd: String(vacantes) });
  return {
    id: a.id,
    codigo: a.codigo,
    titulo: a.titulo,
    empresa: a.ocultar_anunciante ? "Empresa confidencial" : nombre,
    confidencial: a.ocultar_anunciante,
    logo: logoPublico(a),
    lugar: lugarTexto,
    rubro: rubro ? { nombre: rubro.nombre, href: hrefListado(`rubro=${rubro.slug}`) } : null,
    fechas: { publicado: fechaCorta(a.publicado_en), actualizado: fechaCorta(a.actualizado_en) },
    resumen,
    descripcionHtml: sanearHtml(a.descripcion_html ?? ""),
    tareas: lista(at.tareas),
    requisitos: lista(at.requisitos),
    beneficios: lista(at.beneficios),
    preguntas: a.preguntas.filter((p) => p.texto.trim() !== ""),
    pedirCv: a.pedir_cv === true,
    salario: salarioPublico(a),
    jornada,
    redireccion: a.redireccion_url && /^https?:\/\//i.test(a.redireccion_url) ? a.redireccion_url : null,
    destaque: codigoTipo === "premium" ? "premium" : codigoTipo === "destacado" ? "destacado" : null,
  };
}

/** Fila de «Otros empleos que pueden interesarte». */
export interface Relacionado {
  href: string;
  titulo: string;
  linea: string;
  antiguedad: string;
  nuevo: boolean;
}

export function relacionado(f: FilaListado, c: CatalogoPublico, ahora = new Date()): Relacionado {
  const t = tarjetaEmpleo(f, c, ahora);
  return { href: t.href, titulo: t.titulo, linea: [t.lugar, t.jornada].filter(Boolean).join(" · "), antiguedad: t.antiguedad, nuevo: t.antiguedad === "hoy" };
}

/** «Operador de perforación en Añelo (NQ)» + primeras palabras: título y descripción para buscadores. */
export function metadatosFicha(f: FichaPublica, a: AvisoPublico): { title: string; description: string } {
  const desc = (a.descripcion_texto ?? "").replace(/\s+/g, " ").trim();
  const base = `${f.titulo} · ${f.empresa} · ${f.lugar}.`;
  const description = (desc ? `${base} ${desc}` : base).slice(0, 160).replace(/\s+\S*$/, (m) => (m.length > 1 ? "…" : m));
  return { title: `${f.titulo} en ${f.lugar}`, description };
}

/** Datos estructurados JobPosting (schema.org) de la ficha. Sin contacto (DA-25). */
export function jobPosting(f: FichaPublica, a: AvisoPublico, urlFicha: string): Record<string, unknown> {
  const jornada = texto(a.atributos?.jornada);
  const remoto = texto(a.atributos?.presencialidad) === "remoto";
  const partes = f.lugar.match(/^(.*) \((NQ|RN|MZ|LP)\)$/);
  const regiones: Record<string, string> = { NQ: "Neuquén", RN: "Río Negro", MZ: "Mendoza", LP: "La Pampa" };
  const descripcion = [
    f.descripcionHtml,
    f.tareas.length ? `<h3>Qué vas a hacer</h3><ul>${f.tareas.map((t) => `<li>${escapar(t)}</li>`).join("")}</ul>` : "",
    f.requisitos.length ? `<h3>Qué buscamos</h3><ul>${f.requisitos.map((t) => `<li>${escapar(t)}</li>`).join("")}</ul>` : "",
    f.beneficios.length ? `<h3>Beneficios</h3><ul>${f.beneficios.map((t) => `<li>${escapar(t)}</li>`).join("")}</ul>` : "",
  ].join("");
  const datos: Record<string, unknown> = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: f.titulo,
    description: descripcion || escapar(f.titulo),
    identifier: { "@type": "PropertyValue", name: "vacamuerta.co", value: f.codigo },
    datePosted: a.publicado_en,
    hiringOrganization: { "@type": "Organization", name: f.confidencial ? "Empresa confidencial" : f.empresa, ...(f.logo ? { logo: f.logo } : {}) },
    directApply: false,
    url: urlFicha,
  };
  if (a.vence_en) datos.validThrough = a.vence_en;
  if (jornada === "completa") datos.employmentType = "FULL_TIME";
  if (jornada === "parcial") datos.employmentType = "PART_TIME";
  if (remoto) {
    datos.jobLocationType = "TELECOMMUTE";
    datos.applicantLocationRequirements = { "@type": "Country", name: "Argentina" };
  }
  if (partes) {
    datos.jobLocation = {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: partes[1],
        addressRegion: regiones[partes[2]!],
        addressCountry: "AR",
      },
    };
  }
  if (f.salario) {
    const valor: Record<string, unknown> = { "@type": "QuantitativeValue", unitText: "MONTH" };
    if (a.precio_desde !== null && a.precio_hasta !== null && a.precio_desde !== a.precio_hasta) {
      valor.minValue = a.precio_desde;
      valor.maxValue = a.precio_hasta;
    } else valor.value = a.precio_desde ?? a.precio_hasta;
    datos.baseSalary = { "@type": "MonetaryAmount", currency: a.precio_moneda === "USD" ? "USD" : "ARS", value: valor };
  }
  return datos;
}

function escapar(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** JSON para un <script type="application/ld+json">: sin `<` crudo (no puede cerrar el script). */
export function jsonLd(datos: unknown): string {
  return JSON.stringify(datos).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}
