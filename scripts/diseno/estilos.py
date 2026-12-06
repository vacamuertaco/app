"""Genera packages/ui/src/diseno/estilos.css: unión de los <style> de las pantallas del bloque Cuenta.

Uso: python3 scripts/diseno/estilos.py
- Separa cada <style> en reglas de primer nivel (respetando @container/@media/@keyframes anidados)
  y quita las repetidas, manteniendo el orden de aparición.
- Pasa los colores a tokens (tokens.css) y reemplaza los selectores [style*="…"] por clases
  (React serializa el atributo style distinto: «prop:valor» sin espacio).
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
PANTALLAS = RAIZ / "docs/design/vacamuerta-diseno/pantallas"
PANTALLAS_CUENTA = ["Acceso", "Activacion", "RecuperarContrasena", "Error", "Panel", "Ajustes"]
TOKENS = (RAIZ / "packages/ui/src/diseno/tokens.css").read_text()
DESTINO = RAIZ / "packages/ui/src/diseno/estilos.css"

tok = {}
for m in re.finditer(r"(--vm-[a-z0-9-]+):\s*(#[0-9a-fA-F]{6})", TOKENS):
    tok.setdefault(m.group(2).lower(), m.group(1))

CLASES = [
    (r'\[style\*="justify-content: space-between"\]', ".vm-sb"),
    (r'\[style\*="max-width: 1268px"\]', ".vm-w1268"),
    (r'aside\[style\*="sticky"\]', "aside.vm-sticky"),
    (r'\[style\*="font-size: 34px"\]', ".vm-fs34"),
    (r'\[style\*="padding: 28px 32px"\]', ".vm-p2832"),
    (r'\[style\*="padding: 20px 32px"\]', ".vm-p2032"),
]


def reglas(css: str):
    out, i, n = [], 0, len(css)
    while i < n:
        while i < n and css[i].isspace():
            i += 1
        if i >= n:
            break
        j, prof = i, 0
        while j < n:
            if css[j] == "{":
                prof += 1
            elif css[j] == "}":
                prof -= 1
                if prof == 0:
                    j += 1
                    break
            j += 1
        out.append(re.sub(r"\s*\n\s*", "", css[i:j]).strip())
        i = j
    return out


def color(r: str) -> str:
    def f(m):
        h = m.group(0).lower()
        if len(h) == 4:
            h = "#" + "".join(c * 2 for c in h[1:])
        return f"var({tok[h]})" if h in tok else m.group(0)
    return re.sub(r"#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b", f, r)


vistas, todas = set(), []
for p in PANTALLAS_CUENTA:
    src = (PANTALLAS / f"{p}.dc.html").read_text()
    for bloque in re.findall(r"<style>(.*?)</style>", src, re.S):
        for r in reglas(bloque):
            if r not in vistas:
                vistas.add(r)
                todas.append(r)

texto = "\n".join(todas)
for patron, clase in CLASES:
    texto = re.sub(patron, clase, texto)
texto = color(texto).replace("url(/_blob/c1b67d2e0cdeb9f0f9115ce139cd7e0a)", "url(/img/acceso-fondo.jpg)")
texto = texto.replace("#f1f6f7", "var(--vm-skeleton-shine)")
CABECERA = """/*
 * Estilos base del diseño (bloque Cuenta). GENERADO con scripts/diseno/estilos.py: no editar a mano.
 * Unión de los <style> de Acceso, Activacion, RecuperarContrasena, Error, Panel y Ajustes
 * (docs/design/vacamuerta-diseno/pantallas), sin reglas repetidas. Colores pasados a tokens. Las
 * reglas que miraban el atributo style ([style*="…"]) usan clases explícitas: vm-sb, vm-w1268,
 * vm-sticky, vm-fs34, vm-p2832, vm-p2032 (React serializa style distinto).
 */
"""
DESTINO.write_text(CABECERA + texto + "\n")
print(len(todas), "reglas")
