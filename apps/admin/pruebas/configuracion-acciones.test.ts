import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * Server actions de BackOffice › Configuración (mocks): cada una exige el acceso antes de tocar nada,
 * valida de nuevo el valor en el servidor (el cliente nunca decide), escribe solo por las funciones SQL
 * con el id del actor y no manda IP ni user agent.
 */

vi.mock("server-only", () => ({}));
const revalidar = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ revalidatePath: revalidar }));

const m = vi.hoisted(() => ({
  acceso: true,
  rpcs: [] as { fn: string; args: Record<string, unknown> }[],
  tocoBase: 0,
  respuesta: { data: null as unknown, error: null as null | { message?: string; code?: string } },
  lanzar: false,
}));

vi.mock("@/lib/acceso", () => ({
  exigirBackoffice: async () => {
    if (!m.acceso) throw Object.assign(new Error("NEXT_REDIRECT"), { url: "/bo/ingresar" });
    return { usuario: { id: "u1", email: "ana@ejemplo.test", activado: true }, rol: "superadmin" };
  },
}));
const avisoSitio = vi.hoisted(() => vi.fn(async () => true));
vi.mock("@/lib/notas/revalidar", () => ({ revalidarSitio: avisoSitio }));
vi.mock("@vm/db/admin", () => ({
  crearClienteServicio: () => {
    m.tocoBase += 1;
    return {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        m.rpcs.push({ fn, args });
        if (m.lanzar) throw new Error("red caída");
        return m.respuesta;
      },
    };
  },
}));

const { guardarVigencia, vistaPreviaVigencia } = await import("../app/_acciones/configuracion");

beforeEach(() => {
  m.acceso = true;
  m.rpcs = [];
  m.tocoBase = 0;
  m.lanzar = false;
  m.respuesta = { data: null, error: null };
  revalidar.mockClear();
  avisoSitio.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("exigen el acceso antes que nada", () => {
  it("sin sesión o sin rol no se toca la base", async () => {
    m.acceso = false;
    await expect(guardarVigencia("90")).rejects.toThrow("NEXT_REDIRECT");
    await expect(vistaPreviaVigencia("90")).rejects.toThrow("NEXT_REDIRECT");
    expect(m.tocoBase).toBe(0);
    expect(m.rpcs).toEqual([]);
  });
});

describe("el servidor valida el valor (mínimo y máximo)", () => {
  it.each([["0"], ["366"], ["-3"], [""], ["abc"], ["12,5"], [null], [undefined], [90.5], [{ dias: 90 }]])(
    "rechaza %j sin llamar a la base",
    async (v) => {
      const g = await guardarVigencia(v);
      expect(g.tipo).toBe("validacion");
      const p = await vistaPreviaVigencia(v);
      expect(p.tipo).toBe("validacion");
      expect(m.rpcs).toEqual([]);
      expect(revalidar).not.toHaveBeenCalled();
    },
  );

  it("el rechazo explica el rango con el texto del catálogo", async () => {
    expect(await guardarVigencia("366")).toEqual({ tipo: "validacion", mensaje: msg("configVigenciaRango") });
    expect(await guardarVigencia("")).toEqual({ tipo: "validacion", mensaje: msg("configCampoObligatorio") });
  });
});

describe("vistaPreviaVigencia", () => {
  it("pregunta a la base con el actor de la sesión y devuelve el efecto", async () => {
    m.respuesta = { data: { dias: 150, recalculados: 12, pasan_a_vencer: 3 }, error: null };
    expect(await vistaPreviaVigencia("150")).toEqual({ tipo: "ok", dias: 150, recalculados: 12, pasanAVencer: 3 });
    expect(m.rpcs).toEqual([{ fn: "bo_vista_previa_vigencia_simple", args: { p_actor: "u1", p_dias: 150 } }]);
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("si la base falla o responde algo raro: servidor", async () => {
    m.respuesta = { data: null, error: { message: "boom", code: "XX000" } };
    expect(await vistaPreviaVigencia("150")).toEqual({ tipo: "servidor" });
    m.respuesta = { data: { dias: "x" }, error: null };
    expect(await vistaPreviaVigencia("150")).toEqual({ tipo: "servidor" });
    m.lanzar = true;
    expect(await vistaPreviaVigencia("150")).toEqual({ tipo: "servidor" });
  });
});

describe("guardarVigencia", () => {
  it("cambia por la función SQL con el actor de la sesión (nunca uno que mande el navegador) y refresca la pantalla", async () => {
    m.respuesta = { data: { dias: 150, antes: 180, cambio: true, recalculados: 4, pasan_a_vencer: 1 }, error: null };
    expect(await guardarVigencia("150")).toEqual({ tipo: "ok", dias: 150, antes: 180, cambio: true, recalculados: 4, pasanAVencer: 1 });
    expect(m.rpcs).toEqual([{ fn: "bo_cambiar_vigencia_simple", args: { p_actor: "u1", p_dias: 150 } }]);
    expect(revalidar).toHaveBeenCalledWith("/bo/configuracion");
    // El sitio público vuelve a leer los días (Mis avisos, Publicar, Cómo funciona).
    expect(avisoSitio).toHaveBeenCalledTimes(1);
  });

  it("nada de IP ni user agent en lo que se manda a la base", async () => {
    m.respuesta = { data: { dias: 90, antes: 180, cambio: true, recalculados: 0, pasan_a_vencer: 0 }, error: null };
    await guardarVigencia(90);
    expect(JSON.stringify(m.rpcs)).not.toMatch(/ip|agent|header/i);
  });

  it("mismo valor: la base responde cambio:false y se informa", async () => {
    m.respuesta = { data: { dias: 180, antes: 180, cambio: false, recalculados: 0, pasan_a_vencer: 0 }, error: null };
    expect(await guardarVigencia("180")).toMatchObject({ tipo: "ok", cambio: false, recalculados: 0 });
    expect(avisoSitio).not.toHaveBeenCalled();
  });

  it("la base también rechaza el rango y el permiso, y se traduce sin mostrar detalles internos", async () => {
    m.respuesta = { data: null, error: { message: "config_fuera_de_rango", code: "22023" } };
    expect(await guardarVigencia("90")).toEqual({ tipo: "validacion", mensaje: msg("configVigenciaRango") });
    m.respuesta = { data: null, error: { message: "config_sin_permiso", code: "42501" } };
    expect(await guardarVigencia("90")).toEqual({ tipo: "validacion", mensaje: msg("configSinPermiso") });
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("un error inesperado o una respuesta rara: servidor, sin refrescar", async () => {
    m.respuesta = { data: null, error: { message: "boom", code: "XX000" } };
    expect(await guardarVigencia("90")).toEqual({ tipo: "servidor" });
    m.respuesta = { data: { dias: 90 }, error: null };
    expect(await guardarVigencia("90")).toEqual({ tipo: "servidor" });
    m.lanzar = true;
    expect(await guardarVigencia("90")).toEqual({ tipo: "servidor" });
    expect(revalidar).not.toHaveBeenCalled();
  });
});
