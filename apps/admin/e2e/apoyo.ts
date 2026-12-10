import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { expect, type Page } from "@playwright/test";

/*
 * Apoyo de las pruebas E2E del BackOffice. Usa SOLO la instancia local de Supabase que levanta el CI
 * (`supabase start`): las claves salen de `supabase status` en el job y nunca están en el repo.
 * Los usuarios se crean en cada corrida, con email y contraseña generados al azar; no hay
 * credenciales fijas ni reales. La clave de servicio se usa solo acá, del lado de la prueba, para
 * crear usuarios ya confirmados; la app la recibe únicamente para el limitador.
 */

const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SERVICIO = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const DB_URL = process.env.E2E_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export interface Usuario {
  id: string;
  email: string;
  contrasena: string;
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

/** Completa el formulario de ingreso y lo envía. No espera ningún destino. */
export async function enviarIngreso(page: Page, email: string, contrasena: string): Promise<void> {
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="contrasena"]').fill(contrasena);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
}

/** Ingresa con el formulario y espera llegar a `destino`. */
export async function ingresar(page: Page, u: Usuario, destino: RegExp | string): Promise<void> {
  await page.goto("/ingresar");
  await enviarIngreso(page, u.email, u.contrasena);
  await page.waitForURL(destino);
}
