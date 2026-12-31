import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));
const limitador = vi.hoisted(() => ({ consumirTodos: vi.fn() }));
vi.mock("@/lib/cuenta/limitador", () => ({
  ipCliente: async () => "203.0.113.7",
  claveLimite: (...p: string[]) => p.join("|"),
  consumirTodos: limitador.consumirTodos,
}));

const m = vi.hoisted(() => ({
  rpc: vi.fn(),
  procesarCola: vi.fn(),
  despues: [] as (() => Promise<void> | void)[],
}));
vi.mock("next/server", () => ({ after: (f: () => Promise<void> | void) => void m.despues.push(f) }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({ rpc: m.rpc }) }));
vi.mock("@/lib/emails/cola", () => ({ procesarCola: m.procesarCola }));

const { enviarContacto } = await import("../app/(sitio)/contacto/acciones");
const { TOKEN_PRUEBA } = await import("../lib/contactos/recaptcha");

const form = (datos: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(datos)) fd.set(k, v);
  return fd;
};
const valido = {
  nombre: "Martín",
  email: "Martin@Ejemplo.com",
  motivo: "Consulta general",
  codigo: "",
  mensaje: "Hola",
  recaptcha: TOKEN_PRUEBA,
};

describe("enviarContacto", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    limitador.consumirTodos.mockResolvedValue({ permitido: true, reintentarEn: 0 });
    m.rpc.mockResolvedValue({ data: [{ resultado: "ok", codigo: "C-00007" }], error: null });
    m.procesarCola.mockResolvedValue({ ok: true });
    m.despues.length = 0;
  });

  it("valida en el servidor y no consume el límite si hay errores", async () => {
    const r = await enviarContacto({ estado: "inicial" }, form({ ...valido, nombre: " ", mensaje: "" }));
    expect(r.estado).toBe("inicial");
    expect(r.errores?.nombre).toBeTruthy();
    expect(r.errores?.mensaje).toBeTruthy();
    expect(r.valores?.email).toBe("Martin@Ejemplo.com");
    expect(limitador.consumirTodos).not.toHaveBeenCalled();
  });

  it("aplica el limitador por IP y por email normalizado", async () => {
    expect(await enviarContacto({ estado: "inicial" }, form(valido))).toEqual({ estado: "enviado", codigo: "C-00007" });
    expect(limitador.consumirTodos).toHaveBeenCalledWith([
      ["contacto_ip", "203.0.113.7"],
      ["contacto_email", "martin@ejemplo.com"],
    ]);
  });

  it("si el límite no permite, devuelve error y conserva lo escrito", async () => {
    limitador.consumirTodos.mockResolvedValueOnce({ permitido: false, reintentarEn: 60 });
    const r = await enviarContacto({ estado: "inicial" }, form(valido));
    expect(r.estado).toBe("error");
    expect(r.valores?.mensaje).toBe("Hola");
  });

  it("si el límite no permite o falla, no guarda ni encola nada", async () => {
    limitador.consumirTodos.mockResolvedValueOnce({ permitido: false, reintentarEn: 60 });
    await enviarContacto({ estado: "inicial" }, form(valido));
    limitador.consumirTodos.mockRejectedValueOnce(new Error("sin clave"));
    expect((await enviarContacto({ estado: "inicial" }, form(valido))).estado).toBe("error");
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.despues).toHaveLength(0);
  });

  it("sin un token válido de reCAPTCHA no consume límites ni guarda", async () => {
    for (const recaptcha of ["", "otro"]) {
      const r = await enviarContacto({ estado: "inicial" }, form({ ...valido, recaptcha }));
      expect(r.estado).toBe("error");
      expect(r.valores?.mensaje).toBe("Hola");
    }
    expect(limitador.consumirTodos).not.toHaveBeenCalled();
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("guarda la consulta ya normalizada y recién después intenta el email", async () => {
    await enviarContacto({ estado: "inicial" }, form({ ...valido, codigo: " vm-2045 " }));
    expect(m.rpc).toHaveBeenCalledWith("consulta_sitio_crear", {
      p_nombre: "Martín",
      p_email: "martin@ejemplo.com",
      p_motivo: "Consulta general",
      p_codigo_aviso: "VM-2045",
      p_mensaje: "Hola",
    });
    expect(m.procesarCola).not.toHaveBeenCalled();
    await m.despues[0]?.();
    expect(m.procesarCola).toHaveBeenCalledOnce();
  });

  it("si el email falla, la persona igual ve «enviado»", async () => {
    m.procesarCola.mockRejectedValueOnce(new Error("Brevo caído"));
    const r = await enviarContacto({ estado: "inicial" }, form(valido));
    expect(r.estado).toBe("enviado");
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(m.despues[0]?.()).resolves.toBeUndefined();
    log.mockRestore();
  });

  it("si no se pudo guardar, no dice «enviado» y no loguea datos personales", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    m.rpc.mockResolvedValueOnce({ data: null, error: { code: "42883", message: "Martín martin@ejemplo.com" } });
    const r = await enviarContacto({ estado: "inicial" }, form(valido));
    expect(r.estado).toBe("error");
    expect(r.valores?.mensaje).toBe("Hola");
    m.rpc.mockRejectedValueOnce(new Error("Hola martin@ejemplo.com"));
    expect((await enviarContacto({ estado: "inicial" }, form(valido))).estado).toBe("error");
    expect(m.despues).toHaveLength(0);
    const escrito = JSON.stringify(log.mock.calls.map((c) => c.map(String)));
    for (const dato of ["Martín", "martin@ejemplo.com", "Hola", "203.0.113.7"]) expect(escrito).not.toContain(dato);
    log.mockRestore();
  });
});
