import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validarAviso, type EntradaAviso, type OpcionesValidacion } from "./aviso";
import { DEFINICION_EMPLEOS, LISTAS_EMPLEOS_SEMBRADAS } from "./empleos";
import { msg } from "./mensajes";

const OP: OpcionesValidacion = {
  modo: "publicar",
  listas: LISTAS_EMPLEOS_SEMBRADAS,
  categorias: [1, 2, 3],
  tipos: ["simple", "destacado", "premium"],
  tipoPermiteWhatsapp: false,
};

const COMPLETO: EntradaAviso = {
  titulo: "  Operador   de equipos de perforación ",
  descripcionHtml: "<p>Buscamos operador con experiencia en equipos de perforación para Añelo.</p>",
  categoriaId: "1",
  localidadId: "7",
  precioMoneda: "ARS",
  precioDesde: "1.800.000",
  precioHasta: "2400000",
  nombreAnunciante: "Petro Servicios SA",
  contactoEmail: " RRHH@Petro.com.ar ",
  recibirEmail: "on",
  atributos: {
    experiencia: "semi_senior",
    jornada: "completa",
    regimen: "rotativo_14x14",
    presencialidad: "presencial",
    vacantes: "3",
    tareas: "Operar el equipo\n\nControlar parámetros\n",
    requisitos: "Experiencia de 3 años",
    beneficios: ["Alojamiento", "Viáticos"],
  },
  conPreguntas: "on",
  preguntas: ["¿Tenés carnet profesional?", "  "],
  tipoElegido: "simple",
  terminos: "on",
};

const validar = (e: EntradaAviso, op: Partial<OpcionesValidacion> = {}) =>
  validarAviso(DEFINICION_EMPLEOS, e, { ...OP, ...op });

function errores(e: EntradaAviso, op: Partial<OpcionesValidacion> = {}) {
  const r = validar(e, op);
  return r.ok ? {} : r.errores;
}

describe("Empleos: aviso completo", () => {
  it("valida y normaliza a columnas de la base", () => {
    const r = validar(COMPLETO);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.fila).toMatchObject({
      titulo: "Operador de equipos de perforación",
      categoria_id: 1,
      localidad_id: 7,
      precio_moneda: "ARS",
      precio_desde: 1800000,
      precio_hasta: 2400000,
      contacto_email: "rrhh@petro.com.ar",
      recibir_email: true,
      recibir_whatsapp: false,
      redireccion_url: null,
      atributos: {
        experiencia: "semi_senior",
        jornada: "completa",
        regimen: "rotativo_14x14",
        presencialidad: "presencial",
        vacantes: 3,
        tareas: ["Operar el equipo", "Controlar parámetros"],
        beneficios: ["Alojamiento", "Viáticos"],
      },
    });
    expect(r.datos.preguntas).toEqual(["¿Tenés carnet profesional?"]);
    expect(r.datos.tipoElegido).toBe("simple");
  });

  it("sanea la descripción en el servidor (sin scripts ni enlaces)", () => {
    const r = validar({
      ...COMPLETO,
      descripcionHtml: `<p onclick="x()">Buscamos operador <a href="https://x">con experiencia</a> para Añelo, Neuquén.</p><script>alert(1)</script>`,
    });
    expect(r.ok && r.datos.fila.descripcion_html).toBe("<p>Buscamos operador con experiencia para Añelo, Neuquén.</p>");
  });

  it("el largo de la descripción se mide sin etiquetas", () => {
    expect(errores({ ...COMPLETO, descripcionHtml: `<p><b>${"x".repeat(10)}</b></p>${"<br>".repeat(50)}` })).toEqual({
      descripcionHtml: msg("avisoDescripcion"),
    });
  });
});

describe("Empleos: obligatorios al publicar, con los textos del PRD §6.3", () => {
  it("formulario vacío", () => {
    expect(errores({})).toEqual({
      titulo: "Escribí el título del puesto (mínimo 5 caracteres).",
      descripcionHtml: "Contá un poco más: la descripción necesita al menos 40 caracteres.",
      categoriaId: "Elegí un sector.",
      "atributos.experiencia": msg("avisoExperiencia"),
      "atributos.jornada": msg("avisoJornada"),
      "atributos.presencialidad": msg("avisoPresencialidad"),
      "atributos.requisitos": msg("avisoRequisitos"),
      localidadId: "Elegí una localidad.",
      nombreAnunciante: "Escribí el nombre de la empresa.",
      contactoEmail: "Escribí un mail válido, por ejemplo nombre@empresa.com.",
      recibirEmail: "Elegí al menos una forma de recibir postulaciones.",
      tipoElegido: msg("avisoTipo"),
      terminos: "Aceptá las condiciones para publicar.",
    });
  });

  it("como borrador, vacío es válido (nada obligatorio)", () => {
    expect(validar({}, { modo: "borrador" }).ok).toBe(true);
  });

  it("como borrador igual controla el formato", () => {
    expect(errores({ titulo: "x".repeat(81), contactoEmail: "mal", atributos: { jornada: "x" } }, { modo: "borrador" })).toEqual({
      titulo: msg("avisoTituloLargo"),
      contactoEmail: msg("avisoMail"),
      "atributos.jornada": msg("avisoOpcionInvalida"),
    });
  });

  it("título: mínimo 5 y máximo 80 (diseño)", () => {
    expect(errores({ ...COMPLETO, titulo: "Abcd" })).toEqual({ titulo: msg("avisoTitulo") });
    expect(errores({ ...COMPLETO, titulo: "x".repeat(80) })).toEqual({});
    expect(errores({ ...COMPLETO, titulo: "x".repeat(81) })).toEqual({ titulo: msg("avisoTituloLargo") });
  });

  it("descripción: máximo 5.000", () => {
    expect(errores({ ...COMPLETO, descripcionHtml: "x".repeat(5001) })).toEqual({
      descripcionHtml: msg("avisoDescripcionLarga"),
    });
  });
});

describe("Empleos: listas y rubros", () => {
  it("rechaza claves fuera de la lista vigente", () => {
    expect(errores({ ...COMPLETO, atributos: { ...(COMPLETO.atributos as object), experiencia: "gurú" } })).toEqual({
      "atributos.experiencia": msg("avisoOpcionInvalida"),
    });
  });

  it("una opción dada de baja (no vigente) ya no vale", () => {
    expect(errores(COMPLETO, { listas: { ...LISTAS_EMPLEOS_SEMBRADAS, empleo_regimen: ["dias_fijos"] } })).toEqual({
      "atributos.regimen": msg("avisoOpcionInvalida"),
    });
  });

  it("rechaza un rubro de otra sección", () => {
    expect(errores({ ...COMPLETO, categoriaId: "99" })).toEqual({ categoriaId: msg("avisoSector") });
    expect(errores({ ...COMPLETO, categoriaId: "1; drop table aviso" })).toEqual({ categoriaId: msg("avisoSector") });
  });

  it("ignora atributos que la definición no conoce", () => {
    const r = validar({ ...COMPLETO, atributos: { ...(COMPLETO.atributos as object), anunciante_id: "otro" } });
    expect(r.ok && r.datos.fila.atributos).not.toHaveProperty("anunciante_id");
  });

  it("vacantes entre 1 y 99", () => {
    for (const v of ["0", "100", "-1", "2.5", "x"])
      expect(errores({ ...COMPLETO, atributos: { ...(COMPLETO.atributos as object), vacantes: v } })).toEqual({
        "atributos.vacantes": msg("avisoVacantes"),
      });
  });

  it("listas de líneas: hasta 20 de hasta 200 caracteres", () => {
    const a = COMPLETO.atributos as object;
    expect(errores({ ...COMPLETO, atributos: { ...a, tareas: Array(21).fill("x") } })).toEqual({
      "atributos.tareas": msg("avisoDemasiadosItems"),
    });
    expect(errores({ ...COMPLETO, atributos: { ...a, beneficios: ["x".repeat(201)] } })).toEqual({
      "atributos.beneficios": msg("avisoItemLargo"),
    });
  });
});

describe("Empleos: ubicación", () => {
  it("remoto: no pide localidad y la descarta (PRD §6.3)", () => {
    const r = validar({
      ...COMPLETO,
      localidadId: "7",
      atributos: { ...(COMPLETO.atributos as object), presencialidad: "remoto" },
    });
    expect(r.ok && r.datos.fila.localidad_id).toBeNull();
    expect(
      errores({ ...COMPLETO, localidadId: "", atributos: { ...(COMPLETO.atributos as object), presencialidad: "remoto" } }),
    ).toEqual({});
  });

  it("presencial o híbrido sin localidad: error", () => {
    expect(
      errores({ ...COMPLETO, localidadId: "", atributos: { ...(COMPLETO.atributos as object), presencialidad: "hibrido" } }),
    ).toEqual({ localidadId: msg("avisoLocalidad") });
  });
});

describe("Empleos: salario (opcional)", () => {
  it("sin importes es válido", () => {
    expect(errores({ ...COMPLETO, precioDesde: "", precioHasta: "" })).toEqual({});
  });

  it("hasta menor que desde", () => {
    expect(errores({ ...COMPLETO, precioDesde: "3000", precioHasta: "2800" })).toEqual({
      precioHasta: "El importe hasta no puede ser menor al desde.",
    });
  });

  it("solo dígitos (se aceptan puntos de miles)", () => {
    expect(errores({ ...COMPLETO, precioDesde: "1,5 millones" })).toEqual({ precioDesde: "Escribí el importe desde." });
    expect(errores({ ...COMPLETO, precioHasta: "-5" })).toEqual({ precioHasta: "Escribí el importe hasta." });
  });

  it("moneda ARS o USD", () => {
    const r = validar({ ...COMPLETO, precioMoneda: "usd" });
    expect(r.ok && r.datos.fila.precio_moneda).toBe("USD");
    expect(errores({ ...COMPLETO, precioMoneda: "EUR" })).toEqual({ precioMoneda: msg("avisoOpcionInvalida") });
  });
});

describe("Empleos: empresa y postulación", () => {
  it("empresa confidencial: se guarda el nombre real y la marca", () => {
    const r = validar({ ...COMPLETO, ocultarAnunciante: "on" });
    expect(r.ok && r.datos.fila).toMatchObject({ nombre_anunciante: "Petro Servicios SA", ocultar_anunciante: true });
  });

  it("teléfono opcional; si viene, con 8 dígitos o más", () => {
    expect(errores({ ...COMPLETO, contactoTelefono: "299 1234" })).toEqual({
      contactoTelefono: "Escribí un teléfono con código de área.",
    });
    expect(errores({ ...COMPLETO, contactoTelefono: "(0299) 15-412-3456" })).toEqual({});
  });

  it("redirección: pide la URL y apaga canales, CV y preguntas", () => {
    expect(errores({ ...COMPLETO, redirigir: "on", redireccionUrl: "" })).toEqual({
      redireccionUrl: "Escribí la dirección completa, que empiece con https://.",
    });
    for (const url of ["javascript:alert(1)", "www.empresa.com", "https://sinpunto"])
      expect(errores({ ...COMPLETO, redirigir: "on", redireccionUrl: url })).toEqual({ redireccionUrl: msg("avisoUrl") });
    const r = validar({
      ...COMPLETO,
      redirigir: "on",
      redireccionUrl: "https://empresa.com/empleos",
      recibirEmail: "",
      pedirCv: "on",
    });
    expect(r.ok && r.datos).toMatchObject({
      fila: { redireccion_url: "https://empresa.com/empleos", recibir_email: false, pedir_cv: false },
      preguntas: [],
    });
  });

  it("sin redirección la URL se descarta", () => {
    const r = validar({ ...COMPLETO, redireccionUrl: "https://empresa.com" });
    expect(r.ok && r.datos.fila.redireccion_url).toBeNull();
  });

  it("WhatsApp con un tipo que no lo permite (Simple)", () => {
    expect(errores({ ...COMPLETO, recibirWhatsapp: "on" })).toEqual({
      recibirWhatsapp: "Con Aviso Simple las postulaciones llegan solo por mail: dejá marcado Mail.",
    });
    expect(errores({ ...COMPLETO, recibirWhatsapp: "on" }, { tipoPermiteWhatsapp: true })).toEqual({});
  });

  it("preguntas: activadas sin ninguna, más de 5 o muy largas", () => {
    expect(errores({ ...COMPLETO, preguntas: ["", " "] })).toEqual({
      preguntas: "Escribí al menos una pregunta o apagá esta opción.",
    });
    expect(errores({ ...COMPLETO, preguntas: ["1", "2", "3", "4", "5", "6"] })).toEqual({
      preguntas: msg("avisoPreguntasMax"),
    });
    expect(errores({ ...COMPLETO, preguntas: ["x".repeat(201)] })).toEqual({ preguntas: msg("avisoPreguntaLarga") });
    const r = validar({ ...COMPLETO, preguntas: ["1", "2", "3", "4", "5"] });
    expect(r.ok && r.datos.preguntas).toHaveLength(5);
  });

  it("preguntas apagadas: se descartan", () => {
    const r = validar({ ...COMPLETO, conPreguntas: "", preguntas: ["algo"] });
    expect(r.ok && r.datos.preguntas).toEqual([]);
  });

  it("tipo de aviso inexistente", () => {
    expect(errores({ ...COMPLETO, tipoElegido: "oro" })).toEqual({ tipoElegido: msg("avisoTipo") });
  });
});

describe("la definición coincide con la sembrada en la base (seccion_campo)", () => {
  // Busca la migración que siembra seccion_campo y compara fila por fila.
  const dir = join(__dirname, "../../../supabase/migrations");
  // En orden de aplicación (el nombre empieza con el timestamp).
  const sql = readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");
  const filas = [...sql.matchAll(/\('empleos',\s*'(\w+)',\s*'(\w+)',\s*(null|'\w+'),\s*(true|false)\b[^)]*\)/g)].map(
    (m) => ({ clave: m[1], tipo: m[2], lista: m[3] === "null" ? undefined : m[3]!.slice(1, -1), obligatorio: m[4] === "true" }),
  );
  // Migraciones posteriores que cambian la obligatoriedad (p. ej. 20261209120000: requisitos).
  const CAMBIOS =
    /update public\.seccion_campo\s+set obligatorio = (true|false)\s+where clave = '(\w+)'\s+and seccion_id = \(select id from public\.seccion where slug = 'empleos'\)/g;
  for (const m of sql.matchAll(CAMBIOS)) {
    const fila = filas.find((f) => f.clave === m[2]);
    if (fila) fila.obligatorio = m[1] === "true";
  }

  // La app puede ser MÁS estricta que la base, nunca menos. Las diferencias quedan listadas acá.
  const MAS_ESTRICTOS_EN_LA_APP: string[] = [];

  it("lee el cambio de «Qué buscamos» a obligatorio", () => {
    expect([...sql.matchAll(CAMBIOS)].map((m) => `${m[2]}=${m[1]}`)).toContain("requisitos=true");
    expect(filas.find((f) => f.clave === "requisitos")?.obligatorio).toBe(true);
  });

  it("mismos atributos, tipos, listas y obligatoriedad", () => {
    expect(filas).toEqual(
      DEFINICION_EMPLEOS.atributos.map((a) => ({
        clave: a.clave,
        tipo: a.tipo,
        lista: "lista" in a ? a.lista : undefined,
        obligatorio: a.obligatorio && !MAS_ESTRICTOS_EN_LA_APP.includes(a.clave),
      })),
    );
  });

  it("lo obligatorio en la base también lo es en la app", () => {
    for (const f of filas.filter((x) => x.obligatorio))
      expect(DEFINICION_EMPLEOS.atributos.find((a) => a.clave === f.clave)?.obligatorio).toBe(true);
    for (const clave of MAS_ESTRICTOS_EN_LA_APP)
      expect(DEFINICION_EMPLEOS.atributos.find((a) => a.clave === clave)?.obligatorio).toBe(true);
  });

  it("la lista de presencialidad está sembrada con las mismas claves", () => {
    for (const clave of LISTAS_EMPLEOS_SEMBRADAS.empleo_presencialidad)
      expect(sql).toMatch(new RegExp(`\\('empleo_presencialidad',\\s*'${clave}'`));
  });
});
