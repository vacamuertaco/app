import { execFileSync } from "node:child_process";
import { expect, type Page } from "@playwright/test";

/*
 * Apoyo de las pruebas E2E. Usa SOLO la instancia local de Supabase que levanta el CI
 * (`supabase start`): las claves salen de `supabase status` en el job y nunca están en el repo.
 * La clave de servicio se usa únicamente acá, del lado de la prueba, para crear usuarios ya
 * confirmados; la app la recibe solo para el limitador (como en staging).
 */

const URL_SUPABASE =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICIO = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const DB_URL =
  process.env.E2E_DB_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export const CONTRASENA = "Prueba-e2e-2026!";

export interface Usuario {
  id: string;
  email: string;
}

/** Crea un usuario confirmado con la API de administración de la instancia local. */
export async function crearUsuario(prefijo: string): Promise<Usuario> {
  const email = `${prefijo}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@e2e.vacamuerta.test`;
  const r = await fetch(`${URL_SUPABASE}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: SERVICIO,
      Authorization: `Bearer ${SERVICIO}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password: CONTRASENA,
      email_confirm: true,
      user_metadata: {
        tipo: "particular",
        nombre_visible: "Logística del Sur",
        acepta_terminos: "true",
      },
    }),
  });
  expect(r.ok, `crear usuario: HTTP ${r.status}`).toBe(true);
  const u = (await r.json()) as { id: string };
  return { id: u.id, email };
}

/** Token de acceso de un usuario (para probar la RLS con su propia sesión, como haría un atacante). */
export async function tokenDe(u: Usuario): Promise<string> {
  const r = await fetch(`${URL_SUPABASE}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email: u.email, password: CONTRASENA }),
  });
  expect(r.ok).toBe(true);
  return ((await r.json()) as { access_token: string }).access_token;
}

/** PATCH a la API REST de la base con la sesión del usuario (sin pasar por la app). */
export async function patchComo(
  token: string,
  ruta: string,
  cuerpo: unknown,
): Promise<unknown[]> {
  const r = await fetch(`${URL_SUPABASE}/rest/v1/${ruta}`, {
    method: "PATCH",
    headers: {
      apikey: ANON,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(cuerpo),
  });
  return r.ok ? ((await r.json()) as unknown[]) : [];
}

/** Consulta SQL directa contra la base local (solo para preparar y verificar datos de prueba). */
export function sql(consulta: string): string {
  return execFileSync(
    "psql",
    [DB_URL, "-tA", "-v", "ON_ERROR_STOP=1", "-c", consulta],
    { encoding: "utf8" },
  ).trim();
}

export async function ingresar(page: Page, u: Usuario): Promise<void> {
  await page.goto("/cuenta/ingresar");
  await page.locator('input[name="email"]').fill(u.email);
  await page.locator('input[name="contrasena"]').fill(CONTRASENA);
  await page
    .getByRole("button", { name: "Ingresar", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL((url) => url.pathname === "/cuenta");
}

export interface DatosEmpleo {
  titulo: string;
  remoto?: boolean;
  web?: string;
  sinLocalidad?: boolean;
  descripcion?: string;
}

/** Publicar → rubro → borrador. Devuelve el id del aviso (está en la URL). */
export async function empezar(page: Page): Promise<number> {
  await page.goto("/cuenta/publicar");
  await page.getByRole("radio", { name: /Empleos/ }).click();
  await page
    .getByRole("radio", { name: "Petróleo y gas", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Continuar con el empleo" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL(/\/cuenta\/publicar\/\d+$/);
  return Number(new URL(page.url()).pathname.split("/").pop());
}

/** Completa el formulario del empleo (sin enviarlo). */
export async function completar(page: Page, d: DatosEmpleo): Promise<void> {
  await page.locator('input[name="titulo"]').fill(d.titulo);
  await page.getByRole("radio", { name: "Senior", exact: true }).click();
  await page.locator('select[name="jornada"]').selectOption("completa");
  if (d.remoto) {
    await page.getByRole("radio", { name: "Remoto", exact: true }).click();
    await expect(page.locator('select[name="localidadId"]')).toBeDisabled();
  } else {
    await page.getByRole("radio", { name: "Presencial", exact: true }).click();
    if (!d.sinLocalidad)
      await page
        .locator('select[name="localidadId"]')
        .selectOption({ label: "Añelo (NQ)" });
  }
  const editor = page.locator(".ProseMirror");
  await editor.click();
  await page.keyboard.type(
    d.descripcion ??
      "Buscamos una persona para supervisar seguridad e higiene en yacimiento, con base en Añelo y diagrama rotativo.",
  );
  await page
    .locator('textarea[name="requisitos"]')
    .fill("Matrícula vigente\nCinco años de experiencia");
  if (d.web) {
    await page
      .getByRole("radio", { name: "En la web de mi empresa", exact: true })
      .click();
    await page.locator('input[name="redireccionUrl"]').fill(d.web);
  }
}

export async function continuarATipo(page: Page): Promise<void> {
  await page
    .getByRole("button", { name: "Continuar: tipo de aviso" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL(/\/tipo$/);
}

export async function continuarARevisar(page: Page): Promise<void> {
  await page
    .getByRole("button", { name: "Continuar: revisar y publicar" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL(/\/revisar$/);
}

export async function publicarDesdeRevisar(page: Page): Promise<void> {
  await page.locator('input[name="terminos"]').check();
  await page
    .getByRole("button", { name: "Publicar aviso" })
    .filter({ visible: true })
    .first()
    .click();
}

/** Crear → completar → tipo → revisar. Deja la página en «Revisar». */
export async function hastaRevisar(
  page: Page,
  d: DatosEmpleo,
): Promise<number> {
  const id = await empezar(page);
  await completar(page, d);
  await continuarATipo(page);
  await continuarARevisar(page);
  return id;
}
