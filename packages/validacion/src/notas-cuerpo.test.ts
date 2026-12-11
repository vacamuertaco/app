import { describe, expect, it } from "vitest";
import { cuerpoAHtml, hayPerdidas, htmlACuerpo } from "./notas-cuerpo";
import { sanearHtmlNota } from "./html";

const ida = (h: string) => cuerpoAHtml(htmlACuerpo(h).texto);

describe("cuerpo de la nota: HTML → texto → HTML sin pérdida", () => {
  it("párrafos separados por una línea en blanco", () => {
    expect(cuerpoAHtml("Uno.\n\nDos.")).toBe("<p>Uno.</p><p>Dos.</p>");
    expect(htmlACuerpo("<p>Uno.</p><p>Dos.</p>").texto).toBe("Uno.\n\nDos.");
  });

  it("«## » es un intertítulo h2 y «### » un h3", () => {
    expect(cuerpoAHtml("## Lo primero\nTexto debajo.\n\n### Detalle\n\nMás texto")).toBe(
      "<h2>Lo primero</h2><p>Texto debajo.</p><h3>Detalle</h3><p>Más texto</p>",
    );
    const html = "<p>Intro.</p><h2>Lo primero</h2><p>Texto.</p><h3>Detalle</h3><p>Más.</p>";
    expect(htmlACuerpo(html).texto).toBe("Intro.\n\n## Lo primero\n\nTexto.\n\n### Detalle\n\nMás.");
    expect(ida(html)).toBe(html);
  });

  it("listas con viñetas y numeradas", () => {
    expect(cuerpoAHtml("- Uno\n- Dos\n\n1. Primero\n2. Segundo")).toBe(
      "<ul><li>Uno</li><li>Dos</li></ul><ol><li>Primero</li><li>Segundo</li></ol>",
    );
    const html = "<ul><li>Uno</li><li>Dos</li></ul><p>Entre medio.</p><ol><li>A</li><li>B</li><li>C</li></ol>";
    expect(htmlACuerpo(html).texto).toBe("- Uno\n- Dos\n\nEntre medio.\n\n1. A\n2. B\n3. C");
    expect(ida(html)).toBe(html);
  });

  it("los números de la lista numerada y las viñetas «*» se normalizan, no se pierden", () => {
    expect(cuerpoAHtml("7. a\n9. b")).toBe("<ol><li>a</li><li>b</li></ol>");
    expect(cuerpoAHtml("* a\n* b")).toBe("<ul><li>a</li><li>b</li></ul>");
  });

  it("un salto de línea dentro de un párrafo es un <br>", () => {
    expect(cuerpoAHtml("Línea uno\nLínea dos")).toBe("<p>Línea uno<br>Línea dos</p>");
    expect(htmlACuerpo("<p>Línea uno<br>Línea dos</p>").texto).toBe("Línea uno\nLínea dos");
  });

  it("una línea que parece una marca se escribe con barra y vuelve igual", () => {
    const html = "<p>Antes<br>## no es título<br>- ni lista<br>1. ni numerada</p>";
    const t = htmlACuerpo(html).texto;
    expect(t).toBe("Antes\n\\## no es título\n\\- ni lista\n\\1. ni numerada");
    expect(cuerpoAHtml(t)).toBe(html);
    // Una barra literal delante de una marca se duplica y también vuelve.
    const h2 = "<p>\\## literal</p>";
    expect(ida(h2)).toBe(h2);
    expect(htmlACuerpo(h2).texto).toBe("\\\\## literal");
  });

  it("«##» o «-» sin texto, y los espacios al inicio, son texto común", () => {
    expect(cuerpoAHtml("##\n\n-\n\n  - con sangría")).toBe("<p>##</p><p>-</p><ul><li>con sangría</li></ul>");
  });

  it("el texto del usuario nunca se interpreta como HTML", () => {
    const html = cuerpoAHtml("Sueldo < 2 millones & <script>alert(1)</script> <b>x</b> \"comillas\" 'simples'");
    expect(html).not.toMatch(/<script|<b>/);
    expect(html).toBe(sanearHtmlNota(html));
    expect(htmlACuerpo(html).texto).toBe("Sueldo < 2 millones & <script>alert(1)</script> <b>x</b> \"comillas\" 'simples'");
    expect(ida(html)).toBe(html);
  });

  it("las notas de ejemplo de staging (p + h2) vuelven idénticas", () => {
    const notas = [
      "<p>Un CV para trabajar en yacimiento tiene que responder rápido tres preguntas.</p><h2>Lo primero que se lee</h2><p>Arriba de todo, tu puesto o tu oficio.</p><h2>Cursos y licencias</h2><p>Listá los cursos con el año.</p>",
      "<p>Antes de firmar, visitá el inmueble y pedí todo por escrito.</p><h2>El contrato</h2><p>Leé la duración.</p>",
      "<p>Qué preguntas suelen hacer y qué conviene llevar resuelto.</p>",
    ];
    for (const h of notas) {
      const c = htmlACuerpo(h);
      expect(hayPerdidas(c.perdidas)).toBe(false);
      expect(cuerpoAHtml(c.texto)).toBe(h);
    }
  });

  it("vacío", () => {
    expect(cuerpoAHtml("")).toBe("");
    expect(cuerpoAHtml("  \n\n \n")).toBe("");
    expect(htmlACuerpo(null)).toEqual({ texto: "", perdidas: { formatos: [], estructura: false } });
    expect(htmlACuerpo("")).toEqual({ texto: "", perdidas: { formatos: [], estructura: false } });
  });

  it("cualquier texto, convertido dos veces, queda igual (canónico) y sin pérdidas", () => {
    // Generador con semilla fija: mezcla de párrafos, títulos, listas, marcas escapadas y símbolos.
    let semilla = 20261215;
    const azar = (n: number) => {
      semilla = (semilla * 1664525 + 1013904223) % 4294967296;
      return semilla % n;
    };
    const palabras = ["pozo", "Añelo", "&", "<", ">", "\"", "'", "-", "*", "##", "###", "1.", "\\", "#", "x", "α", "😀", "a b"];
    const linea = () => {
      const marca = ["", "", "", "## ", "### ", "- ", "* ", "1. ", "12. ", "\\", "\\\\## ", "  "][azar(12)]!;
      const n = 1 + azar(4);
      return marca + Array.from({ length: n }, () => palabras[azar(palabras.length)]).join(" ");
    };
    for (let i = 0; i < 400; i++) {
      const lineas = Array.from({ length: 1 + azar(10) }, () => (azar(5) === 0 ? "" : linea()));
      const t = lineas.join(azar(6) === 0 ? "\r\n" : "\n");
      const html = cuerpoAHtml(t);
      expect(html, t).toBe(sanearHtmlNota(html));
      const c = htmlACuerpo(html);
      expect(hayPerdidas(c.perdidas), t).toBe(false);
      // Ida y vuelta: el HTML que sale del texto vuelve a ser el mismo HTML…
      expect(cuerpoAHtml(c.texto), JSON.stringify(t)).toBe(html);
      // …y el texto canónico es estable.
      expect(htmlACuerpo(cuerpoAHtml(c.texto)).texto, JSON.stringify(t)).toBe(c.texto);
    }
  });
});

describe("cuerpo de la nota: lo que el texto no conserva se informa, no se borra en silencio", () => {
  it("negrita, cursiva, subrayado y tachado", () => {
    const c = htmlACuerpo("<p>Hola <b>fuerte</b>, <i>suave</i>, <u>marcado</u> y <s>tachado</s>.</p>");
    expect(c.perdidas.formatos).toEqual(["negrita", "cursiva", "subrayado", "tachado"]);
    expect(c.texto).toBe("Hola fuerte, suave, marcado y tachado.");
    expect(hayPerdidas(c.perdidas)).toBe(true);
  });

  it("listas anidadas y saltos de línea dentro de un título o un ítem", () => {
    expect(htmlACuerpo("<ul><li>A<ul><li>A1</li></ul></li><li>B</li></ul>").perdidas.estructura).toBe(true);
    expect(htmlACuerpo("<h2>Dos<br>líneas</h2>").perdidas.estructura).toBe(true);
    expect(htmlACuerpo("<ul><li>Dos<br>líneas</li></ul>").perdidas.estructura).toBe(true);
    expect(htmlACuerpo("<p>Uno<br><br>Dos</p>").perdidas.estructura).toBe(true);
  });

  it("aun con pérdidas, ningún texto desaparece", () => {
    const c = htmlACuerpo("<ul><li>A<ul><li>A1</li></ul></li><li>B</li></ul>");
    expect(c.texto).toContain("A1");
    expect(c.texto).toContain("B");
  });

  it("lo que la lista blanca no admite (enlaces, scripts) se saneó antes de mirarlo", () => {
    const c = htmlACuerpo('<p>Mirá <a href="https://x.test">acá</a><script>alert(1)</script></p>');
    expect(c.texto).toBe("Mirá acá");
    expect(hayPerdidas(c.perdidas)).toBe(false);
  });
});
