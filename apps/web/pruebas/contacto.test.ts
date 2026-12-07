import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));
const limitador = vi.hoisted(() => ({ consumirTodos: vi.fn() }));
vi.mock("@/lib/cuenta/limitador", () => ({
  ipCliente: async () => "203.0.113.7",
  claveLimite: (...p: string[]) => p.join("|"),
  consumirTodos: limitador.consumirTodos,
}));

const { enviarContacto } = await import("../app/(sitio)/contacto/acciones");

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
};

describe("enviarContacto", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    limitador.consumirTodos.mockResolvedValue({ permitido: true, reintentarEn: 0 });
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
    expect(await enviarContacto({ estado: "inicial" }, form(valido))).toEqual({ estado: "enviado" });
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

  it("si el limitador falla, falla cerrado sin romper la página", async () => {
    limitador.consumirTodos.mockRejectedValueOnce(new Error("sin clave"));
    expect((await enviarContacto({ estado: "inicial" }, form(valido))).estado).toBe("error");
  });
});
