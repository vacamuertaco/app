"""Genera packages/ui/src/diseno/estilos.css: los <style> de las pantallas, acotados por grupo.

Uso: python3 scripts/diseno/estilos.py
- Cada grupo de pantallas (el bloque Cuenta comparte un grupo; cada pantalla del sitio público tiene
  el suyo) se acota a la clase de su raíz con :where(), que no suma especificidad: «.vm .h1» pasa a
  «.vm:where(.p-main) .h1». Así las reglas de una pantalla no se aplican en otra (el diseño repite
  selectores con valores distintos entre pantallas) y la cascada dentro de cada pantalla no cambia.
- Separa cada <style> en reglas de primer nivel (respetando @container/@media/@keyframes anidados)
  y quita las repetidas dentro del grupo, manteniendo el orden de aparición.
- Pasa los colores a tokens (tokens.css) y reemplaza los selectores [style*="…"] por clases
  (React serializa el atributo style distinto: «prop:valor» sin espacio).
"""
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
PANTALLAS = RAIZ / "docs/design/vacamuerta-diseno/pantallas"
GRUPOS = {
    "cuenta": ["Acceso", "Activacion", "RecuperarContrasena", "Error", "Panel", "Ajustes"],
    "main": ["Main"],
    "como-funciona": ["ComoFunciona"],
    "contacto": ["Contacto"],
    "preguntas-frecuentes": ["PreguntasFrecuentes"],
    "sobre-nosotros": ["SobreNosotros"],
    "legal": ["Legal"],
    "publicar": ["Publicar"],
    "publicar-empleo": ["PublicarEmpleo"],
    "publicar-tipo": ["PublicarTipo"],
    "publicar-revisar": ["PublicarRevisar"],
    "aviso-publicado": ["AvisoPublicado"],
    "mis-avisos": ["MisAvisos"],
    "interesados": ["Interesados"],
    "mi-empresa": ["MiEmpresa"],
    "empleos": ["Empleos"],
    "ficha-empleo": ["FichaEmpleo"],
    "notas": ["Notas"],
    "ficha-nota": ["FichaNota"],
}
# Pantallas del BackOffice (apps/admin): archivo aparte, para no sumar CSS a apps/web.
GRUPOS_BO = {
    "bo": ["BOLogin"],
    "bo-notas": ["BONotas", "BONotaEditor", "BOConfiguracion"],
}
TOKENS = (RAIZ / "packages/ui/src/diseno/tokens.css").read_text()
DESTINO = RAIZ / "packages/ui/src/diseno/estilos.css"
DESTINO_BO = RAIZ / "packages/ui/src/diseno/estilos-bo.css"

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


def acotar(regla: str, clase: str) -> str:
    """Acota una regla (o un bloque @container/@media) a la raíz .vm.<clase>."""
    if regla.startswith("@keyframes"):
        return regla
    if regla.startswith("@"):
        h = regla[: regla.index("{")]
        return h + "{" + "".join(acotar(r, clase) for r in reglas(regla[len(h) + 1 : -1])) + "}"
    sel, decl = regla[: regla.index("{")], regla[regla.index("{") :]
    partes = []
    for s in sel.split(","):
        s = s.strip()
        if re.match(r"^\.vm\b(?![-\w])", s):
            s = re.sub(r"^\.vm\b(?![-\w])", f".vm:where(.{clase})", s)
        elif s.startswith("body"):
            s = f"body:has(.vm.{clase})" + s[4:]
        else:
            s = f":where(.{clase}) {s}"
        partes.append(s)
    return ",".join(partes) + decl


def generar(grupos):
    bloques, keyframes = [], {}
    for grupo, pantallas in grupos.items():
        vistas, todas = set(), []
        for p in pantallas:
            src = (PANTALLAS / f"{p}.dc.html").read_text()
            for bloque in re.findall(r"<style>(.*?)</style>", src, re.S):
                for r in reglas(bloque):
                    if r.startswith("@keyframes"):
                        nombre = r.split()[1].split("{")[0]
                        if keyframes.setdefault(nombre, r) != r:
                            raise SystemExit(f"@keyframes {nombre} distinto entre pantallas")
                        continue
                    if r not in vistas:
                        vistas.add(r)
                        todas.append(r)
        clase = f"p-{grupo}"
        bloques.append(f"/* {grupo}: {', '.join(pantallas)} (.vm.{clase}) */\n" + "\n".join(acotar(r, clase) for r in todas))

    texto = "\n".join(keyframes.values()) + "\n" + "\n".join(bloques)
    for patron, clase in CLASES:
        texto = re.sub(patron, clase, texto)
    texto = color(texto).replace("url(/_blob/c1b67d2e0cdeb9f0f9115ce139cd7e0a)", "url(/img/acceso-fondo.jpg)")
    texto = texto.replace("#f1f6f7", "var(--vm-skeleton-shine)")
    return texto, bloques


CABECERA = """/*
 * Estilos de las pantallas del diseño. GENERADO con scripts/diseno/estilos.py: no editar a mano.
 * Fuente: los <style> de docs/design/vacamuerta-diseno/pantallas, acotados por grupo a la clase de la
 * raíz (.vm.p-cuenta, .vm.p-main, …) con :where(), sin reglas repetidas y con los colores en tokens.
 * Las reglas que miraban el atributo style ([style*="…"]) usan clases explícitas: vm-sb, vm-w1268,
 * vm-sticky, vm-fs34, vm-p2832, vm-p2032 (React serializa style distinto).
 */
"""
texto, bloques = generar(GRUPOS)
DESTINO.write_text(CABECERA + texto + "\n")
print(sum(b.count("\n") + 1 for b in bloques), "reglas en", len(bloques), "grupos")

texto_bo, bloques_bo = generar(GRUPOS_BO)
CABECERA_BO = CABECERA.replace("Estilos de las pantallas del diseño.", "Estilos de las pantallas del BackOffice (apps/admin).")
DESTINO_BO.write_text(CABECERA_BO + texto_bo + "\n")
print(sum(b.count("\n") + 1 for b in bloques_bo), "reglas en", len(bloques_bo), "grupos (BackOffice)")
