import { describe, expect, it } from "vitest";
import { cumpleListaBlanca, decodificarEntidades, sanearHtml, sanearHtmlNota, textoPlano } from "./html";

/**
 * Cargas XSS conocidas (OWASP XSS Filter Evasion Cheat Sheet, PortSwigger XSS cheat sheet y
 * variantes de mXSS). Ninguna puede dejar una etiqueta, un atributo, un manejador `on*`, un
 * `javascript:` ejecutable ni un `<` fuera de la lista blanca.
 */
const CARGAS = [
  `<script>alert(1)</script>`,
  `<SCRIPT SRC=//x.example/xss.js></SCRIPT>`,
  `<scr<script>ipt>alert(1)</scr</script>ipt>`,
  `<script>/*</script><b>ok</b>*/alert(1)</script>`,
  `<img src=x onerror=alert(1)>`,
  `<img src="x" onerror="alert(1)"//`,
  `<IMG SRC=JaVaScRiPt:alert('XSS')>`,
  `<img src=x onerror=&#97;&#108;&#101;&#114;&#116;(1)>`,
  `<svg onload=alert(1)>`,
  `<svg><script>alert(1)</script></svg>`,
  `<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>`,
  `<body onload=alert(1)>`,
  `<iframe src="javascript:alert(1)"></iframe>`,
  `<iframe srcdoc="<script>alert(1)</script>">`,
  `<a href="javascript:alert(1)">clic</a>`,
  `<a href="jav&#x09;ascript:alert(1)">clic</a>`,
  `<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">clic</a>`,
  `<b onmouseover=alert(1)>negrita</b>`,
  `<p style="background:url(javascript:alert(1))">x</p>`,
  `<div style="width:expression(alert(1))">x</div>`,
  `<style>@import 'http://x.example/xss.css';</style>`,
  `<link rel=stylesheet href=//x.example/x.css>`,
  `<meta http-equiv="refresh" content="0;url=javascript:alert(1)">`,
  `<object data="javascript:alert(1)"></object>`,
  `<embed src="javascript:alert(1)">`,
  `<form action="javascript:alert(1)"><input type=submit></form>`,
  `<input autofocus onfocus=alert(1)>`,
  `<details open ontoggle=alert(1)>`,
  `<video><source onerror=alert(1)>`,
  `<base href="javascript:alert(1)//">`,
  `<template><script>alert(1)</script></template>`,
  `<noscript><p title="</noscript><img src=x onerror=alert(1)>">`,
  `<textarea><script>alert(1)</script></textarea>`,
  `<title><script>alert(1)</script></title>`,
  `<!--<img src=x onerror=alert(1)>-->`,
  `<!--><img src=x onerror=alert(1)>-->`,
  `<![CDATA[<img src=x onerror=alert(1)>]]>`,
  `<?xml version="1.0"?><x:script xmlns:x="http://www.w3.org/1999/xhtml">alert(1)</x:script>`,
  `<b title=">" onclick="alert(1)">x</b>`,
  `<b/onclick=alert(1)>x</b>`,
  `<p\nonclick=alert(1)>x</p>`,
  `<<script>script>alert(1)<</script>/script>`,
  `&lt;script&gt;alert(1)&lt;/script&gt;`,
  `<sCrIpT>alert(1)</ScRiPt >`,
  `<script>alert(1)`,
  `<li><a href=# onclick=alert(1)>x</a></li>`,
  `<marquee onstart=alert(1)>x</marquee>`,
  `<keygen autofocus onfocus=alert(1)>`,
  `<x onclick=alert(1)>x</x>`,
  `"><script>alert(1)</script>`,
  `'';!--"<XSS>=&{()}`,
  `<p>uno</p\u0000><script>alert(1)</script>`,
];

describe("sanearHtml: cargas XSS", () => {
  it.each(CARGAS)("%s", (carga) => {
    const limpio = sanearHtml(carga);
    expect(cumpleListaBlanca(limpio), limpio).toBe(true);
    expect(limpio).not.toMatch(/<(?!\/?(?:p|h3|b|i|u|s|ul|ol|li|br)>)/i);
    expect(limpio).not.toMatch(/<[a-z0-9]+\s/i); // ninguna etiqueta con atributos
    expect(limpio).not.toMatch(/<\/?(script|style|iframe|img|svg|a|object|embed|meta|link|base|form)\b/i);
    // Idempotente: sanear lo saneado no cambia nada.
    expect(sanearHtml(limpio)).toBe(limpio);
  });

  it("el contenido de script y style desaparece, no queda como texto", () => {
    expect(sanearHtml(`<p>Hola</p><script>alert(1)</script><style>p{}</style>`)).toBe("<p>Hola</p>");
  });

  it("un script sin cerrar se come el resto (no se muestra código)", () => {
    expect(sanearHtml(`<p>Hola</p><script>alert(1)<p>más`)).toBe("<p>Hola</p>");
  });

  it("los enlaces se quitan y queda el texto (PRD §6.3)", () => {
    expect(sanearHtml(`<p>Mirá <a href="https://x.example">nuestra web</a>.</p>`)).toBe("<p>Mirá nuestra web.</p>");
  });

  it("las entidades codificadas no reviven como etiquetas", () => {
    expect(sanearHtml(`&lt;script&gt;alert(1)&lt;/script&gt;`)).toBe("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("sanearHtml: formato permitido", () => {
  it("conserva la lista blanca y quita los atributos", () => {
    expect(
      sanearHtml(
        `<h3 class="t">Tareas</h3><p style="color:red">Texto <b>b</b> <i>i</i> <u>u</u> <s>s</s><br/>fin</p><ul><li>uno</li></ul><ol><li>dos</li></ol>`,
      ),
    ).toBe(
      `<h3>Tareas</h3><p>Texto <b>b</b> <i>i</i> <u>u</u> <s>s</s><br>fin</p><ul><li>uno</li></ul><ol><li>dos</li></ol>`,
    );
  });

  it("normaliza los equivalentes de los editores", () => {
    expect(sanearHtml(`<div><strong>a</strong> <em>b</em> <del>c</del></div><h1>T</h1>`)).toBe(
      `<p><b>a</b> <i>b</i> <s>c</s></p><h3>T</h3>`,
    );
  });

  it("balancea etiquetas mal cerradas", () => {
    expect(sanearHtml(`<p><b>abierta`)).toBe(`<p><b>abierta</b></p>`);
    expect(sanearHtml(`<b>a<i>b</b>c</i>`)).toBe(`<b>a<i>b</i></b>c`);
    expect(sanearHtml(`</p>texto</b>`)).toBe(`texto`);
  });

  it("no anida bloques dentro de un párrafo y mete los li sueltos en una lista", () => {
    expect(sanearHtml(`<p>uno<p>dos`)).toBe(`<p>uno</p><p>dos</p>`);
    expect(sanearHtml(`<li>suelto</li>`)).toBe(`<ul><li>suelto</li></ul>`);
  });

  it("escapa el texto y deja los < sueltos como texto", () => {
    expect(sanearHtml(`Sueldo < 2 millones & "bono"`)).toBe(`Sueldo &lt; 2 millones &amp; &quot;bono&quot;`);
  });

  it("decodifica acentos y quita controles", () => {
    expect(sanearHtml(`Neuqu&eacute;n\u0007 a&ntilde;o &#8212; ok`)).toBe(`Neuquén año — ok`);
  });

  it("quita etiquetas vacías", () => {
    expect(sanearHtml(`<p><b></b></p><p>ok</p>`)).toBe(`<p>ok</p>`);
  });
});

describe("textoPlano", () => {
  it("bloques y br son saltos de línea; sin etiquetas ni entidades", () => {
    expect(textoPlano(`<h3>Tareas</h3><p>Uno &amp; dos<br>tres</p><ul><li>a</li><li>b</li></ul>`)).toBe(
      "Tareas\nUno & dos\ntres\na\nb",
    );
  });

  it("colapsa espacios", () => {
    expect(textoPlano(`<p>  hola    mundo  </p>`)).toBe("hola mundo");
  });
});

describe("decodificarEntidades", () => {
  it("descarta NUL, controles y sustitutos sueltos", () => {
    expect(decodificarEntidades("a&#0;b&#x1;c&#xD800;d")).toBe("abcd");
  });
  it("deja las desconocidas como texto", () => {
    expect(decodificarEntidades("&noexiste; &amp;")).toBe("&noexiste; &");
  });
});

describe("sanearHtmlNota (cuerpo de las notas)", () => {
  // Lo mismo que controla la base para `nota.cuerpo_html`: la lista blanca de avisos más h2.
  const cumpleNota = (html: string) => /^(?:[^<]|<\/?(?:p|h2|h3|b|i|u|s|ul|ol|li)>|<br>)*$/.test(html);

  it("conserva h2 como intertítulo y pasa h1 a h2", () => {
    expect(sanearHtmlNota("<h1>A</h1><h2 class='x'>B</h2><h4>C</h4><p>D</p>")).toBe(
      "<h2>A</h2><h2>B</h2><h3>C</h3><p>D</p>",
    );
  });
  it("cierra el h2 abierto antes de otro bloque", () => {
    expect(sanearHtmlNota("<h2>Título<p>texto")).toBe("<h2>Título</h2><p>texto</p>");
  });
  it("los avisos siguen sin h2", () => {
    expect(sanearHtml("<h2>A</h2>")).toBe("<h3>A</h3>");
  });
  it.each(CARGAS)("neutraliza %s y cumple el control de la base", (carga) => {
    const limpio = sanearHtmlNota(carga);
    expect(cumpleNota(limpio)).toBe(true);
    expect(sanearHtmlNota(limpio)).toBe(limpio);
  });
  it("textoPlano separa los h2", () => {
    expect(textoPlano(sanearHtmlNota("<h2>A</h2><p>B</p>"))).toBe("A\nB");
  });
});
