import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFINICION_EMPLEOS, LISTAS_EMPLEOS_SEMBRADAS, msg, validarAviso } from "@vm/validacion";

/*
 * Publicación de Empleos (Fase 3, PR B): traducción formulario → validación, resumen para Tipo y
 * Revisar, Panel, y server actions con mocks (IDOR, orden de guardado, errores de la base).
 */

vi.mock("server-only", () => ({}));
const cache = vi.hoisted(() => ({ revalidatePath: vi.fn(), updateTag: vi.fn(), unstable_cache: <T,>(fn: T) => fn }));
vi.mock("next/cache", () => cache);
const nav = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
  notFound: vi.fn(),
}));
vi.mock("next/navigation", () => nav);

const USUARIO = { id: "a0000000-0000-0000-0000-00000000000a", email: "mariela@ejemplo.com", activado: true };
const sesion = vi.hoisted(() => ({ usuario: null as unknown, db: null as unknown }));
vi.mock("@vm/db/next", () => ({
  obtenerUsuario: async () => sesion.usuario,
  crearClienteServidor: async () => sesion.db,
}));
const propios = vi.hoisted(() => ({
  leerAvisoPropio: vi.fn(),
  nombreDeLaCuenta: vi.fn(async () => "Logística del Sur"),
  emailDeConsultas: vi.fn(async () => null),
  idDeRuta: (v: string | null) => (v && /^\d{1,12}$/.test(v) ? Number(v) : null),
}));
vi.mock("@/lib/avisos/propios", () => propios);
const pub = vi.hoisted(() => ({
  controlarRafaga: vi.fn(async () => ({ ok: true })),
  publicarAviso: vi.fn(),
  interpretarErrorAviso: vi.fn((e: { message?: string }) => ({ mensaje: `traducido:${e.message}` })),
}));
vi.mock("@/lib/avisos/publicacion", () => pub);

const op = (xs: readonly string[]) => xs.map((clave) => ({ clave, etiqueta: clave.replace(/_/g, " ") }));
const CATALOGO = {
  seccionId: 1,
  rubros: [
    { id: 11, slug: "petroleo-y-gas", nombre: "Petróleo y gas" },
    { id: 12, slug: "construccion-y-obra-civil", nombre: "Construcción y obra civil" },
  ],
  listas: Object.fromEntries(Object.entries(LISTAS_EMPLEOS_SEMBRADAS).map(([k, v]) => [k, op(v)])),
  provincias: [{ id: 1, nombre: "Neuquén", sigla: "NQ", localidades: [{ id: 5, nombre: "Añelo" }] }],
  tipos: [
    { id: 1, codigo: "simple", nombre: "Simple", precio: 0, duracionDias: null },
    { id: 2, codigo: "destacado", nombre: "Destacado", precio: 18000, duracionDias: 30 },
  ],
};
vi.mock("@/lib/avisos/catalogo", () => ({
  leerCatalogoEmpleos: async () => CATALOGO,
  clavesDeListas: (c: typeof CATALOGO) =>
    Object.fromEntries(Object.entries(c.listas).map(([k, v]) => [k, v.map((o) => o.clave)])),
}));

const { entradaDesdeFormulario } = await import("../lib/avisos/formulario");
const { fichaEmpleo } = await import("../lib/avisos/ficha");
const { resumirAvisos } = await import("../lib/avisos/resumen");
const { guardarDatos, publicar } = await import("../app/cuenta/(panel)/publicar/acciones");
const { cambiarEstadoAviso } = await import("../app/cuenta/(panel)/avisos/acciones");

const OPCIONES = {
  listas: LISTAS_EMPLEOS_SEMBRADAS,
  categorias: [11, 12],
  tipos: ["simple", "destacado"],
  tipoPermiteWhatsapp: false,
};
const DESC = "<p>Buscamos una persona para supervisar seguridad e higiene en Añelo, con base en yacimiento.</p>";

function formulario(extra: Record<string, string | string[]> = {}): FormData {
  const base: Record<string, string | string[]> = {
    aviso: "7",
    titulo: "Supervisor de seguridad e higiene",
    descripcionHtml: DESC,
    categoriaId: "11",
    localidadId: "5",
    precioMoneda: "USD",
    precioDesde: "2.800",
    precioHasta: "3.400",
    contactoEmail: "mariela@ejemplo.com",
    canal: "email",
    recibirEmail: "on",
    pedirCv: "on",
    experiencia: "senior",
    jornada: "completa",
    presencialidad: "presencial",
    regimen: "rotativo_14x14",
    vacantes: "1",
    tareas: "Controlar procedimientos\nHacer charlas de seguridad",
    requisitos: "Matrícula vigente",
    beneficios: ["Alojamiento", "Viáticos", "Alojamiento"],
    preguntas: ["¿Tenés matrícula vigente?", "  ", "¿Tenés carnet B1?"],
    ...extra,
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries(base)) for (const x of Array.isArray(v) ? v : [v]) fd.append(k, x);
  return fd;
}

const validar = (fd: FormData, modo: "borrador" | "publicar" = "publicar") =>
  validarAviso(
    DEFINICION_EMPLEOS,
    { ...entradaDesdeFormulario(fd), nombreAnunciante: "Logística del Sur", tipoElegido: "simple", terminos: true },
    { ...OPCIONES, modo },
  );

// ------------------------------------------------------------------------------------------
describe("formulario de Empleos → validación", () => {
  it("un formulario completo valida y normaliza (beneficios sin repetir, preguntas sin vacías, importes)", () => {
    const r = validar(formulario());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.fila.atributos.beneficios).toEqual(["Alojamiento", "Viáticos"]);
    expect(r.datos.preguntas).toEqual(["¿Tenés matrícula vigente?", "¿Tenés carnet B1?"]);
    expect(r.datos.fila.precio_desde).toBe(2800);
    expect(r.datos.fila.recibir_email).toBe(true);
  });

  it("remoto: la localidad no se pide; presencial sin localidad sí da error", () => {
    expect(validar(formulario({ presencialidad: "remoto", localidadId: "" })).ok).toBe(true);
    const r = validar(formulario({ localidadId: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.localidadId).toBe(msg("avisoLocalidad"));
  });

  it("redirección a la web: excluye email, WhatsApp, CV y preguntas aunque el formulario los mande", () => {
    const r = validar(formulario({ canal: "web", redireccionUrl: "https://empresa.com.ar/empleos", recibirWhatsapp: "on" }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.fila).toMatchObject({ recibir_email: false, recibir_whatsapp: false, pedir_cv: false });
    expect(r.datos.fila.redireccion_url).toBe("https://empresa.com.ar/empleos");
    expect(r.datos.preguntas).toEqual([]);
  });

  it("redirección sin dirección o con una dirección inválida da error", () => {
    for (const redireccionUrl of ["", "javascript:alert(1)"]) {
      const r = validar(formulario({ canal: "web", redireccionUrl }));
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errores.redireccionUrl).toBe(msg("avisoUrl"));
    }
  });

  it("WhatsApp no está disponible para Simple (sin pagos todo se publica como Simple)", () => {
    const r = validar(formulario({ recibirWhatsapp: "on", contactoTelefono: "299 412 3456" }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.recibirWhatsapp).toBe(msg("avisoWhatsappTipo"));
  });

  it("el email de contacto es obligatorio y «Qué buscamos» también", () => {
    const r = validar(formulario({ contactoEmail: "", requisitos: "" }));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.contactoEmail).toBe(msg("avisoMail"));
      expect(r.errores["atributos.requisitos"]).toBe(msg("avisoRequisitos"));
    }
  });

  it("hasta 5 preguntas", () => {
    const seis = Array.from({ length: 6 }, (_, i) => `¿Pregunta ${i + 1}?`);
    const r = validar(formulario({ preguntas: seis }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.preguntas).toBe(msg("avisoPreguntasMax"));
  });
});

describe("XSS en la descripción (editor): todo pasa por sanearHtml en el servidor", () => {
  const ataques = [
    `<p>Hola</p><script>alert(1)</script>`,
    `<p onclick="alert(1)">Hola</p>`,
    `<img src=x onerror="alert(1)">`,
    `<a href="javascript:alert(1)">clic</a>`,
    `<p style="background:url(javascript:alert(1))">x</p>`,
    `<iframe src="https://malo.example"></iframe>`,
    `<svg><script>alert(1)</script></svg>`,
    `<b><i onmouseover="alert(1)">x</i></b>`,
  ];
  for (const html of ataques) {
    it(`sanea ${html.slice(0, 40)}`, () => {
      const r = validar(formulario({ descripcionHtml: `${DESC}${html}` }), "borrador");
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const limpio = r.datos.fila.descripcion_html ?? "";
      expect(limpio).not.toMatch(/<script|<img|<iframe|<svg|<a\b|on\w+=|style=|javascript:/i);
      expect(limpio).toMatch(/^<p>/);
    });
  }
  it("conserva el formato permitido sin atributos", () => {
    const r = validar(
      formulario({ descripcionHtml: `${DESC}<h3 class="x">Título</h3><ul><li><b>uno</b></li></ul><p><u>a</u><s>b</s></p>` }),
    );
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.datos.fila.descripcion_html).toContain("<h3>Título</h3><ul><li><b>uno</b></li></ul>");
  });
});

// ------------------------------------------------------------------------------------------
const AVISO = {
  id: 7,
  codigo: null,
  estado: "borrador",
  seccion_id: 1,
  categoria_id: 11,
  titulo: "Supervisor de seguridad e higiene",
  descripcion_html: DESC,
  localidad_id: 5,
  precio_moneda: "USD",
  precio_desde: 2800,
  precio_hasta: 3400,
  precio_oculto: false,
  nombre_anunciante: "Logística del Sur",
  ocultar_anunciante: true,
  contacto_email: "mariela@ejemplo.com",
  contacto_telefono: null,
  redireccion_url: null,
  recibir_email: true,
  recibir_whatsapp: false,
  pedir_cv: true,
  atributos: {
    experiencia: "senior",
    jornada: "completa",
    presencialidad: "presencial",
    regimen: "rotativo_14x14",
    vacantes: 1,
    requisitos: ["Matrícula vigente"],
  },
  tipo_aviso_id: null,
  tipo_elegido_id: 2,
  pausada_por: null,
  creado_en: "2026-12-07T12:00:00Z",
  actualizado_en: "2026-12-07T12:00:00Z",
  publicado_en: null,
  vence_en: null,
  destaque_vence_en: null,
  eliminado_en: null,
  slug: null,
} as const;

describe("fichaEmpleo (Tipo, Revisar, Publicado)", () => {
  it("usa las etiquetas del catálogo y respeta la empresa confidencial", () => {
    const f = fichaEmpleo(AVISO as never, CATALOGO as never);
    expect(f).toMatchObject({
      empresa: "Empresa confidencial · Petróleo y gas",
      lugar: "Añelo (NQ)",
      experiencia: "senior",
      jornada: "completa · presencial · rotativo 14x14",
      salario: "U$S 2.800 a 3.400",
      lineaResultado: "Empresa confidencial · Añelo (NQ) · completa · rotativo 14x14",
    });
  });
  it("remoto muestra «Remoto» y sin confidencialidad muestra el nombre", () => {
    const f = fichaEmpleo(
      { ...AVISO, ocultar_anunciante: false, localidad_id: null, atributos: { ...AVISO.atributos, presencialidad: "remoto" } } as never,
      CATALOGO as never,
    );
    expect(f.lugar).toBe("Remoto");
    expect(f.empresa).toBe("Logística del Sur");
  });
});

describe("resumirAvisos (Panel)", () => {
  const SECC = [{ id: 1, slug: "empleos", nombre: "Empleos" }];
  const a = (id: number, estado: string, pausada_por: string | null = null) =>
    ({ id, estado, seccion_id: 1, titulo: `Aviso ${id}`, pausada_por, actualizado_en: "2026-12-07T12:00:00Z" }) as never;
  it("cuenta activos, deja afuera los eliminados y marca lo que requiere atención", () => {
    const r = resumirAvisos([a(1, "activa"), a(2, "pausada", "reportes"), a(3, "pausada", "moderacion"), a(4, "borrador"), a(5, "eliminada")], SECC);
    expect(JSON.stringify(r)).not.toContain("Aviso 5");
    const chips = r.pendientes.map((p) => p.chip);
    expect(chips).toEqual(expect.arrayContaining(["Pausada por denuncias", "Pausada por moderación"]));
    expect(r.pendientes.find((p) => p.titulo === "Aviso 4")?.href).toBe("/cuenta/publicar/4");
  });
  it("muestra el motivo de la moderación, y lo eliminado por ella durante 30 días (T76)", () => {
    const AHORA = Date.parse("2026-12-30T12:00:00Z");
    const mod = (id: number, estado: string, extra: object) => ({ ...(a(id, estado, "moderacion") as object), ...extra }) as never;
    const r = resumirAvisos(
      [
        mod(1, "pausada", { moderacion_motivo: "Pide dinero por adelantado" }),
        mod(2, "vencida", { moderacion_motivo: "Contacto falso" }),
        mod(3, "eliminada", { pausada_por: null, moderacion_motivo: "Discriminatorio", eliminado_en: "2026-12-20T12:00:00Z" }),
        mod(4, "eliminada", { pausada_por: null, moderacion_motivo: "Viejo", eliminado_en: "2026-11-01T12:00:00Z" }),
        mod(5, "eliminada", { pausada_por: null, moderacion_motivo: null, eliminado_en: "2026-12-29T12:00:00Z" }),
      ],
      SECC,
      AHORA,
    );
    expect(r.pendientes.map((p) => [p.titulo, p.chip])).toEqual([
      ["Aviso 1", "Pausada por moderación"],
      ["Aviso 2", "Pausada por moderación"],
      ["Aviso 3", "Eliminada por moderación"],
    ]);
    expect(r.pendientes[0]?.texto).toContain("Motivo: Pide dinero por adelantado");
    expect(r.pendientes[2]?.texto).toBe("La moderación eliminó el aviso. Motivo: Discriminatorio");
  });
});

// ------------------------------------------------------------------------------------------
/** Cliente falso: registra cada llamada en orden y responde según la tabla. */
type Respuesta = { data: unknown; error: unknown };
/** Una respuesta fija, o una cola (cada llamada toma la siguiente; la última se repite). */
function clienteDb(respuestas: Partial<Record<string, Respuesta | Respuesta[]>> = {}) {
  const llamadas: string[] = [];
  const from = (tabla: string) => {
    let op = "select";
    const q: Record<string, unknown> = {};
    const resp = () => {
      const r = respuestas[`${tabla}.${op}`];
      const uno = Array.isArray(r) ? (r.length > 1 ? r.shift() : r[0]) : r;
      return uno ?? { data: op === "update" ? { id: 7 } : null, error: null };
    };
    for (const m of ["delete", "update", "insert", "select"])
      q[m] = (...args: unknown[]) => {
        if (m !== "select" || op === "select") op = m;
        llamadas.push(`${tabla}.${m}${m === "update" || m === "insert" ? ":" + JSON.stringify(args[0]) : ""}`);
        return q;
      };
    q.eq = (c: string, v: unknown) => (llamadas.push(`${tabla}.eq:${c}=${String(v)}`), q);
    q.order = () => q;
    q.maybeSingle = async () => resp();
    q.single = async () => resp();
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve(resp()).then(ok);
    return q;
  };
  return { db: { from }, llamadas };
}

describe("server actions: solo avisos propios (IDOR) y orden de guardado", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sesion.usuario = USUARIO;
  });

  it("guardarDatos con un aviso ajeno o inexistente no toca la base", async () => {
    const { db, llamadas } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce(null);
    expect(await guardarDatos({}, formulario({ aviso: "999" }))).toEqual({ mensaje: msg("errorServidor") });
    expect(propios.leerAvisoPropio).toHaveBeenCalledWith(db, USUARIO.id, 999);
    expect(llamadas).toEqual([]);
  });

  it("guardarDatos: borra preguntas, actualiza filtrando por dueño y recién después inserta las nuevas", async () => {
    const { db, llamadas } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    await expect(guardarDatos({}, formulario())).rejects.toMatchObject({ url: "/cuenta/publicar/7/tipo" });
    const i = (p: string) => llamadas.findIndex((l) => l.startsWith(p));
    expect(i("aviso_pregunta.delete")).toBeGreaterThanOrEqual(0);
    expect(i("aviso_pregunta.delete")).toBeLessThan(i("aviso.update"));
    expect(i("aviso.update")).toBeLessThan(i("aviso_pregunta.insert"));
    expect(llamadas).toContain(`aviso.eq:anunciante_id=${USUARIO.id}`);
    // El cliente nunca fija dueño, estado ni actor.
    const update = llamadas.find((l) => l.startsWith("aviso.update"))!;
    expect(update).not.toMatch(/anunciante_id|"estado"|actor/);
  });

  it("guardarDatos: un borrador incompleto se guarda y devuelve lo que falta", async () => {
    const { db } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    const r = await guardarDatos({}, formulario({ titulo: "", requisitos: "" }));
    expect(r.guardado).toBe(true);
    expect(r.errores).toMatchObject({ titulo: msg("avisoTitulo"), "atributos.requisitos": msg("avisoRequisitos") });
  });

  it("guardarDatos traduce los errores de la base (nunca texto crudo)", async () => {
    const { db } = clienteDb({ "aviso.update": { data: null, error: { message: "aviso_redireccion_con_preguntas" } } });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    expect(await guardarDatos({}, formulario())).toEqual({ mensaje: "traducido:aviso_redireccion_con_preguntas" });
  });

  const PREVIAS = { data: [{ texto: "¿Tenés matrícula?", orden: 1 }, { texto: "¿Tenés carnet B1?", orden: 2 }], error: null };
  const REINSERCION = `aviso_pregunta.insert:${JSON.stringify([
    { aviso_id: 7, orden: 1, texto: "¿Tenés matrícula?" },
    { aviso_id: 7, orden: 2, texto: "¿Tenés carnet B1?" },
  ])}`;

  it("guardarDatos: si el update del aviso falla, las preguntas anteriores se vuelven a cargar", async () => {
    const { db, llamadas } = clienteDb({
      "aviso_pregunta.select": PREVIAS,
      "aviso.update": { data: null, error: { message: "fallo de red" } },
    });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: { ...AVISO, estado: "activa" }, preguntas: [] });
    expect(await guardarDatos({}, formulario())).toEqual({ mensaje: "traducido:fallo de red" });
    const i = (p: string) => llamadas.findIndex((l) => l.startsWith(p));
    expect(i("aviso_pregunta.select")).toBeLessThan(i("aviso_pregunta.delete"));
    expect(i("aviso_pregunta.delete")).toBeLessThan(i("aviso.update"));
    // Lo único que se inserta después de la falla son las preguntas previas, con su orden.
    expect(llamadas.filter((l) => l.startsWith("aviso_pregunta.insert"))).toEqual([REINSERCION]);
    expect(i(REINSERCION)).toBeGreaterThan(i("aviso.update"));
  });

  it("guardarDatos: si las preguntas nuevas no se cargan, vuelven las anteriores", async () => {
    const { db, llamadas } = clienteDb({
      "aviso_pregunta.select": PREVIAS,
      "aviso_pregunta.insert": [{ data: null, error: { code: "23514" } }, { data: null, error: null }],
    });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    expect(await guardarDatos({}, formulario())).toEqual({ mensaje: msg("errorServidor") });
    const inserts = llamadas.filter((l) => l.startsWith("aviso_pregunta.insert"));
    expect(inserts).toHaveLength(2);
    expect(inserts[1]).toBe(REINSERCION);
  });

  it("guardarDatos: si no se pueden leer las preguntas actuales, no borra nada", async () => {
    const { db, llamadas } = clienteDb({ "aviso_pregunta.select": { data: null, error: { code: "08006" } } });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    expect(await guardarDatos({}, formulario())).toEqual({ mensaje: msg("errorServidor") });
    expect(llamadas.some((l) => l.startsWith("aviso_pregunta.delete") || l.startsWith("aviso.update"))).toBe(false);
  });

  it("guardarDatos con redirección: borra las preguntas y no inserta ninguna", async () => {
    const { db, llamadas } = clienteDb({ "aviso_pregunta.select": PREVIAS });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    await expect(
      guardarDatos({}, formulario({ canal: "web", redireccionUrl: "https://empresa.com.ar/empleos" })),
    ).rejects.toMatchObject({ url: "/cuenta/publicar/7/tipo" });
    expect(llamadas.some((l) => l.startsWith("aviso_pregunta.delete"))).toBe(true);
    expect(llamadas.some((l) => l.startsWith("aviso_pregunta.insert"))).toBe(false);
  });

  it("publicar sin la confirmación pide marcarla", async () => {
    sesion.db = clienteDb().db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    const fd = new FormData();
    fd.set("aviso", "7");
    expect(await publicar({}, fd)).toEqual({ errores: { terminos: msg("avisoConfirmacion") } });
    expect(pub.publicarAviso).not.toHaveBeenCalled();
  });

  it("publicar muestra el mensaje del límite diario o del duplicado que devuelve la base", async () => {
    for (const clave of ["avisoLimiteDiario", "avisoDuplicado"] as const) {
      sesion.db = clienteDb().db;
      propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
      pub.publicarAviso.mockResolvedValueOnce({ ok: false, mensaje: msg(clave) });
      const fd = new FormData();
      fd.set("aviso", "7");
      fd.set("terminos", "on");
      expect(await publicar({}, fd)).toEqual({ mensaje: msg(clave) });
    }
  });

  it("publicar: con datos completos publica y lleva a «Publicado»", async () => {
    sesion.db = clienteDb().db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: AVISO, preguntas: [] });
    pub.publicarAviso.mockResolvedValueOnce({ ok: true, datos: { id: 7, codigo: "VM-0007", slug: "x-7" } });
    const fd = new FormData();
    fd.set("aviso", "7");
    fd.set("terminos", "on");
    await expect(publicar({}, fd)).rejects.toMatchObject({ url: "/cuenta/publicar/7/publicado" });
    expect(pub.publicarAviso).toHaveBeenCalledWith(expect.anything(), USUARIO.id, 7);
    // El listado y la ficha públicos se invalidan al publicar.
    expect(cache.updateTag).toHaveBeenCalledWith("avisos-publicos");
  });

  it("Mis avisos: acción sobre un aviso ajeno → mensaje genérico, sin update", async () => {
    const { db, llamadas } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce(null);
    const fd = new FormData();
    fd.set("aviso", "999");
    fd.set("accion", "eliminar");
    expect(await cambiarEstadoAviso(null, fd)).toMatchObject({ ok: false, mensaje: msg("avisoNoDisponible") });
    expect(llamadas).toEqual([]);
  });

  it("Mis avisos: lo pausado por la moderación no se reactiva", async () => {
    const { db, llamadas } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({
      aviso: { ...AVISO, estado: "pausada", pausada_por: "moderacion" },
      preguntas: [],
    });
    const fd = new FormData();
    fd.set("aviso", "7");
    fd.set("accion", "reactivar");
    expect(await cambiarEstadoAviso(null, fd)).toMatchObject({ ok: false, mensaje: msg("avisoPausadoModeracion") });
    expect(llamadas).toEqual([]);
  });

  it("Mis avisos: pausar filtra por id, dueño y estado actual, y ofrece deshacer", async () => {
    const { db, llamadas } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: { ...AVISO, estado: "activa" }, preguntas: [] });
    const fd = new FormData();
    fd.set("aviso", "7");
    fd.set("accion", "pausar");
    const r = await cambiarEstadoAviso(null, fd);
    expect(r).toMatchObject({ ok: true, deshacer: { aviso: 7, accion: "reactivar" } });
    expect(llamadas).toEqual(
      expect.arrayContaining(['aviso.update:{"estado":"pausada"}', "aviso.eq:id=7", `aviso.eq:anunciante_id=${USUARIO.id}`, "aviso.eq:estado=activa"]),
    );
  });

  // T109: renovación gratuita del Simple (los días vuelven a contar desde hoy).
  const DIA = 86_400_000;
  const renovarFd = () => {
    const fd = new FormData();
    fd.set("aviso", "7");
    fd.set("accion", "renovar");
    return fd;
  };
  const activoQueVence = (dias: number) => ({
    ...AVISO,
    estado: "activa",
    tipo_aviso_id: 1,
    vence_en: new Date(Date.now() + dias * DIA).toISOString(),
  });

  it("Mis avisos: renovar un Simple a 3 días de vencer pide solo la renovación (la fecha la pone la base)", async () => {
    const nuevo = new Date(Date.now() + 180 * DIA).toISOString();
    const { db, llamadas } = clienteDb({
      "tipo_aviso.select": { data: { precio_ars: 0 }, error: null },
      "aviso.update": { data: { vence_en: nuevo }, error: null },
    });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: activoQueVence(3), preguntas: [] });
    const r = await cambiarEstadoAviso(null, renovarFd());
    expect(r.ok).toBe(true);
    expect(r.mensaje).toContain("Renovaste «Supervisor de seguridad e higiene». Ahora vence el ");
    expect(r.deshacer).toBeNull();
    const update = llamadas.find((l) => l.startsWith("aviso.update"))!;
    // Solo `renovado_en`: ni estado, ni vence_en, ni dueño.
    expect(Object.keys(JSON.parse(update.slice("aviso.update:".length)))).toEqual(["renovado_en"]);
    expect(llamadas).toEqual(
      expect.arrayContaining(["aviso.eq:id=7", `aviso.eq:anunciante_id=${USUARIO.id}`, "aviso.eq:estado=activa"]),
    );
    expect(cache.revalidatePath).toHaveBeenCalledWith("/cuenta", "layout");
  });

  it("Mis avisos: lejos del vencimiento, pago, vencido o pausado no se renueva (sin update)", async () => {
    const casos = [
      { aviso: activoQueVence(30), precio: 0 },
      { aviso: activoQueVence(3), precio: 18000 },
      { aviso: activoQueVence(-1), precio: 0 },
      { aviso: { ...activoQueVence(3), estado: "pausada" }, precio: 0 },
    ];
    for (const c of casos) {
      const { db, llamadas } = clienteDb({ "tipo_aviso.select": { data: { precio_ars: c.precio }, error: null } });
      sesion.db = db;
      propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: c.aviso, preguntas: [] });
      expect(await cambiarEstadoAviso(null, renovarFd())).toMatchObject({
        ok: false,
        mensaje: msg("avisoRenovacionNoDisponible"),
      });
      expect(llamadas.some((l) => l.startsWith("aviso.update"))).toBe(false);
    }
  });

  it("Mis avisos: si la base rechaza la renovación, se muestra el mensaje propio (nunca el crudo)", async () => {
    const { db } = clienteDb({
      "tipo_aviso.select": { data: { precio_ars: 0 }, error: null },
      "aviso.update": { data: null, error: { message: "aviso_renovacion_no_disponible" } },
    });
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce({ aviso: activoQueVence(3), preguntas: [] });
    expect(await cambiarEstadoAviso(null, renovarFd())).toMatchObject({
      ok: false,
      mensaje: msg("avisoRenovacionNoDisponible"),
    });
  });

  it("Mis avisos: renovar un aviso ajeno → mensaje genérico, sin tocar la base", async () => {
    const { db, llamadas } = clienteDb();
    sesion.db = db;
    propios.leerAvisoPropio.mockResolvedValueOnce(null);
    expect(await cambiarEstadoAviso(null, renovarFd())).toMatchObject({ ok: false, mensaje: msg("avisoNoDisponible") });
    expect(llamadas).toEqual([]);
  });

  it("sin sesión, las acciones mandan a ingresar", async () => {
    sesion.usuario = null;
    await expect(guardarDatos({}, formulario())).rejects.toMatchObject({ url: expect.stringContaining("/cuenta/ingresar") });
  });
});
