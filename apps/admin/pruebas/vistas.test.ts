import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { VistaDenegado } from "../app/_vistas/VistaDenegado";
import { VistaIngreso, type PropsVistaIngreso } from "../app/_vistas/VistaIngreso";

const base: PropsVistaIngreso = { fase: "inicial", destino: "/bo", rutaRecuperar: "/recuperar" };
const html = (p: Partial<PropsVistaIngreso>) => renderToStaticMarkup(createElement(VistaIngreso, { ...base, ...p }));

describe("VistaIngreso: estados del diseño (BOLogin)", () => {
  it("con datos: título, ayuda, campos obligatorios y recuperación; sin registro", () => {
    const h = html({});
    expect(h).toContain(">Ingresar</h1>");
    expect(h).toContain("Acceso solo para el equipo.");
    expect(h).toContain('placeholder="nombre@vacamuerta.co"');
    expect(h).toMatch(/autocomplete="username"/i);
    expect(h).toMatch(/autocomplete="current-password"/i);
    expect(h).toContain("(obligatorio)");
    expect(h).toContain('href="/recuperar"');
    expect(h).not.toMatch(/Creá tu cuenta|crear cuenta|Registrate|Crear cuenta/i);
    expect(h).not.toContain("dos pasos");
    expect(h).not.toContain("role=\"alert\"");
  });

  it("error de validación: mensajes del diseño enlazados con aria-describedby", () => {
    const h = html({ email: "ana@", errores: { email: "Escribí un email válido.", contrasena: "Escribí tu contraseña." } });
    expect(h).toContain("Escribí un email válido.");
    expect(h).toContain("Escribí tu contraseña.");
    expect(h.match(/aria-invalid="true"/g)).toHaveLength(2);
    expect(h).toContain('aria-describedby="e-le"');
    expect(h).toContain('id="e-le"');
  });

  it("credenciales incorrectas y demasiados intentos: alerta genérica", () => {
    expect(html({ error: "credenciales" })).toContain('role="alert"');
    expect(html({ error: "credenciales" })).toContain("El email o la contraseña no coinciden.");
    expect(html({ error: "limite" })).toContain("Hiciste muchos intentos.");
  });

  it("cargando: «Verificando…», aria-busy y botón deshabilitado", () => {
    const h = html({ fase: "cargando" });
    expect(h).toContain("Verificando…");
    expect(h).toMatch(/<button[^>]*aria-busy="true"[^>]*disabled/);
  });

  it("error de servidor: «No pudimos conectarnos» con Reintentar", () => {
    const h = html({ error: "servidor" });
    expect(h).toContain("No pudimos conectarnos");
    expect(h).toContain("Reintentar");
    expect(h).toContain('role="alert"');
  });

  it("éxito: saludo con nombre (o sin él), región de estado y «Ir ahora»; sin campos", () => {
    const h = html({ fase: "exito", nombre: "Ana", destino: "/bo" });
    expect(h).toContain('role="status"');
    expect(h).toContain("Listo, Ana. Te llevamos al panel… ");
    expect(h).toContain(">Ir ahora</a>");
    expect(h).not.toContain('name="contrasena"');
    expect(html({ fase: "exito", nombre: null })).toContain("Listo. Te llevamos al panel…");
  });

  it("avisa que se cambió la contraseña", () => {
    expect(html({ aviso: "contrasena" })).toContain("Cambiaste tu contraseña.");
  });

  it("no incluye la contraseña en ningún valor", () => {
    expect(html({ email: "ana@ejemplo.test" })).not.toMatch(/name="contrasena"[^>]*value=/);
  });
});

describe("VistaDenegado", () => {
  const h = renderToStaticMarkup(createElement(VistaDenegado, { email: "ana@ejemplo.test", accionSalir: "/auth/salir" }));

  it("dice que no hay acceso y solo ofrece salir (POST)", () => {
    expect(h).toContain("No tenés acceso");
    expect(h).toContain('action="/auth/salir"');
    expect(h).toContain('method="post"');
    expect(h).toContain(">Salir</button>");
  });

  it("no revela nada del BackOffice: sin enlaces a /bo ni herramientas", () => {
    expect(h).not.toMatch(/href="\/bo/);
    expect(h).not.toMatch(/Notas|Pagos|Moderación|Usuarios|Panel/);
    expect(h).not.toMatch(/back\s?office/i);
  });
});
