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
    // Paso 1 del diseño: el botón es «Continuar» y el pie explica el restablecimiento por el otro administrador.
    expect(h).toContain(">Continuar</button>");
    expect(h).not.toContain(">Ingresar</button>");
    expect(h).toContain("¿Perdiste el acceso? ");
    expect(h).toContain("La verificación en dos pasos se restablece desde la cuenta del otro administrador.");
    expect(h).toContain('name="paso" value="credenciales"');
    expect(h).not.toContain("role=\"alert\"");
  });

  it("credenciales incorrectas con intentos: «Te quedan N intentos…» (texto del diseño)", () => {
    const h = html({ error: "credenciales", restantes: 4 });
    expect(h).toContain(
      "El email o la contraseña no coinciden. Te quedan 4 intentos antes de que bloqueemos el acceso por 15 minutos.",
    );
    expect(html({ error: "credenciales", restantes: 1 })).toContain("Te queda 1 intento antes");
    expect(html({ error: "credenciales" })).not.toContain("Te quedan");
  });

  it("verificación (paso 2): código de 6 números, mono, sin los campos del paso 1", () => {
    const h = html({ paso: "verificacion", email: "ana@ejemplo.test" });
    expect(h).toContain("Escribí el código de 6 dígitos de tu app de autenticación.");
    expect(h).toContain("Código de verificación");
    expect(h).toContain('placeholder="000000"');
    expect(h).toMatch(/inputMode="numeric"/i);
    expect(h).toMatch(/maxLength="6"/i);
    expect(h).toMatch(/autoComplete="one-time-code"/i);
    expect(h).toContain("letter-spacing:.3em");
    expect(h).toContain(">Verificar e ingresar</button>");
    expect(h).toContain('name="paso" value="verificacion"');
    expect(h).not.toContain('name="contrasena"');
    expect(h).not.toContain('type="password"');
  });

  it("verificación: el error de validación y el código incorrecto se anuncian", () => {
    const e = html({ paso: "verificacion", errores: { codigo: "El código tiene 6 números." } });
    expect(e).toContain("El código tiene 6 números.");
    expect(e).toMatch(/aria-invalid="true"/);
    const i = html({ paso: "verificacion", error: "codigo" });
    expect(i).toContain('role="alert"');
    expect(i).toContain("El código no es correcto.");
  });

  it("alta del factor (primera vez): QR, clave en texto y el botón «Activar e ingresar»", () => {
    const h = html({ paso: "alta", alta: { factorId: "f2", qr: "data:image/svg+xml;utf8,%3Csvg%2F%3E", secret: "ABCD EFGH" } });
    expect(h).toContain("Activá la verificación en dos pasos");
    expect(h).toContain("Escaneá este código con tu app de autenticación y escribí el código de 6 dígitos que te muestra.");
    expect(h).toContain('src="data:image/svg+xml;utf8,%3Csvg%2F%3E"');
    expect(h).toContain("Si no podés escanear, copiá esta clave:");
    expect(h).toContain("ABCD EFGH");
    expect(h).toContain('name="factorId" value="f2"');
    expect(h).toContain(">Activar e ingresar</button>");
    expect(h).toMatch(/<img[^>]*alt="[^"]+"/);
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

  it("éxito después del código: conserva el botón del paso del que viene (como el prototipo)", () => {
    expect(html({ fase: "exito", nombre: "Ana", desde: "verificacion" })).toContain("Ir ahora");
    expect(html({ fase: "exito", nombre: "Ana", desde: "verificacion", paso: "verificacion" })).toContain(">Verificar e ingresar</button>");
    expect(html({ fase: "exito", nombre: "Ana" })).toContain(">Continuar</button>");
  });

  it("cargando en el paso 2: «Verificando…»", () => {
    expect(html({ fase: "cargando", paso: "verificacion" })).toContain("Verificando…");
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
