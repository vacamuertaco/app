import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * Server actions de Publicaciones y Reportes (mocks): exigen el acceso antes de tocar nada, llaman a
 * la base con la sesión de la persona (nunca con la clave de servicio) y avisan al sitio.
 */
vi.mock("server-only", () => ({}));
const revalidar = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath: revalidar }));
const m = vi.hoisted(() => ({ acceso: true, sesion: vi.fn(), rpc: vi.fn(), sitio: vi.fn() }));
vi.mock("@/lib/acceso", () => ({
  exigirBackoffice: async () => {
    if (!m.acceso) throw new Error("NEXT_REDIRECT");
    return { usuario: { id: "u1", email: null, activado: true }, rol: "superadmin" };
  },
}));
vi.mock("@/lib/notas/revalidar", () => ({ revalidarSitio: m.sitio }));
vi.mock("@vm/db/next", () => ({ crearClienteServidor: m.sesion }));
vi.mock("@vm/db/admin", () => ({
  crearClienteServicio: () => {
    throw new Error("la moderación no usa la clave de servicio");
  },
}));

const { descartarReporte, moderarAviso } = await import("../app/_acciones/moderacion");
const MOTIVO = "Pide dinero por adelantado.";
const falla = (message: string, code = "P0001") => ({ data: null, error: { message, code } });

beforeEach(() => {
  vi.clearAllMocks();
  m.acceso = true;
  m.sesion.mockResolvedValue({ rpc: m.rpc });
  m.sitio.mockResolvedValue(true);
  m.rpc.mockResolvedValue({ data: { id: 5, codigo: "VM-0005", titulo: "X", estado: "pausada" }, error: null });
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("moderarAviso", () => {
  it("sin acceso no se toca la base", async () => {
    m.acceso = false;
    await expect(moderarAviso(5, "pausar", MOTIVO)).rejects.toThrow("NEXT_REDIRECT");
    await expect(descartarReporte(5)).rejects.toThrow("NEXT_REDIRECT");
    expect(m.sesion).not.toHaveBeenCalled();
  });

  it("pausa con el motivo, el reporte de origen y el aviso al sitio", async () => {
    expect(await moderarAviso(5, "pausar", `  ${MOTIVO} `, 9)).toEqual({ tipo: "ok", avisoEstado: "pausada", sitio: true });
    expect(m.rpc).toHaveBeenCalledExactlyOnceWith("bo_moderar_aviso", {
      p_aviso_id: 5,
      p_accion: "pausar",
      p_motivo: MOTIVO,
      p_reporte_id: 9,
    });
    expect(m.sitio).toHaveBeenCalledOnce();
    expect(revalidar.mock.calls.map((c) => c[0])).toEqual(["/bo/publicaciones", "/bo/reportes"]);
  });

  it("si el sitio no confirma, el cambio vale igual y se informa", async () => {
    m.sitio.mockResolvedValue(false);
    expect(await moderarAviso(5, "eliminar", MOTIVO)).toMatchObject({ tipo: "ok", sitio: false });
  });

  it("motivo obligatorio en las tres acciones; ids y acciones inválidas no llegan a la base", async () => {
    for (const a of ["pausar", "reactivar", "eliminar"]) {
      expect(await moderarAviso(5, a, " no ")).toEqual({ tipo: "motivo", mensaje: msg("modMotivo") });
    }
    for (const [id, a, r] of [["5", "pausar"], [0, "pausar"], [5, "aprobar"], [5, "pausar", "9"]] as [unknown, unknown, unknown?][]) {
      expect((await moderarAviso(id, a, MOTIVO, r)).tipo).toBe("rechazo");
    }
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["moderacion_motivo_datos", { tipo: "motivo", mensaje: msg("modMotivoDatos") }],
    ["moderacion_estado", { tipo: "rechazo", mensaje: msg("modCambio") }],
    ["aviso_no_existe", { tipo: "rechazo", mensaje: msg("modCambio") }],
    ["moderacion_sin_permiso", { tipo: "rechazo", mensaje: msg("modSinPermiso") }],
    ["aviso_vigencia_terminada", { tipo: "rechazo", mensaje: msg("modVigencia") }],
    ["aviso_incompleto:titulo", { tipo: "rechazo", mensaje: msg("modIncompleto") }],
    ["connection lost", { tipo: "servidor" }],
  ])("traduce %s", async (mensaje, esperado) => {
    m.rpc.mockResolvedValue(falla(mensaje));
    expect(await moderarAviso(5, "pausar", MOTIVO)).toEqual(esperado);
    expect(m.sitio).not.toHaveBeenCalled();
  });

  it("sin red: se puede reintentar", async () => {
    m.rpc.mockRejectedValue(new Error("red caída"));
    expect(await moderarAviso(5, "pausar", MOTIVO)).toEqual({ tipo: "servidor" });
  });
});

describe("descartarReporte", () => {
  it("descarta sin tocar el sitio", async () => {
    m.rpc.mockResolvedValue({ data: { id: 9, codigo: "R-0009", aviso_estado: "activa" }, error: null });
    expect(await descartarReporte(9)).toEqual({ tipo: "ok", avisoEstado: "activa", sitio: true });
    expect(m.rpc).toHaveBeenCalledExactlyOnceWith("bo_descartar_reporte", { p_reporte_id: 9 });
    expect(m.sitio).not.toHaveBeenCalled();
  });
  it("ya resuelto o sin permiso", async () => {
    m.rpc.mockResolvedValue(falla("moderacion_estado"));
    expect(await descartarReporte(9)).toEqual({ tipo: "rechazo", mensaje: msg("modReporteCerrado") });
    m.rpc.mockResolvedValue(falla("moderacion_sin_permiso", "42501"));
    expect(await descartarReporte(9)).toEqual({ tipo: "rechazo", mensaje: msg("modSinPermiso") });
  });
});
