import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/* T82 · «Denunciar»: la acción de servidor (base y limitador de mentira) y el pie de la ficha. */

vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({ rpc: vi.fn(), limites: vi.fn(), ip: vi.fn() }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({ rpc: m.rpc }) }));
vi.mock("@/lib/cuenta/limitador", () => ({ claveLimite: (v: string) => `h(${v})`, consumirTodos: m.limites, ipCliente: m.ip }));
delete process.env.RECAPTCHA_SITE_KEY;
delete process.env.RECAPTCHA_SECRET_KEY;
delete process.env.VERCEL_ENV;

const { enviarDenuncia } = await import("../app/(sitio)/_denuncias/acciones");
const { EnlaceDenunciar, PieAviso, ProveedorDenuncia } = await import("../app/(sitio)/_denuncias/Denunciar");

const DENUNCIA = {
  avisoId: 7,
  motivo: "pide_dinero",
  descripcion: "Pide una seña antes de la entrevista.",
  email: "Lucia@Ejemplo.com",
  recaptcha: "clave-de-prueba",
};
const error = vi.spyOn(console, "error");

beforeEach(() => {
  vi.clearAllMocks();
  error.mockImplementation(() => undefined);
  m.ip.mockResolvedValue("203.0.113.9");
  m.limites.mockResolvedValue({ permitido: true, reintentarEn: 0 });
  m.rpc.mockResolvedValue({ data: [{ resultado: "ok", codigo: "R-0418" }], error: null });
});

describe("enviarDenuncia", () => {
  it("guarda y devuelve el número, sin mandar IP ni user agent a la base", async () => {
    expect(await enviarDenuncia(DENUNCIA)).toEqual({ estado: "enviada", codigo: "R-0418" });
    expect(m.rpc).toHaveBeenCalledExactlyOnceWith("reporte_aviso_crear", {
      p_aviso_id: 7,
      p_motivo: "pide_dinero",
      p_descripcion: "Pide una seña antes de la entrevista.",
      p_email: "lucia@ejemplo.com",
    });
  });

  it("limita por IP y por correo; sin correo, solo por IP", async () => {
    await enviarDenuncia(DENUNCIA);
    expect(m.limites.mock.calls[0]![0]).toEqual([
      ["denuncia_ip", "h(203.0.113.9)"],
      ["denuncia_ip_dia", "h(203.0.113.9)"],
      ["denuncia_email", "h(lucia@ejemplo.com)"],
      ["denuncia_email_dia", "h(lucia@ejemplo.com)"],
    ]);
    await enviarDenuncia({ ...DENUNCIA, email: "" });
    expect(m.limites.mock.calls[1]![0].map((l: string[]) => l[0])).toEqual(["denuncia_ip", "denuncia_ip_dia"]);
  });

  it("límite superado o limitador caído: falla cerrado, sin escribir", async () => {
    m.limites.mockResolvedValueOnce({ permitido: false, reintentarEn: 60 });
    expect(await enviarDenuncia(DENUNCIA)).toEqual({ estado: "error", mensaje: msg("demasiadosIntentos"), reintentar: false });
    m.limites.mockRejectedValueOnce(new Error("caído"));
    expect(await enviarDenuncia(DENUNCIA)).toMatchObject({ estado: "error", reintentar: true });
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("valida de nuevo y rechaza reCAPTCHA inválido antes de gastar el límite", async () => {
    expect(await enviarDenuncia({ ...DENUNCIA, motivo: "x", descripcion: "" })).toEqual({
      estado: "validacion",
      errores: { motivo: msg("denMotivo"), descripcion: msg("denDescripcion") },
    });
    expect(await enviarDenuncia({ ...DENUNCIA, recaptcha: "falso" })).toMatchObject({ mensaje: msg("ctoVerificacion") });
    for (const avisoId of ["7", -1, 1.5, null]) expect(await enviarDenuncia({ ...DENUNCIA, avisoId })).toMatchObject({ mensaje: msg("denNoActivo") });
    expect(m.limites).not.toHaveBeenCalled();
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("aviso que ya no está activo, y falla de la base sin datos personales en el registro", async () => {
    m.rpc.mockResolvedValueOnce({ data: [{ resultado: "aviso_no_activo", codigo: null }], error: null });
    expect(await enviarDenuncia(DENUNCIA)).toEqual({ estado: "error", mensaje: msg("denNoActivo"), reintentar: false });
    m.rpc.mockResolvedValueOnce({ data: null, error: { code: "XX000", message: "lucia@ejemplo.com" } });
    expect(await enviarDenuncia(DENUNCIA)).toEqual({ estado: "error", mensaje: msg("denErrorTexto"), reintentar: true });
    m.rpc.mockRejectedValueOnce(new Error("lucia@ejemplo.com 203.0.113.9"));
    expect(await enviarDenuncia(DENUNCIA)).toMatchObject({ reintentar: true });
    expect(JSON.stringify(error.mock.calls)).not.toMatch(/lucia|203\.0|seña/i);
  });
});

describe("pie de la ficha", () => {
  it("«Publicación #código · Denunciar» y el enlace del costado, sin datos de la sección", () => {
    const h = renderToStaticMarkup(
      createElement(
        ProveedorDenuncia as unknown as (p: Record<string, unknown>) => React.ReactElement,
        { aviso: { id: 7, codigo: "VM-0007", titulo: "Operador" }, recaptcha: null },
        createElement(PieAviso),
        createElement(EnlaceDenunciar, null, "reportá este aviso"),
      ),
    );
    expect(h).toContain("#VM-0007</code>");
    expect(h).toMatch(/<button type="button" class="linkbtn"[^>]*>.*Denunciar<\/button>/);
    expect(h).toContain('href="#denunciar"');
    expect(h).not.toContain("dialog");
  });
});

describe("el sitio no promete lo que no pasa", () => {
  const leer = (f: string) => readFileSync(join(__dirname, "../app/(sitio)", f), "utf8").replace(/\s+/g, " ");
  it("ni pausa automática ni email con el motivo", () => {
    const faq = leer("preguntas-frecuentes/page.tsx");
    expect(faq).not.toMatch(/automáticamente cuando varias|se pausa automáticamente|Te avisamos por email con el motivo/);
    expect(faq).toContain("Revisamos cada denuncia y, si corresponde, pausamos o eliminamos la publicación");
    expect(leer("contacto/VistaContacto.tsx")).not.toContain("formulario de reporte");
  });
  it("el ancla de /denunciar existe", () => {
    expect(leer("preguntas-frecuentes/page.tsx")).toContain('id="reportar"');
  });
});
