import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

vi.mock("server-only", () => ({}));
const limitador = vi.hoisted(() => ({ consumirLimite: vi.fn(), claveLimite: vi.fn() }));
vi.mock("@/lib/cuenta/limitador", () => limitador);

const { interpretarErrorAviso, publicarAviso } = await import("../lib/avisos/publicacion");

/** Cliente falso: registra la consulta y devuelve lo que se le indique. */
function cliente(respuesta: { data: unknown; error: unknown }) {
  const llamadas: unknown[][] = [];
  const q = {
    update: (...a: unknown[]) => (llamadas.push(["update", ...a]), q),
    eq: (...a: unknown[]) => (llamadas.push(["eq", ...a]), q),
    in: (...a: unknown[]) => (llamadas.push(["in", ...a]), q),
    select: (...a: unknown[]) => (llamadas.push(["select", ...a]), q),
    maybeSingle: async () => respuesta,
  };
  const c = { from: (t: string) => (llamadas.push(["from", t]), q) };
  return { c: c as never, llamadas };
}

const USUARIO = "a0000000-0000-0000-0000-00000000000a";

describe("publicarAviso", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    limitador.claveLimite.mockImplementation((...p: string[]) => p.join("|"));
    limitador.consumirLimite.mockResolvedValue({ permitido: true, reintentarEn: 0 });
  });

  it("publica con la sesión del usuario: solo pide pasar a activa (la base pone código, slug y fechas)", async () => {
    const { c, llamadas } = cliente({ data: { id: 7, codigo: "VM-0007", slug: "operador-anelo-7" }, error: null });
    expect(await publicarAviso(c, USUARIO, 7)).toEqual({
      ok: true,
      datos: { id: 7, codigo: "VM-0007", slug: "operador-anelo-7" },
    });
    expect(llamadas).toContainEqual(["update", { estado: "activa" }]);
    expect(llamadas).toContainEqual(["eq", "id", 7]);
    expect(limitador.consumirLimite).toHaveBeenCalledWith("aviso_publicar_usuario", `aviso|${USUARIO}`);
  });

  it("ráfaga: si el limitador no permite, no toca la base", async () => {
    limitador.consumirLimite.mockResolvedValueOnce({ permitido: false, reintentarEn: 60 });
    const { c, llamadas } = cliente({ data: null, error: null });
    expect(await publicarAviso(c, USUARIO, 7)).toEqual({ ok: false, mensaje: msg("demasiadosIntentos") });
    expect(llamadas).toEqual([]);
  });

  it("falla cerrado si el limitador no está disponible", async () => {
    limitador.claveLimite.mockImplementationOnce(() => {
      throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
    });
    const { c, llamadas } = cliente({ data: null, error: null });
    expect(await publicarAviso(c, USUARIO, 7)).toEqual({ ok: false, mensaje: msg("errorServidor") });
    expect(llamadas).toEqual([]);
  });

  it("aviso ajeno o inexistente: mismo mensaje genérico (no revela si existe)", async () => {
    const { c } = cliente({ data: null, error: null });
    expect(await publicarAviso(c, USUARIO, 999)).toEqual({ ok: false, mensaje: msg("errorServidor") });
  });

  it("duplicado (DA-20)", async () => {
    const { c } = cliente({
      data: null,
      error: { code: "23505", message: 'duplicate key value violates unique constraint "aviso_huella_unica"' },
    });
    expect(await publicarAviso(c, USUARIO, 7)).toEqual({ ok: false, mensaje: msg("avisoDuplicado") });
  });

  it("límite diario (DA-20)", async () => {
    const { c } = cliente({ data: null, error: { code: "P0001", message: "aviso_limite_diario" } });
    expect(await publicarAviso(c, USUARIO, 7)).toEqual({ ok: false, mensaje: msg("avisoLimiteDiario") });
  });
});

describe("interpretarErrorAviso", () => {
  it.each([
    ["aviso_incompleto:titulo", "titulo", "avisoTitulo"],
    ["aviso_incompleto:descripcion", "descripcionHtml", "avisoDescripcion"],
    ["aviso_incompleto:categoria", "categoriaId", "avisoSector"],
    ["aviso_incompleto:localidad", "localidadId", "avisoLocalidad"],
    ["aviso_incompleto:anunciante", "nombreAnunciante", "avisoEmpresa"],
    ["aviso_incompleto:contacto_email", "contactoEmail", "avisoMail"],
    ["aviso_incompleto:canales", "recibirEmail", "avisoCanales"],
    ["aviso_atributo_obligatorio:experiencia", "atributos.experiencia", "avisoExperiencia"],
    ["aviso_atributo_obligatorio:jornada", "atributos.jornada", "avisoJornada"],
    ["aviso_atributo_obligatorio:presencialidad", "atributos.presencialidad", "avisoPresencialidad"],
    ["aviso_atributo_invalido:vacantes", "atributos.vacantes", "avisoVacantes"],
    ["aviso_atributo_invalido:regimen", "atributos.regimen", "avisoOpcionInvalida"],
  ] as const)("%s -> %s", (message, campo, clave) => {
    expect(interpretarErrorAviso({ code: "P0001", message })).toEqual({ campo, mensaje: msg(clave) });
  });

  it("nunca muestra el texto crudo de la base", () => {
    for (const message of ["aviso_transicion_no_permitida", "permission denied for table aviso", "aviso_incompleto:raro"])
      expect(interpretarErrorAviso({ code: "42501", message })).toEqual({ mensaje: msg("errorServidor") });
  });
});
