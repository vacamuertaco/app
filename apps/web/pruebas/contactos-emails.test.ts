import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg, msgCon } from "@vm/validacion";

/*
 * T61/T62 · Emails de contacto: lo que ve el anunciante («Nuevo interesado») y quien contactó
 * (confirmación), escapado de HTML, mailto sin inyección de cabeceras, Reply-To al interesado y
 * cola con mensajes mínimos (sin datos personales).
 */

vi.mock("server-only", () => ({}));
const base = vi.hoisted(() => ({ rpc: vi.fn(), crear: vi.fn() }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: base.crear }));
vi.mock("@/lib/cuenta/origen", () => ({ origenSitio: () => "https://vacamuerta.co" }));

const { emailNuevoInteresado, emailConfirmacionContacto, mailtoResponder, ACCION_PRINCIPAL_INTERESADO } = await import("../lib/emails/contactos");
const { armarEmail, procesarCola } = await import("../lib/emails/cola");
const { enviarConBrevo } = await import("../lib/emails/brevo");

const ORIGEN = "https://vacamuerta.co";
const BASE = {
  anunciante: "Petrolera <Norte>",
  titulo: "Operador de grúa",
  codigo: "VM-0042",
  medio: "postulacion" as const,
  nombre: "Lucía",
  email: "lucia@ejemplo.com",
  telefono: "299 555 0101",
  mensaje: "Hola\nsoy <b>Lucía</b>",
  conCv: true,
  respuestas: [
    { pregunta: "¿Tenés carnet?", respuesta: true },
    { pregunta: "¿Podés rotar 14x14?", respuesta: false },
  ],
};

describe("email «Nuevo interesado»", () => {
  it("copia la estructura del diseño: medio, CV en el panel, resumen de preguntas y mensaje", () => {
    const e = emailNuevoInteresado(BASE, ORIGEN);
    expect(e.asunto).toBe("Nuevo interesado en «Operador de grúa»");
    for (const t of ["Formulario del aviso", "Adjunto en tu panel", "1 de 2 respondidas «Sí»", "Mensaje de Lucía", "Preguntas de filtro", "VM-0042"]) {
      expect(e.html).toContain(t);
    }
    // PRD §13.2: nombre, mail y teléfono van en el aviso al anunciante.
    expect(e.html).toContain("lucia@ejemplo.com");
    expect(e.html).toContain("299 555 0101");
    expect(e.texto).toContain("¿Podés rotar 14x14?: No");
  });

  it("escapa todo lo que escribe una persona (XSS en mensaje, nombre, preguntas y títulos)", () => {
    const e = emailNuevoInteresado(
      { ...BASE, nombre: '<img src=x onerror=alert(1)>', titulo: "</td><script>alert(2)</script>", mensaje: '<script>alert(3)</script>"\'', respuestas: [{ pregunta: "<i>x</i>", respuesta: true }] },
      ORIGEN,
    );
    expect(e.html).not.toMatch(/<script>alert/);
    expect(e.html).not.toContain("<img src=x");
    expect(e.html).not.toContain("<i>x</i>");
    expect(e.html).toContain("&lt;script&gt;alert(3)&lt;/script&gt;");
  });

  it("el botón es «Ver interesado» y lleva a la bandeja con ese contacto abierto (T63)", () => {
    expect(ACCION_PRINCIPAL_INTERESADO.texto()).toBe("Ver interesado");
    const e = emailNuevoInteresado({ ...BASE, contactoId: 321 }, ORIGEN);
    expect(e.html).toContain("Ver interesado");
    expect(e.html).toContain(`${ORIGEN}/cuenta/interesados?ver=321`);
    expect(e.texto).toContain(`Ver interesado: ${ORIGEN}/cuenta/interesados?ver=321`);
    expect(e.html).not.toContain("mailto:");
    // El correo del interesado sigue sin ir en ningún enlace: solo se ve como dato y en Reply-To (Brevo).
    expect(e.html).not.toMatch(/href="[^"]*lucia@ejemplo\.com/);
  });

  it("sin id del contacto (o con uno inválido) el botón lleva a la bandeja, sin parámetros", () => {
    for (const contactoId of [undefined, null, 0, -4, 1.5, Number.NaN]) {
      expect(ACCION_PRINCIPAL_INTERESADO.enlace({ contactoId }, `${ORIGEN}/`)).toBe(`${ORIGEN}/cuenta/interesados`);
    }
  });

  it("consulta (formulario): título propio y sin CV ni preguntas", () => {
    const e = emailNuevoInteresado({ ...BASE, medio: "formulario", conCv: false, respuestas: [], telefono: null }, ORIGEN);
    expect(e.html).toContain("Lucía te escribió por tu aviso");
    expect(e.html).not.toContain("Adjunto en tu panel");
    expect(e.html).not.toContain("Preguntas de filtro");
  });
});

describe("mailto «Responder»: sin inyección de cabeceras", () => {
  it("saltos de línea, comas y parámetros extra del correo o del título no llegan al enlace", () => {
    const m = mailtoResponder("a@b.com\r\nBcc: victima@x.com?cc=otro@x.com", "Hola\r\nBcc: x@y.com&body=hola");
    expect(m).not.toMatch(/[\r\n]/);
    expect(m).not.toContain("%0D");
    expect(m).not.toContain("%0A");
    expect(m.split("?")).toHaveLength(2);
    expect(m.startsWith("mailto:a@b.comBcc")).toBe(true);
    expect(m).not.toMatch(/[,;]/);
    expect(new URL(m).searchParams.get("cc")).toBeNull();
  });

  it("recorta títulos larguísimos", () => {
    expect(decodeURIComponent(mailtoResponder("a@b.com", "x".repeat(500)).split("subject=")[1]!).length).toBeLessThanOrEqual(150);
  });
});

describe("email de confirmación a quien contactó", () => {
  it("postulación: enlace a la ficha del empleo", () => {
    const e = emailConfirmacionContacto({ titulo: "Operador de grúa", codigo: "VM-0042", medio: "postulacion", rutaFicha: "/empleo/ofertas/operador-42/" }, ORIGEN);
    expect(e.asunto).toBe("Recibimos tu postulación a «Operador de grúa»");
    expect(e.html).toContain("https://vacamuerta.co/empleo/ofertas/operador-42/");
    expect(e.html).toContain(msg("emailConfirmacionTitulo"));
  });

  it("consulta: sin enlace; el enlace solo puede ser una ruta del sitio", () => {
    const c = emailConfirmacionContacto({ titulo: "Depto", codigo: null, medio: "formulario", rutaFicha: "https://malo.com/" }, ORIGEN);
    expect(c.html).not.toContain("malo.com");
    expect(c.asunto).toBe("Enviamos tu consulta por «Depto»");
  });
});

describe("armarEmail (mensajes de la cola)", () => {
  const nuevo = {
    destinatario: "anunciante@empresa.com",
    anunciante: "Empresa",
    titulo: "Operador",
    codigo: "VM-1",
    medio: "postulacion",
    nombre: "Lucía",
    email: "lucia@ejemplo.com",
    telefono: "299 555 0101",
    mensaje: null,
    con_cv: true,
    respuestas: [{ pregunta: "¿Carnet?", respuesta: true }],
  };

  it("contacto_nuevo: al anunciante, con Reply-To al interesado", () => {
    const e = armarEmail("contacto_nuevo", nuevo, ORIGEN);
    expect(e?.para.email).toBe("anunciante@empresa.com");
    expect(e?.responderA).toEqual({ email: "lucia@ejemplo.com", nombre: "Lucía" });
    expect(e?.etiqueta).toBe("contacto_nuevo");
  });

  it("contacto_confirmacion: a quien contactó, sin Reply-To", () => {
    const e = armarEmail("contacto_confirmacion", { destinatario: "lucia@ejemplo.com", titulo: "Operador", codigo: "VM-1", medio: "postulacion", aviso_id: 42, slug: "operador-42" }, ORIGEN);
    expect(e?.para.email).toBe("lucia@ejemplo.com");
    expect(e?.responderA).toBeUndefined();
    expect(e?.html).toContain("/empleo/ofertas/operador-42/");
  });

  it("contacto_confirmacion nunca lleva el nombre escrito en el formulario: ni en el HTML, ni en el texto, ni como nombre del destinatario", () => {
    const nombres = ["Lucía Gómez", "Lucía"];
    // Aunque un mensaje de la cola (o una base vieja) todavía trajera `nombre`, se ignora.
    for (const medio of ["postulacion", "formulario"] as const) {
      const e = armarEmail(
        "contacto_confirmacion",
        { destinatario: "lucia@ejemplo.com", nombre: "Lucía Gómez", titulo: "Operador", codigo: "VM-1", medio, aviso_id: 42, slug: "operador-42" },
        ORIGEN,
      );
      expect(e).not.toBeNull();
      for (const n of nombres) {
        expect(e!.html).not.toContain(n);
        expect(e!.texto).not.toContain(n);
        expect(e!.asunto).not.toContain(n);
      }
      expect(e!.para).toEqual({ email: "lucia@ejemplo.com" });
      expect(e!.para.nombre).toBeUndefined();
      // El saludo es el que no lleva nombre.
      expect(e!.texto).toContain(msgCon("emailConfirmacionCuerpo", { titulo: "Operador" }));
      expect(e!.texto).not.toMatch(/^Hola /m);
    }
  });

  it("en Brevo, la confirmación sale sin «name» en el destinatario y sin el nombre en el contenido", async () => {
    const e = armarEmail(
      "contacto_confirmacion",
      { destinatario: "lucia@ejemplo.com", nombre: "Lucía Gómez", titulo: "Operador", codigo: "VM-1", medio: "postulacion", aviso_id: 42, slug: "operador-42" },
      ORIGEN,
    )!;
    const fetchFalso = vi.fn(async () => ({ ok: true, status: 201 }) as Response);
    await enviarConBrevo(e, { clave: "k", remitente: { email: "no@vacamuerta.co", nombre: "vacamuerta.co" }, fetch: fetchFalso as never });
    const cuerpo = JSON.parse(String((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(cuerpo.to).toEqual([{ email: "lucia@ejemplo.com" }]);
    expect(cuerpo.replyTo).toBeUndefined();
    expect(JSON.stringify(cuerpo)).not.toContain("Lucía");
  });

  it("el email al anunciante no cambia: sigue llevando el nombre y el Reply-To de quien contactó", () => {
    const e = armarEmail("contacto_nuevo", nuevo, ORIGEN)!;
    expect(e.html).toContain("Lucía");
    expect(e.texto).toContain("Lucía");
    expect(e.responderA?.nombre).toBe("Lucía");
  });

  it("datos que no sirven (sin destinatario, correo roto, medio raro, tipo desconocido) se descartan", () => {
    expect(armarEmail("contacto_nuevo", { ...nuevo, destinatario: null }, ORIGEN)).toBeNull();
    expect(armarEmail("contacto_nuevo", { ...nuevo, email: "no-es-un-correo" }, ORIGEN)).toBeNull();
    expect(armarEmail("contacto_nuevo", { ...nuevo, medio: "otro" }, ORIGEN)).toBeNull();
    expect(armarEmail("contacto_confirmacion", { medio: "formulario" }, ORIGEN)).toBeNull();
    expect(armarEmail("algo_raro", nuevo, ORIGEN)).toBeNull();
    expect(armarEmail(null, nuevo, ORIGEN)).toBeNull();
    expect(armarEmail("contacto_nuevo", "texto", ORIGEN)).toBeNull();
  });
});

describe("Brevo: Reply-To y cabeceras", () => {
  it("manda replyTo con el correo del interesado y limpia saltos de línea del nombre y del asunto", async () => {
    const fetchFalso = vi.fn(async () => ({ ok: true, status: 201 }) as Response);
    await enviarConBrevo(
      { para: { email: "a@b.com" }, asunto: "Hola\r\nBcc: x@y.com", html: "<p>x</p>", texto: "x", responderA: { email: "i@j.com", nombre: "Lu\r\nBcc: z@z.com" }, etiqueta: "t" },
      { clave: "k", remitente: { email: "no@vacamuerta.co", nombre: "vacamuerta.co" }, fetch: fetchFalso as never },
    );
    const cuerpo = JSON.parse(String((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(cuerpo.replyTo.email).toBe("i@j.com");
    expect(cuerpo.replyTo.name).not.toMatch(/[\r\n]/);
    expect(cuerpo.subject).not.toMatch(/[\r\n]/);
  });
});

describe("cola", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BREVO_API_KEY = "clave-brevo-de-prueba";
    base.crear.mockReturnValue({ rpc: base.rpc });
  });

  it("sin BREVO_API_KEY no lee la cola (los mensajes esperan)", async () => {
    delete process.env.BREVO_API_KEY;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await procesarCola(5)).toMatchObject({ ok: false, error: "sin_proveedor" });
    expect(base.rpc).not.toHaveBeenCalled();
  });

  it("envía lo que sirve, descarta lo que ya no corresponde y no loguea datos personales", async () => {
    const enviar = vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, status: 201 } as Response);
    const logs = vi.spyOn(console, "error").mockImplementation(() => undefined);
    base.rpc.mockImplementation(async (nombre: string) => {
      if (nombre === "email_cola_leer") {
        return {
          data: base.rpc.mock.calls.filter((c) => c[0] === "email_cola_leer").length === 1
            ? [
                { msg_id: 1, tipo: "contacto_confirmacion", intentos: 1, datos: { destinatario: "lucia@ejemplo.com", nombre: "Lucía", titulo: "T", codigo: "VM-1", medio: "formulario" } },
                { msg_id: 2, tipo: "contacto_nuevo", intentos: 1, datos: { destinatario: null } },
              ]
            : [],
          error: null,
        };
      }
      return { data: true, error: null };
    });
    const r = await procesarCola(10);
    expect(r).toEqual({ ok: true, cuenta: { enviados: 1, descartados: 1, archivados: 0, pendientes: 0 } });
    expect(base.rpc).toHaveBeenCalledWith("email_cola_borrar", { p_msg_id: 1 });
    expect(base.rpc).toHaveBeenCalledWith("email_cola_borrar", { p_msg_id: 2 });
    expect(JSON.stringify(logs.mock.calls)).not.toContain("ejemplo.com");
    enviar.mockRestore();
  });
});
