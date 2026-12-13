# scripts/diseno

Herramientas para portar las pantallas del diseño (`docs/design/vacamuerta-diseno/pantallas/*.dc.html`)
a la app **sin reinterpretarlas**: mismo DOM, mismos estilos, mismos textos.

## `dc2jsx.py` — pantalla `.dc.html` → JSX

```bash
python3 scripts/diseno/dc2jsx.py docs/design/vacamuerta-diseno/pantallas/Acceso.dc.html > /tmp/Acceso.tsx
```

- Convierte el marcado del prototipo a JSX con los estilos en línea como objetos de React.
- Los colores hex se reemplazan por `var(--vm-*)` y las fuentes por las variables de `tokens.css`.
- Los atributos se pasan a su forma React (`class` → `className`, `for` → `htmlFor`, etc.).
- Se conservan los espacios entre elementos (`{" "}`): cambian el layout de los contenedores `inline`/`flex-wrap`.
- Las expresiones del prototipo (`{{valor}}`) quedan marcadas para resolverlas a mano con un objeto `v` que
  replica `renderVals` del prototipo.

La salida es un punto de partida. Cada vista de `apps/web/app/_vistas` y `apps/web/app/cuenta/_vistas`
se adaptó a mano. Ahí se conectaron los formularios a las server actions, se quitaron los botones de
«Prototipo:» y se aplicaron los desvíos declarados en el PR. Volver a correr el conversor **no** reemplaza
esas vistas: sirve para comparar si el diseño cambia.

React serializa los estilos en línea de otra manera que el navegador. Por eso los selectores del prototipo
del tipo `[style*="…"]` se reemplazaron por clases: `vm-sb`, `vm-w1268`, `vm-sticky`, `vm-fs34`, `vm-p2832`
y `vm-p2032`.

## `estilos.py` — CSS de las pantallas → `packages/ui/src/diseno/estilos.css`

```bash
python3 scripts/diseno/estilos.py > packages/ui/src/diseno/estilos.css
```

- Junta los bloques `<style>` de las pantallas por **grupo**. El bloque Cuenta es un grupo (`.p-cuenta`)
  y cada pantalla del sitio público tiene el suyo (`.p-main`, `.p-contacto`, …). El BackOffice tiene el suyo
  (`GRUPOS_BO`: `.p-bo`, salida `packages/ui/src/diseno/estilos-bo.css`, solo `BOLogin`):
  el mismo comando lo escribe junto con `estilos.css`.
- Acota cada regla a la raíz de su grupo con `:where()`: `.vm .h1` pasa a `.vm:where(.p-main) .h1`, con la
  misma especificidad. Hace falta porque el diseño repite selectores con valores distintos entre
  pantallas (por ejemplo `.h1` mide 36 px en celular en la home y 30 px en Cuenta). La raíz de cada
  pantalla lleva su clase (`className="vm p-main"`).
- Separa las reglas de nivel superior (incluidas `@media` y `@container`) y elimina duplicados dentro
  del grupo.
- Mapea colores a tokens y los selectores `[style*=…]` a las clases de arriba.
- El archivo generado no se edita a mano.
- `tokens.css` es copia literal de los tokens del diseño. Agrega solo `--vm-skeleton-shine` y `--vm-danger-row`, porque los
  colores `#f1f6f7` y `#fdf6f5` (fila en confirmación de BONotas) no tenían token.

## Verificación pixel a pixel

Las pantallas se verificaron contra la referencia navegable con Playwright y pixelmatch:

- Mismo navegador (Chromium), mismo viewport: 1440 × 900 y 390 × 844. Los emails, a 600 px.
- Captura de página completa.
- Se quita la banda «Datos de ejemplo».
- Los desvíos declarados en el PR (por ejemplo, el texto F-01 o los bloques de fases posteriores) se aplican
  **a la referencia** antes de capturar. Así todo lo demás se compara 1:1.
- Los estados que no se pueden provocar sin backend (error de servidor, reenvío en curso, cuenta activa) se
  mostraron con páginas de prueba locales que renderizan la misma vista con el estado inicial
  correspondiente. Esas páginas no se commitean.

Resultado: 50 capturas (25 estados × 2 anchos) y los 2 emails con diferencia 0 px. Las capturas de la
implementación están en `docs/design/verificacion/`.

El sitio público (inicio, páginas estáticas, legales, mantenimiento y errores) se verificó igual, a 1440, 768 y
390 px, y se sumó una comparación de valores calculados. El detalle está en `docs/design/verificacion/sitio/`.
