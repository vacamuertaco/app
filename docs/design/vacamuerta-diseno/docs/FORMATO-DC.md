# Cómo leer los archivos `.dc.html`

Cada pantalla es un componente de Claude Design. No es código de producción: es la especificación visual y de comportamiento, con estados navegables. Para implementarla, pasala al stack del repo respetando marcado, textos, estilos y lógica de estados.

## Estructura de un archivo
```html
<x-dc>
  <helmet>  <!-- <link> de fuentes y <style> del componente -->  </helmet>
  <div class="vm" style="...">      <!-- raíz: container-type: inline-size -->
    ...marcado con estilos en línea...
  </div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{ "estado": {"editor":"enum","options":[...],"default":"..."} }'>
class Component extends DCLogic {
  renderVals() { return { ... } }   // datos y handlers que usa el marcado
}
</script>
```

## Sintaxis del marcado
- `{{nombre}}`: valor que devuelve `renderVals()` (texto, estilo, handler o booleano). Solo búsquedas, sin expresiones.
- `<sc-if value="{{cond}}">…</sc-if>`: se muestra si `cond` es verdadero. `hint-placeholder-val` es solo para el editor.
- `<sc-for list="{{lista}}" as="item">…{{item.campo}}…</sc-for>`: repite por cada elemento.
- `<dc-import name="Componente" prop="valor">`: incrusta otro componente. Así funcionan los `Mobile*.dc.html` (envuelven al de escritorio a 390 px) y los envoltorios como `Error404.dc.html` (`Error` con `tipo="404"`).
- `onClick`, `onChange`, `onSubmit`: reciben handlers de `renderVals()`.

## Estados
- La propiedad `estado` (o `vista`, `paso`, `resultado`, `variante`, `tipo`, `denuncia`, según la pantalla) fija el estado inicial. Las opciones de cada pantalla están en `docs/INVENTARIO.md`.
- Al interactuar, el componente pasa a su propio `state` (bandera `t: true`) y simula la respuesta del servidor con `setTimeout`. El error de servidor simulado falla una sola vez y el reintento funciona.
- Los datos de ejemplo están en arrays dentro del script (`RAW`, `ROWS`, `DATA`).

## Responsive
La raíz usa `container-type: inline-size` y las reglas `@container (max-width: …)` del `<style>`. Puntos usados: 1100, 1000, 900, 860 y 700 px.

## `canvas.json`
Posición, tamaño y título de cada artboard en el lienzo, y las notas de cada bloque. Sirve como índice; no hace falta en la app.

## Cómo verlos
Los archivos dependen del runtime de Claude Design (`support.js`), que no se exporta. Para verlos funcionando, abrí el lienzo: https://claude.ai/artifact/L4fz1hzfymubYM6sB2FGGy
