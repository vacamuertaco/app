import { expect, test } from "@playwright/test";
import { sql } from "./apoyo";

/*
 * Contacto del sitio (T104) contra Supabase local, en escritorio y celular: la consulta se guarda con
 * su número, queda el aviso en la cola de emails y la persona ve ese número.
 */

test.describe.configure({ mode: "serial" });

test.beforeEach(() => {
  sql("delete from privado.limite_intento");
});

for (const dispositivo of ["escritorio", "celular @celular"]) {
  test(`enviar una consulta: ${dispositivo}`, async ({ page }) => {
    const correo = `consulta-${Date.now()}-${Math.floor(Math.random() * 1e6)}@e2e.vacamuerta.test`;
    await page.goto("/contacto");
    // El formulario ya está vivo (React lo tomó). No sirve «networkidle»: las precargas de las secciones
    // que todavía no existen quedan abiertas.
    await page.waitForFunction(() => Object.keys(document.querySelector("main form") ?? {}).some((k) => k.startsWith("__reactProps")));
    await expect(page.getByText("contacto@vacamuerta.co")).toBeVisible();
    await expect(page.getByText("Horario de atención")).toHaveCount(0);
    await expect(page.getByText("Tiempo de respuesta")).toHaveCount(0);

    await page.getByRole("button", { name: "Enviar consulta" }).click();
    await expect(page.locator('input[name="nombre"]')).toHaveAttribute("aria-invalid", "true");

    await page.locator('input[name="nombre"]').fill("Martín Prueba");
    await page.locator('input[name="email"]').fill(correo);
    await page.locator('select[name="motivo"]').selectOption("Pagos y facturación");
    await page.locator('input[name="codigo"]').fill("vm-2045");
    await page.locator('textarea[name="mensaje"]').fill("Tengo una duda con un pago.");
    await page.getByRole("button", { name: "Enviar consulta" }).click();

    await expect(page.getByRole("heading", { name: "Recibimos tu consulta" })).toBeVisible();
    const numero = (await page.getByRole("status").locator("code").textContent()) ?? "";
    expect(numero).toMatch(/^C-\d{5,}$/);

    const [id, guardado] = sql(
      `select id || '#' || codigo || ',' || motivo || ',' || codigo_aviso || ',' || mensaje
       from public.consulta_sitio where email = '${correo}'`,
    ).split("#");
    expect(guardado).toBe(`${numero},Pagos y facturación,VM-2045,Tengo una duda con un pago.`);
    expect(sql(`select count(*) from pgmq.q_emails where message = jsonb_build_object('tipo', 'consulta_sitio', 'consulta_id', ${Number(id)})`)).toBe("1");

    await page.getByRole("button", { name: "Enviar otra consulta" }).click();
    await expect(page.locator('textarea[name="mensaje"]')).toHaveValue("");
  });
}
