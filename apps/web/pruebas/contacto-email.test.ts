import { readFileSync } from "node:fs";
import { createElement, type FC } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MOTIVOS_CONTACTO } from "@vm/validacion";
import { EMAIL_CONTACTO } from "../lib/contacto/destino";

/** T104: el email de la consulta del sitio y la pantalla «enviado». */

vi.mock("server-only", () => ({}));
vi.mock("../app/(sitio)/contacto/acciones", () => ({ enviarContacto: vi.fn() }));

const { armarEmail } = await import("../lib/emails/cola");
const { FormularioContacto } = await import("../app/(sitio)/contacto/FormularioContacto");

const datos = {
  codigo: "C-00012",
  motivo: "Problema con un aviso mío",
  codigo_aviso: "VM-2045",
  nombre: 'Ana <script>"x"</script>\r\nBcc: otro@ejemplo.com',
  email: "ana@ejemplo.com",
  mensaje: "Primera línea\n<img src=x onerror=alert(1)> & más",
};

describe("email de la consulta del sitio", () => {
  const e = armarEmail("consulta_sitio", datos, "https://vacamuerta.co")!;

  it("va a la casilla de contacto, con Reply-To de quien consultó", () => {
    expect(EMAIL_CONTACTO).toBe("contacto@vacamuerta.co");
    expect(e.para).toEqual({ email: EMAIL_CONTACTO });
    expect(e.responderA?.email).toBe("ana@ejemplo.com");
    expect(e.asunto).toBe("Consulta C-00012 · Problema con un aviso mío");
  });

  it("lleva número, motivo, código de aviso, nombre, email y mensaje", () => {
    for (const t of ["C-00012", "Problema con un aviso mío", "VM-2045", "ana@ejemplo.com", "Primera línea"]) {
      expect(e.html).toContain(t);
      expect(e.texto).toContain(t);
    }
    expect(armarEmail("consulta_sitio", { ...datos, codigo_aviso: null }, "https://vacamuerta.co")!.texto).not.toContain("Código del aviso");
  });

  it("escapa lo que escribió la persona y no promete una casilla sin respuesta", () => {
    expect(e.html).not.toContain("<script>");
    expect(e.html).not.toContain("<img src=x");
    expect(e.html).toContain("&lt;img src=x onerror=alert(1)&gt; &amp; más");
    expect(e.html).not.toContain("casilla que no recibe respuestas");
    expect(e.asunto).not.toMatch(/[\r\n]/);
    expect(e.texto).not.toMatch(/^Bcc:/m);
  });

  it("sin datos suficientes no se manda", () => {
    expect(armarEmail("consulta_sitio", null, "https://vacamuerta.co")).toBeNull();
    expect(armarEmail("consulta_sitio", { ...datos, email: "no" }, "https://vacamuerta.co")).toBeNull();
    expect(armarEmail("consulta_sitio", { ...datos, mensaje: null }, "https://vacamuerta.co")).toBeNull();
  });
});

describe("pantalla y base", () => {
  it("«enviado» muestra el número, como el diseño", () => {
    const html = renderToStaticMarkup(
      createElement(FormularioContacto as FC<Record<string, unknown>>, { estadoInicial: { estado: "enviado", codigo: "C-00012" } }),
    );
    expect(html).toContain("Guardá este número por si tenés que escribirnos de nuevo:");
    expect(html).toMatch(/<code[^>]*>C-00012<\/code>/);
  });

  it("la base acepta exactamente los motivos del selector", () => {
    const sql = readFileSync(new URL("../../../supabase/migrations/20261220120000_consultas_sitio.sql", import.meta.url), "utf8");
    const lista = /motivo in \(([^)]+)\)/.exec(sql)?.[1] ?? "";
    expect([...lista.matchAll(/'([^']+)'/g)].map((x) => x[1])).toEqual([...MOTIVOS_CONTACTO]);
  });

  it("la página muestra la casilla de contacto y ya no el horario ni el tiempo de respuesta", () => {
    const vista = readFileSync(new URL("../app/(sitio)/contacto/VistaContacto.tsx", import.meta.url), "utf8");
    expect(vista).toContain("{EMAIL_CONTACTO}");
    for (const t of ["soporte@", ">Horario de atención<", ">Tiempo de respuesta<", "A definir</dd>"]) expect(vista).not.toContain(t);
  });
});
