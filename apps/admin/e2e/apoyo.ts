import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { codigoSiguiente } from "./totp";

/*
 * Apoyo de las pruebas E2E del BackOffice. Usa SOLO la instancia local de Supabase que levanta el CI
 * (`supabase start`): las claves salen de `supabase status` en el job y nunca están en el repo.
 * Los usuarios se crean en cada corrida, con email y contraseña generados al azar; no hay
 * credenciales fijas ni reales. La clave de servicio se usa solo acá, del lado de la prueba, para
 * crear usuarios ya confirmados; la app la recibe únicamente para el limitador.
 */

const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SERVICIO = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const DB_URL = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export interface Usuario {
  id: string;
  email: string;
  contrasena: string;
  /** Clave (base32) de su app de autenticación, si ya dio de alta la verificación en dos pasos. */
  secreto?: string;
}

/** Crea un usuario confirmado con la API de administración de la instancia local. */
export async function crearUsuario(prefijo: string): Promise<Usuario> {
  const email = `${prefijo}-${randomBytes(6).toString("hex")}@e2e.vacamuerta.test`;
  // Con letra y número, como exigen las reglas de contraseña; distinta en cada corrida.
  const contrasena = `Aa1-${randomBytes(12).toString("hex")}`;
  const r = await fetch(`${URL_SUPABASE}/auth/v1/admin/users`, {
    method: "POST",
    headers: { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email,
      password: contrasena,
      email_confirm: true,
      user_metadata: { tipo: "particular", nombre_visible: "Prueba E2E", acepta_terminos: "true" },
    }),
  });
  expect(r.ok, `crear usuario: HTTP ${r.status}`).toBe(true);
  const u = (await r.json()) as { id: string };
  return { id: u.id, email, contrasena };
}

/** Consulta SQL directa contra la base local (solo para preparar y verificar datos de prueba). */
export function sql(consulta: string): string {
  return execFileSync("psql", [DB_URL, "-tA", "-v", "ON_ERROR_STOP=1", "-c", consulta], { encoding: "utf8" }).trim();
}

/** Da de alta el rol de BackOffice por SQL, como lo hace quien administra (la app no tiene alta). */
export function darRol(u: Usuario, rol: string, activo = true): void {
  sql(`insert into privado.rol_bo (usuario_id, rol, activo) values ('${u.id}', '${rol}', ${activo})`);
}

/** Vacía los contadores del limitador (cada prueba arranca sin intentos previos de otras). */
export function reiniciarLimites(): void {
  sql("delete from privado.limite_intento");
}

/**
 * Da de alta el segundo factor (TOTP) de una persona por la API de Auth, sin pasar por la pantalla,
 * y deja su clave en `u.secreto`. Es lo que ya habría hecho quien ingresó antes por la pantalla de alta.
 */
export async function prepararFactor(u: Usuario): Promise<string> {
  const base = `${URL_SUPABASE}/auth/v1`;
  const json = { apikey: ANON, "Content-Type": "application/json" };
  const sesion = await fetch(`${base}/token?grant_type=password`, {
    method: "POST",
    headers: json,
    body: JSON.stringify({ email: u.email, password: u.contrasena }),
  });
  expect(sesion.ok, `ingreso para el alta del factor: HTTP ${sesion.status}`).toBe(true);
  const { access_token: token } = (await sesion.json()) as { access_token: string };
  const conToken = { ...json, Authorization: `Bearer ${token}` };

  const alta = await fetch(`${base}/factors`, {
    method: "POST",
    headers: conToken,
    body: JSON.stringify({ factor_type: "totp", issuer: "vacamuerta.co", friendly_name: u.email }),
  });
  expect(alta.ok, `alta del factor: HTTP ${alta.status}`).toBe(true);
  const factor = (await alta.json()) as { id: string; totp: { secret: string } };
  const desafio = await fetch(`${base}/factors/${factor.id}/challenge`, { method: "POST", headers: conToken, body: "{}" });
  expect(desafio.ok, `desafío: HTTP ${desafio.status}`).toBe(true);
  const { id: challenge_id } = (await desafio.json()) as { id: string };
  const verificado = await fetch(`${base}/factors/${factor.id}/verify`, {
    method: "POST",
    headers: conToken,
    body: JSON.stringify({ challenge_id, code: codigoSiguiente(factor.totp.secret) }),
  });
  expect(verificado.ok, `verificación del factor: HTTP ${verificado.status}`).toBe(true);
  u.secreto = factor.totp.secret;
  return factor.totp.secret;
}

/** Completa el paso 1 del formulario de ingreso (email y contraseña) y lo envía. No espera ningún destino. */
export async function enviarIngreso(page: Page, email: string, contrasena: string): Promise<void> {
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="contrasena"]').fill(contrasena);
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
}

/** Escribe un código en el campo de verificación y aprieta el botón del paso. */
export async function enviarCodigo(page: Page, codigo: string, boton: "Verificar e ingresar" | "Activar e ingresar"): Promise<void> {
  await page.locator('input[name="codigo"]').fill(codigo);
  await page.getByRole("button", { name: boton, exact: true }).click();
}

/**
 * Envía el formulario y espera a que la respuesta del servidor ya esté aplicada en pantalla: la
 * respuesta de la action llegó y el botón volvió a estar habilitado. Para repetir intentos sin
 * adelantarse (un mensaje igual al anterior no sirve para saber que llegó el nuevo).
 */
export async function intentar(page: Page, enviar: () => Promise<void>, boton: string): Promise<void> {
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/bo/ingresar"),
    enviar(),
  ]);
  await expect(page.getByRole("button", { name: boton, exact: true })).toBeEnabled();
}

/** Intentos que el limitador lleva contados para una acción (todas las claves; en las pruebas hay una persona por vez). */
export function intentosContados(accion: string): number {
  return Number(sql(`select coalesce(sum(intentos), 0) from privado.limite_intento where accion = '${accion}'`));
}

/** Ingresa con el formulario (con el código si la persona ya tiene su app) y espera llegar a `destino`. */
export async function ingresar(page: Page, u: Usuario, destino: RegExp | string): Promise<void> {
  await page.goto("/bo/ingresar");
  await enviarIngreso(page, u.email, u.contrasena);
  if (u.secreto) {
    await expect(page.getByText("Escribí el código de 6 dígitos de tu app de autenticación.")).toBeVisible();
    await enviarCodigo(page, codigoSiguiente(u.secreto), "Verificar e ingresar");
  }
  await page.waitForURL(destino);
}

/**
 * Lo que responde `public.mi_rol_bo()` por la API de datos con el token de la persona, en cada
 * nivel de sesión: con solo la contraseña (aal1) no tiene que responder nada; con el código (aal2),
 * el rol. Prueba la regla de la base, no la de la app.
 */
export async function miRolPorApi(u: Usuario): Promise<{ aal1: unknown; aal2: unknown }> {
  expect(u.secreto, "el usuario necesita su app de autenticación").toBeTruthy();
  const base = `${URL_SUPABASE}/auth/v1`;
  const json = { apikey: ANON, "Content-Type": "application/json" };
  const rol = async (token: string) => {
    const r = await fetch(`${URL_SUPABASE}/rest/v1/rpc/mi_rol_bo`, {
      method: "POST",
      headers: { ...json, Authorization: `Bearer ${token}` },
      body: "{}",
    });
    expect(r.ok, `mi_rol_bo: HTTP ${r.status}`).toBe(true);
    return (await r.json()) as unknown;
  };
  const sesion = await fetch(`${base}/token?grant_type=password`, {
    method: "POST",
    headers: json,
    body: JSON.stringify({ email: u.email, password: u.contrasena }),
  });
  expect(sesion.ok, `ingreso por API: HTTP ${sesion.status}`).toBe(true);
  const { access_token: aal1 } = (await sesion.json()) as { access_token: string };
  const conToken = { ...json, Authorization: `Bearer ${aal1}` };
  const persona = (await (await fetch(`${base}/user`, { headers: conToken })).json()) as { factors?: Array<{ id: string }> };
  const factorId = persona.factors?.[0]?.id;
  expect(factorId, "factor dado de alta").toBeTruthy();
  const desafio = (await (await fetch(`${base}/factors/${factorId}/challenge`, { method: "POST", headers: conToken, body: "{}" })).json()) as { id: string };
  const verificado = await fetch(`${base}/factors/${factorId}/verify`, {
    method: "POST",
    headers: conToken,
    body: JSON.stringify({ challenge_id: desafio.id, code: codigoSiguiente(u.secreto!) }),
  });
  expect(verificado.ok, `verificación por API: HTTP ${verificado.status}`).toBe(true);
  const { access_token: aal2 } = (await verificado.json()) as { access_token: string };
  return { aal1: await rol(aal1), aal2: await rol(aal2) };
}

/** Texto visible de la tarjeta: para que un fallo diga qué mostraba la pantalla en vez de «no encontrado». */
export async function textoDePantalla(page: Page): Promise<string> {
  return (await page.locator("main, body").first().innerText().catch(() => "(sin pantalla)")).replace(/\s+/g, " ").slice(0, 600);
}

/** Espera un aviso de la pantalla; si no aparece, el error trae lo que se veía. */
export async function esperarAviso(page: Page, texto: string): Promise<void> {
  const aviso = page.getByRole("alert").filter({ hasText: texto });
  try {
    await expect(aviso).toBeVisible();
  } catch (e) {
    throw new Error(`No apareció «${texto}». La pantalla mostraba: ${await textoDePantalla(page)}\n${(e as Error).message}`);
  }
}
