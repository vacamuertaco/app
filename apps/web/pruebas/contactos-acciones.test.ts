import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * T61/T62 · Acción de servidor de consultas y postulaciones: validación con los mismos esquemas,
 * reCAPTCHA, límites que fallan cerrado, deduplicación, CV y emails. La base y el Storage son dobles.
 */

vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({
  despues: [] as (() => Promise<void> | void)[],
  rpc: vi.fn(),
  aviso: vi.fn(),
  limites: vi.fn(),
  ip: vi.fn(),
  procesarCola: vi.fn(),
  cv: {
    tokenCvValido: vi.fn(),
    reclamarCv: vi.fn(),
    descartarCv: vi.fn(),
    prepararSubidaCv: vi.fn(),
  },
}));
vi.mock("next/server", () => ({ after: (f: () => Promise<void> | void) => void m.despues.push(f) }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({ rpc: m.rpc }) }));
vi.mock("@/lib/cuenta/limitador", () => ({
  claveLimite: (...p: string[]) => p.join("|"),
  consumirTodos: m.limites,
  ipCliente: m.ip,
}));
vi.mock("@/lib/contactos/aviso", () => ({ leerAvisoParaContacto: m.aviso }));
vi.mock("@/lib/contactos/cv", () => m.cv);
vi.mock("@/lib/emails/cola", () => ({ procesarCola: m.procesarCola }));
process.env.SUPABASE_SERVICE_ROLE_KEY = "clave-de-prueba-solo-para-tests";
delete process.env.RECAPTCHA_SITE_KEY;
delete process.env.RECAPTCHA_SECRET_KEY;
delete process.env.VERCEL_ENV;

const { enviarAlAnunciante, pedirSubidaCv } = await import("../app/(sitio)/_contactos/acciones");
const { TOPES_DIARIOS_CONTACTO } = await import("../lib/contactos/topes");

const INICIAL = { estado: "inicial" as const };
const CONSULTA = { id: 5, codigo: "VM-0005", titulo: "Depto", seccion: "inmuebles", medio: "formulario" as const, redireccion: false, pedirCv: false, preguntas: [] };
const EMPLEO = {
  id: 7,
  codigo: "VM-0007",
  titulo: "Operador",
  seccion: "empleos",
  medio: "postulacion" as const,
  redireccion: false,
  pedirCv: true,
  preguntas: [
    { id: 11, texto: "¿Carnet?" },
    { id: 12, texto: "¿Rotás?" },
  ],
};

function form(campos: Record<string, string | undefined>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) if (v !== undefined) fd.set(k, v);
  return fd;
}
const consulta = (extra: Record<string, string | undefined> = {}) =>
  form({ avisoId: "5", nombre: "Lucía Gómez", email: "Lucia@Ejemplo.com", telefono: "", mensaje: "¿Sigue disponible?", recaptcha: "clave-de-prueba", ...extra });
const postulacion = (extra: Record<string, string | undefined> = {}) =>
  form({
    avisoId: "7",
    nombre: "Lucía Gómez",
    email: "lucia@ejemplo.com",
    telefono: "299 555 0101",
    mensaje: "",
    pregunta_11: "si",
    pregunta_12: "no",
    cvToken: "token-cv",
    recaptcha: "clave-de-prueba",
    ...extra,
  });

beforeEach(() => {
  vi.clearAllMocks();
  m.despues.length = 0;
  m.aviso.mockResolvedValue(CONSULTA);
  m.ip.mockResolvedValue("203.0.113.9");
  m.limites.mockResolvedValue({ permitido: true, reintentarEn: 0 });
  m.rpc.mockResolvedValue({ data: [{ resultado: "ok", contacto_id: 1, confirmacion: true }], error: null });
  m.cv.tokenCvValido.mockReturnValue(true);
  m.cv.reclamarCv.mockResolvedValue({ ok: true, ruta: "7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf", nombre: "cv.pdf", bytes: 1234 });
  m.cv.descartarCv.mockResolvedValue(undefined);
  m.procesarCola.mockResolvedValue({ ok: true, cuenta: {} });
});

describe("consulta (Inmuebles, Vehículos, Servicios)", () => {
  it("guarda el contacto, deja el correo en minúsculas, no manda el mensaje en claro como huella y avisa por email al terminar", async () => {
    const r = await enviarAlAnunciante(INICIAL, consulta());
    expect(r).toEqual({ estado: "enviado", confirmacion: true });
    const args = m.rpc.mock.calls[0]![1];
    expect(m.rpc.mock.calls[0]![0]).toBe("contacto_crear");
    expect(args).toMatchObject({ p_aviso_id: 5, p_medio: "formulario", p_nombre: "Lucía Gómez", p_email: "lucia@ejemplo.com", p_telefono: "", p_respuestas: [], p_cv_ruta: null });
    expect(args.p_huella_mensaje).toMatch(/^[A-Za-z0-9_-]{20,}$/);
    expect(args.p_huella_mensaje).not.toContain("disponible");
    // Los emails salen después de responder (sin esperar al cron diario).
    expect(m.despues).toHaveLength(1);
    await m.despues[0]!();
    expect(m.procesarCola).toHaveBeenCalled();
  });

  it("la sección es un dato: Servicios y Vehículos usan el mismo camino", async () => {
    m.aviso.mockResolvedValue({ ...CONSULTA, seccion: "servicios" });
    expect(await enviarAlAnunciante(INICIAL, consulta())).toEqual({ estado: "enviado", confirmacion: true });
    expect(m.rpc.mock.calls[0]![1]).toMatchObject({ p_medio: "formulario" });
  });

  it("valida con las mismas reglas del cliente y no toca el limitador ni la base si falla", async () => {
    const r = await enviarAlAnunciante(INICIAL, consulta({ nombre: "  ", email: "mal", telefono: "123", mensaje: "x".repeat(2001) }));
    expect(r.estado).toBe("inicial");
    expect(Object.keys(r.errores ?? {}).sort()).toEqual(["email", "mensaje", "nombre", "telefono"]);
    expect(m.limites).not.toHaveBeenCalled();
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("aviso inexistente, no activo o con la base caída: nunca crea el contacto", async () => {
    m.aviso.mockResolvedValueOnce(null);
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("ctoNoActivo") });
    m.aviso.mockRejectedValueOnce(new Error("sin base"));
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("errorServidor") });
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("reCAPTCHA inválido o ausente: se rechaza antes de gastar el límite o escribir", async () => {
    for (const recaptcha of ["falso", "", undefined]) {
      expect(await enviarAlAnunciante(INICIAL, consulta({ recaptcha }))).toMatchObject({ estado: "error", error: msg("ctoVerificacion") });
    }
    expect(m.limites).not.toHaveBeenCalled();
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("límite por IP y por correo superado, o limitador caído: falla cerrado", async () => {
    m.limites.mockResolvedValueOnce({ permitido: false, reintentarEn: 600 });
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("demasiadosIntentos") });
    m.limites.mockRejectedValueOnce(new Error("sin limitador"));
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("errorServidor") });
    expect(m.rpc).not.toHaveBeenCalled();
    // Las claves usan la IP y el correo ya normalizado.
    m.limites.mockClear();
    await enviarAlAnunciante(INICIAL, consulta());
    expect(m.limites).toHaveBeenCalledWith([
      ["contacto_enviar_ip", "203.0.113.9"],
      ["contacto_enviar_email", "lucia@ejemplo.com"],
      ["contacto_enviar_ip_dia", "203.0.113.9"],
      ["contacto_enviar_email_dia", "lucia@ejemplo.com"],
    ]);
  });

  it("envío repetido (misma persona, mismo aviso y mismo mensaje): responde igual que un envío exitoso y no manda nada", async () => {
    const exitoso = await enviarAlAnunciante(INICIAL, consulta());
    expect(m.despues).toHaveLength(1);
    m.despues.length = 0;
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "duplicado", contacto_id: null, confirmacion: true }], error: null });
    const repetido = await enviarAlAnunciante(INICIAL, consulta());
    expect(repetido).toEqual(exitoso);
    expect(repetido).toEqual({ estado: "enviado", confirmacion: true });
    // Ningún email: ni se vacía la cola.
    expect(m.despues).toHaveLength(0);
    expect(m.procesarCola).toHaveBeenCalledTimes(0);
  });

  it("repetido con el tope de confirmaciones ya alcanzado: igual que un envío exitoso en esa misma situación", async () => {
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "ok", contacto_id: 3, confirmacion: false }], error: null });
    const exitoso = await enviarAlAnunciante(INICIAL, consulta());
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "duplicado", contacto_id: null, confirmacion: false }], error: null });
    const repetido = await enviarAlAnunciante(INICIAL, consulta());
    expect(repetido).toEqual(exitoso);
    expect(repetido).toEqual({ estado: "enviado", confirmacion: false });
  });

  it("aviso que dejó de estar activo mientras se completaba el formulario", async () => {
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "aviso_no_activo", contacto_id: null }], error: null });
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("ctoNoActivo") });
    expect(m.despues).toHaveLength(0);
  });

  it("error de la base: mensaje genérico, sin datos personales en los logs", async () => {
    const logs = vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.rpc.mockResolvedValueOnce({ data: null, error: { message: "boom lucia@ejemplo.com" } });
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("errorServidor") });
    expect(JSON.stringify(logs.mock.calls)).not.toMatch(/ejemplo\.com|203\.0\.113|Gómez/);
  });
});

describe("topes diarios y confirmación (seguridad)", () => {
  it("los números están en un solo lugar: 20 por IP, 10 por correo y 100 confirmaciones por día, en ventana de 24 h", () => {
    expect(TOPES_DIARIOS_CONTACTO).toEqual({ ventana: 86400, porIp: 20, porEmail: 10, confirmaciones: 100 });
  });

  it("la acción pasa a la base el tope de confirmaciones (la base decide, atómicamente, si sale el email)", async () => {
    await enviarAlAnunciante(INICIAL, consulta());
    expect(m.rpc.mock.calls[0]![1]).toMatchObject({
      p_tope_confirmaciones: TOPES_DIARIOS_CONTACTO.confirmaciones,
      p_ventana_confirmaciones: TOPES_DIARIOS_CONTACTO.ventana,
    });
  });

  it("tope diario por IP o por correo superado: no se guarda nada", async () => {
    // Pasa los de la hora y se pasa en uno de los de 24 h (consumirTodos corta en el primero que no permite).
    m.limites.mockResolvedValueOnce({ permitido: false, reintentarEn: 80_000 });
    expect(await enviarAlAnunciante(INICIAL, consulta())).toMatchObject({ estado: "error", error: msg("demasiadosIntentos") });
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.despues).toHaveLength(0);
  });

  it("tope de confirmaciones alcanzado: el contacto se guarda, el anunciante recibe su email y la pantalla no promete el de confirmación", async () => {
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "ok", contacto_id: 9, confirmacion: false }], error: null });
    const r = await enviarAlAnunciante(INICIAL, postulacion());
    expect(r).toEqual({ estado: "enviado", confirmacion: false });
    // El email al anunciante sigue su camino (se vacía la cola igual).
    expect(m.despues).toHaveLength(1);
    expect(msg("postularEnviadaTextoSinEmail")).not.toMatch(/email|confirmaci/i);
    expect(msg("postularEnviadaTexto")).toMatch(/confirmación por email/);
  });
});

describe("postulación (Empleos)", () => {
  beforeEach(() => m.aviso.mockResolvedValue(EMPLEO));

  it("guarda con CV y respuestas Sí/No atadas a su pregunta; el medio lo decide la sección, no el cliente", async () => {
    const r = await enviarAlAnunciante(INICIAL, postulacion({ medio: "formulario" }));
    expect(r).toEqual({ estado: "enviado", confirmacion: true });
    expect(m.cv.reclamarCv).toHaveBeenCalledWith("token-cv", 7);
    expect(m.rpc.mock.calls[0]![1]).toMatchObject({
      p_aviso_id: 7,
      p_medio: "postulacion",
      p_telefono: "299 555 0101",
      p_respuestas: [
        { pregunta_id: 11, respuesta: true },
        { pregunta_id: 12, respuesta: false },
      ],
      p_cv_ruta: "7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf",
      p_cv_nombre: "cv.pdf",
      p_cv_bytes: 1234,
    });
  });

  it("teléfono obligatorio (≥ 8 dígitos), preguntas obligatorias y CV obligatorio cuando el aviso lo pide", async () => {
    m.cv.tokenCvValido.mockReturnValue(false);
    const r = await enviarAlAnunciante(INICIAL, postulacion({ telefono: "1234567", pregunta_11: undefined, cvToken: undefined }));
    expect(r.errores).toMatchObject({ telefono: msg("ctoTelefonoFormato"), pregunta_11: msg("ctoRespuestaFalta"), cv: msg("ctoCvObligatorio") });
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.cv.reclamarCv).not.toHaveBeenCalled();
  });

  it("respuestas de más, repetidas o de otro aviso se rechazan", async () => {
    const r = await enviarAlAnunciante(INICIAL, postulacion({ pregunta_99: "si" }));
    expect(r.estado).toBe("inicial");
    expect(r.errores?._).toBeDefined();
    expect(m.rpc).not.toHaveBeenCalled();
    const v = await enviarAlAnunciante(INICIAL, postulacion({ pregunta_11: "tal vez" }));
    expect(v.errores?.pregunta_11).toBe(msg("ctoRespuestaFalta"));
  });

  it("sin CV válido no hay contacto: si el archivo no pasa la revisión, no se guarda nada", async () => {
    m.cv.reclamarCv.mockResolvedValueOnce({ ok: false, error: "tipo" });
    const r = await enviarAlAnunciante(INICIAL, postulacion());
    expect(r).toMatchObject({ estado: "inicial", errores: { cv: msg("ctoCvTipo") }, cvConservado: false });
    expect(m.rpc).not.toHaveBeenCalled();
    m.cv.reclamarCv.mockResolvedValueOnce({ ok: false, error: "peso" });
    expect((await enviarAlAnunciante(INICIAL, postulacion())).errores?.cv).toBe(msg("ctoCvPeso"));
  });

  it("ya postulado (constraint único): responde como un envío exitoso, sin guardar ni mandar nada; el CV recién movido se borra después de responder", async () => {
    const exitoso = await enviarAlAnunciante(INICIAL, postulacion());
    m.despues.length = 0;
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "duplicado", contacto_id: null, confirmacion: true }], error: null });
    const repetido = await enviarAlAnunciante(INICIAL, postulacion());
    expect(repetido).toEqual(exitoso);
    expect(m.cv.descartarCv).not.toHaveBeenCalled();
    expect(m.despues).toHaveLength(1);
    await m.despues[0]!();
    expect(m.cv.descartarCv).toHaveBeenCalledWith("7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf");
    // No se vació la cola de emails: no hay nada nuevo que mandar.
    expect(m.procesarCola).not.toHaveBeenCalled();
  });

  it("falla la base después de mover el CV: se borra el CV (no quedan archivos huérfanos)", async () => {
    m.rpc.mockRejectedValueOnce(new Error("caída"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await enviarAlAnunciante(INICIAL, postulacion())).toMatchObject({ estado: "error" });
    expect(m.cv.descartarCv).toHaveBeenCalled();
  });

  it("aviso que redirige a la web de la empresa: no recibe postulaciones", async () => {
    m.aviso.mockResolvedValue({ ...EMPLEO, redireccion: true });
    expect(await enviarAlAnunciante(INICIAL, postulacion())).toMatchObject({ estado: "error", error: msg("ctoRedireccion") });
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("aviso sin CV pedido: no se exige ni se reclama", async () => {
    m.aviso.mockResolvedValue({ ...EMPLEO, pedirCv: false });
    m.cv.tokenCvValido.mockReturnValue(false);
    expect(await enviarAlAnunciante(INICIAL, postulacion({ cvToken: undefined }))).toEqual({ estado: "enviado", confirmacion: true });
    expect(m.cv.reclamarCv).not.toHaveBeenCalled();
    expect(m.rpc.mock.calls[0]![1]).toMatchObject({ p_cv_ruta: null });
  });
});

describe("permiso para subir el CV", () => {
  const pedido = (extra: Record<string, unknown> = {}) => ({ avisoId: 7, nombre: "cv.pdf", bytes: 2000, email: "Lucia@Ejemplo.com", recaptcha: "clave-de-prueba", ...extra });
  beforeEach(() => {
    m.aviso.mockResolvedValue(EMPLEO);
    m.cv.prepararSubidaCv.mockResolvedValue({ urlSubida: "https://storage.test/subir/x", token: "tok" });
  });

  it("entrega la URL solo después de reCAPTCHA y límites, y con el correo normalizado", async () => {
    expect(await pedirSubidaCv(pedido())).toEqual({ tipo: "ok", urlSubida: "https://storage.test/subir/x", token: "tok" });
    expect(m.limites).toHaveBeenCalledWith([
      ["cv_subida_ip", "203.0.113.9"],
      ["cv_subida_email", "lucia@ejemplo.com"],
    ]);
    expect(m.cv.prepararSubidaCv).toHaveBeenCalledWith(7, "cv.pdf", 2000);
  });

  it("no da URL: sin reCAPTCHA, con límites vencidos, aviso sin CV o que redirige, extensión o peso fuera de regla", async () => {
    expect((await pedirSubidaCv(pedido({ recaptcha: "falso" }))).tipo).toBe("error");
    m.limites.mockResolvedValueOnce({ permitido: false, reintentarEn: 1 });
    expect(await pedirSubidaCv(pedido())).toMatchObject({ tipo: "error", error: "limite" });
    m.limites.mockRejectedValueOnce(new Error("sin limitador"));
    expect(await pedirSubidaCv(pedido())).toMatchObject({ tipo: "error", error: "error" });
    m.aviso.mockResolvedValueOnce({ ...EMPLEO, pedirCv: false });
    expect((await pedirSubidaCv(pedido())).tipo).toBe("error");
    m.aviso.mockResolvedValueOnce({ ...EMPLEO, redireccion: true });
    expect((await pedirSubidaCv(pedido())).tipo).toBe("error");
    m.aviso.mockResolvedValueOnce(CONSULTA);
    expect((await pedirSubidaCv(pedido({ avisoId: 5 }))).tipo).toBe("error");
    expect(await pedirSubidaCv(pedido({ nombre: "virus.exe" }))).toMatchObject({ tipo: "error", error: "tipo", mensaje: msg("ctoCvTipo") });
    expect(await pedirSubidaCv(pedido({ bytes: 5 * 1024 * 1024 + 1 }))).toMatchObject({ tipo: "error", error: "peso", mensaje: msg("ctoCvPeso") });
    expect(await pedirSubidaCv(pedido({ email: "mal" }))).toMatchObject({ tipo: "error" });
    expect(m.cv.prepararSubidaCv).not.toHaveBeenCalled();
  });
});
