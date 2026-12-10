import { deflateSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import { crearUsuario, ingresar, patchComo, sql, tokenDe, type Usuario } from "./apoyo";

/*
 * «Mi empresa» (Fase 2, punto 5) contra Supabase local: datos del perfil, logo en Storage (con
 * validación en el servidor), logo en el listado y la ficha de Empleos, y nunca en un aviso
 * confidencial. La RLS se prueba también con la sesión de otro usuario, sin pasar por la app.
 */

test.describe.configure({ mode: "serial" });

const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const PALABRA = "zl" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");
const NOMBRE = `Logos del Sur ${PALABRA}`;

let duena: Usuario;
let otro: Usuario;
let tercera: Usuario;

/** Aviso de éxito (región «status») o de error (región «alert») con ese texto, a la vista. */
const exito = (page: Page, texto: string) => page.getByRole("status").filter({ hasText: texto });
const falla = (page: Page, texto: string) => page.getByRole("alert").filter({ hasText: texto });

/** PNG real de 8×8 (un color), para que el navegador lo dibuje. */
function png(): Buffer {
  const crc = (b: Buffer) => {
    let c = ~0;
    for (const x of b) {
      c ^= x;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
    return ~c >>> 0;
  };
  const trozo = (tipo: string, datos: Buffer) => {
    const largo = Buffer.alloc(4);
    largo.writeUInt32BE(datos.length);
    const td = Buffer.concat([Buffer.from(tipo, "latin1"), datos]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([largo, td, c]);
  };
  const ihdr = Buffer.from([0, 0, 0, 8, 0, 0, 0, 8, 8, 2, 0, 0, 0]);
  const filas = Buffer.concat(Array.from({ length: 8 }, () => Buffer.from([0, ...Array(8).fill([4, 47, 52]).flat()])));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo("IHDR", ihdr),
    trozo("tEXt", Buffer.from("Author\0Mariela", "latin1")),
    trozo("IDAT", deflateSync(filas)),
    trozo("IEND", Buffer.alloc(0)),
  ]);
}

/** Aviso de Empleos publicado como el sistema (pasa por las reglas de estado). */
function publicar(titulo: string, oculta: boolean): number {
  const id = Number(
    sql(`
      with nuevo as (
        insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                  nombre_anunciante, ocultar_anunciante, contacto_email, atributos)
        select '${duena.id}', s.id,
               (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
               '${titulo}', '<p>Sumate al equipo de ${titulo} en la cuenca, con base en Añelo.</p>',
               (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
               '${NOMBRE}', ${oculta}, 'rrhh-${PALABRA}@empresa.e2e.vacamuerta.test',
               '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Matrícula"]}'::jsonb
        from public.seccion s where s.slug = 'empleos'
        returning id
      )
      select id from nuevo`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${id}`);
  return id;
}

test.beforeAll(async () => {
  duena = await crearUsuario("empresa");
  otro = await crearUsuario("empresa-otro");
  tercera = await crearUsuario("empresa-verif");
});

test("Mi empresa: errores, guardado y logo (sin SVG)", async ({ page }) => {
  await ingresar(page, duena);
  await page.goto("/cuenta/empresa");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.getByRole("radio", { name: /^Empresa/ }).click();
  await page.locator('input[name="nombre"]').fill(NOMBRE);
  await page.locator('input[name="razonSocial"]').fill("Logos del Sur SA");
  await page.locator('input[name="cuit"]').fill("30-71234567-2");
  const guardar = page.getByRole("button", { name: "Guardar cambios" }).filter({ visible: true }).first();
  await guardar.click();
  // Error de validación: aviso visible y anunciado (alert), con «!» y texto; el campo queda marcado.
  const errorAviso = falla(page, "Revisá los campos marcados: faltan datos obligatorios.");
  await expect(errorAviso).toBeVisible();
  await expect(errorAviso).toBeInViewport();
  await expect(errorAviso).toContainText("!");
  await expect(page.locator('input[name="cuit"]')).toHaveAttribute("aria-invalid", "true");
  // Se cierra con el botón.
  await errorAviso.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(errorAviso).toHaveCount(0);

  await page.locator('input[name="cuit"]').fill("30-71234567-1");
  await guardar.click();
  const guardadoAviso = exito(page, "Cambios guardados.");
  await expect(guardadoAviso).toBeVisible();
  await expect(guardadoAviso).toBeInViewport();
  await expect(guardadoAviso).toContainText("✓");
  await expect(page.getByRole("button", { name: "✓ Cambios guardados" })).toBeVisible();
  // Editar el formulario saca el aviso de la vez anterior (ya no es cierto: hay cambios sin guardar).
  await page.locator('input[name="direccion"]').fill("Parque Industrial, lote 14");
  await expect(guardadoAviso).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Guardar cambios" })).toBeVisible();
  await guardar.click();
  await expect(exito(page, "Cambios guardados.")).toBeVisible();
  expect(sql(`select nombre from public.empresa where anunciante_id = '${duena.id}'`)).toBe(NOMBRE);
  expect(sql(`select verificacion_estado from public.empresa where anunciante_id = '${duena.id}'`)).toBe("sin_verificar");

  // SVG: el servidor lo rechaza aunque el navegador lo deje elegir.
  const archivo = page.locator("#archivo-logo");
  await archivo.setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>') });
  await expect(falla(page, "Por ahora no aceptamos logos en SVG. Subilo en PNG, JPG o WebP.")).toBeVisible();

  await archivo.setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png() });
  await expect(exito(page, "Guardamos el logo.")).toBeVisible();
  const url = sql(`select logo_url from public.empresa where anunciante_id = '${duena.id}'`);
  expect(url).toMatch(new RegExp(`/storage/v1/object/public/logos/${duena.id}/[0-9a-f]{24}\\.png$`));
  // Metadatos fuera: el archivo guardado no lleva el texto del PNG original.
  const guardado = Buffer.from(await (await fetch(url)).arrayBuffer());
  expect(guardado.subarray(0, 8)).toEqual(png().subarray(0, 8));
  expect(guardado.toString("latin1")).not.toContain("Mariela");
  await expect(page.getByRole("button", { name: "Cambiar logo" })).toBeVisible();

  // Cambiar el logo: otro aviso (y el archivo anterior se borra).
  await archivo.setInputFiles({ name: "logo2.png", mimeType: "image/png", buffer: png() });
  await expect(exito(page, "Cambiamos el logo.")).toBeVisible();
  expect(sql(`select count(*) from storage.objects where bucket_id = 'logos' and name like '${duena.id}/%'`)).toBe("1");
});

test("los campos de cada fila quedan alineados (mismo borde superior) a 1440, 768 y 390", async ({ page }) => {
  await ingresar(page, duena);
  for (const ancho of [1440, 768, 390]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto("/cuenta/empresa");
    await expect(page.getByRole("heading", { name: "Contacto y zona" })).toBeVisible();
    // Filas = etiquetas con el mismo borde superior dentro de una grilla de 2 o 3 columnas.
    const filas = await page.evaluate(() => {
      const salida: { fila: string; tops: number[] }[] = [];
      for (const g of document.querySelectorAll(".g2, .g3")) {
        const porFila = new Map<number, number[]>();
        for (const l of g.children) {
          const c = l.querySelector("input:not([type=hidden]), select");
          if (!c) continue;
          const y = Math.round(l.getBoundingClientRect().top + scrollY);
          porFila.set(y, [...(porFila.get(y) ?? []), c.getBoundingClientRect().top + scrollY]);
        }
        for (const [y, tops] of porFila) salida.push({ fila: `${y}`, tops });
      }
      return salida;
    });
    expect(filas.some((f) => f.tops.length > 1), `hay filas con varios campos a ${ancho}`).toBe(ancho !== 390);
    for (const f of filas) {
      expect(new Set(f.tops.map((t) => Math.round(t * 10))).size, `fila ${f.fila} a ${ancho}: ${f.tops.join(", ")}`).toBe(1);
    }
  }
});

test("si no hay conexión, guardar y subir logo avisan con un error", async ({ page }) => {
  await ingresar(page, duena);
  await page.goto("/cuenta/empresa");
  // Las server actions viajan como POST a la misma ruta: se cortan para simular la caída.
  await page.route("**/cuenta/empresa", (ruta) => (ruta.request().method() === "POST" ? ruta.abort("failed") : ruta.continue()));
  await page.getByRole("button", { name: "Guardar cambios" }).filter({ visible: true }).first().click();
  const caida = falla(page, "No pudimos completar el pedido. Probá de nuevo en unos segundos.");
  await expect(caida).toBeVisible();
  await expect(caida).toBeInViewport();
  // Tras el error el botón vuelve a estar disponible (no queda «Guardando…»).
  await expect(page.getByRole("button", { name: "Guardar cambios" }).filter({ visible: true }).first()).toBeEnabled();
  await caida.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(caida).toHaveCount(0);

  await page.locator("#archivo-logo").setInputFiles({ name: "logo3.png", mimeType: "image/png", buffer: png() });
  await expect(falla(page, "No pudimos completar el pedido. Probá de nuevo en unos segundos.")).toBeVisible();
  // Sin conexión no cambió nada: el botón vuelve a estar disponible.
  await expect(page.getByRole("button", { name: /^Cambiar logo/ })).toBeEnabled();
});

test("verificación: error sin CUIT, y éxito cuando está completo", async ({ page }) => {
  await ingresar(page, tercera);
  await page.goto("/cuenta/empresa");
  await page.getByRole("radio", { name: /^Empresa/ }).click();
  await page.locator('input[name="nombre"]').fill(`Verificada ${PALABRA}`);
  await page.locator('input[name="razonSocial"]').fill("Verificada SA");
  await page.getByRole("button", { name: "Guardar cambios" }).filter({ visible: true }).first().click();
  await expect(exito(page, "Cambios guardados.")).toBeVisible();

  const pedir = page.getByRole("button", { name: "Solicitar verificación" });
  await pedir.click();
  await expect(falla(page, "Completá el CUIT y la razón social para pedir la verificación.")).toBeVisible();
  expect(sql(`select verificacion_estado from public.empresa where anunciante_id = '${tercera.id}'`)).toBe("sin_verificar");
  await expect(pedir).toBeEnabled();

  await page.locator('input[name="cuit"]').fill("30-71234567-1");
  await page.getByRole("button", { name: "Guardar cambios" }).filter({ visible: true }).first().click();
  await expect(exito(page, "Cambios guardados.")).toBeVisible();
  await pedir.click();
  await expect(exito(page, "Recibimos tu solicitud. Revisamos los datos y te avisamos por mail.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Solicitud enviada" })).toBeDisabled();
  expect(sql(`select verificacion_estado from public.empresa where anunciante_id = '${tercera.id}'`)).toBe("en_revision");
});

test("RLS: otro usuario no ve ni edita la empresa ajena; nadie se verifica solo", async () => {
  const tokenOtro = await tokenDe(otro);
  expect(await patchComo(tokenOtro, `empresa?anunciante_id=eq.${duena.id}`, { nombre: "Hackeada" })).toEqual([]);
  const tokenDuena = await tokenDe(duena);
  expect(await patchComo(tokenDuena, `empresa?anunciante_id=eq.${duena.id}`, { verificacion_estado: "verificada" })).toEqual([]);
  expect(await patchComo(tokenDuena, `empresa?anunciante_id=eq.${duena.id}`, { logo_url: "https://otro.co/x.png" })).toEqual([]);
  expect(sql(`select nombre || '|' || verificacion_estado from public.empresa where anunciante_id = '${duena.id}'`)).toBe(
    `${NOMBRE}|sin_verificar`,
  );
});

test("logo en listado y ficha; nunca en el aviso confidencial", async ({ page }) => {
  const visible = publicar(`Operador ${PALABRA}`, false);
  const conf = publicar(`Supervisor ${PALABRA} reservado`, true);
  const slug = (id: number) => sql(`select slug from public.aviso where id = ${id}`);

  await page.goto(`/empleo/ofertas/?q=${PALABRA}`);
  const logos = page.locator(`img[src*="/logos/${duena.id}/"]`);
  await expect(page.getByRole("heading", { name: /2 empleos en Vaca Muerta/ })).toBeVisible();
  await expect(logos).toHaveCount(1);
  const tarjeta = page.locator("article", { hasText: `Operador ${PALABRA}` });
  await expect(tarjeta.locator(`img[src*="/logos/${duena.id}/"]`)).toHaveCount(1);
  const reservada = page.locator("article", { hasText: `Supervisor ${PALABRA} reservado` });
  await expect(reservada.locator("img")).toHaveCount(0);
  await expect(reservada).not.toContainText(NOMBRE);

  await page.goto(`/empleo/ofertas/${slug(visible)}/`);
  await expect(page.locator(`img[src*="/logos/${duena.id}/"]`).first()).toBeVisible();
  await page.goto(`/empleo/ofertas/${slug(conf)}/`);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("reservado");
  await expect(page.locator(`img[src*="/logos/"]`)).toHaveCount(0);
  expect(await page.content()).not.toContain(`/logos/${duena.id}/`);
});

test("quitar el logo borra el archivo y vuelven las iniciales", async ({ page }) => {
  await ingresar(page, duena);
  await page.goto("/cuenta/empresa");
  await page.getByRole("button", { name: "Quitar", exact: true }).click();
  await expect(exito(page, "Quitamos el logo.")).toBeVisible();
  expect(sql(`select coalesce(logo_url, 'null') from public.empresa where anunciante_id = '${duena.id}'`)).toBe("null");
  expect(sql(`select count(*) from storage.objects where bucket_id = 'logos' and name like '${duena.id}/%'`)).toBe("0");
  await expect(page.getByRole("button", { name: "Subir logo" })).toBeVisible();
});
