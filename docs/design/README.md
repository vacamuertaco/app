# Diseños de pantallas (referencia)

Prototipos hechos en Claude Design. Son **la fuente de verdad visual y de contenido: la implementación tiene que ser pixel perfect** respecto de estos archivos, en escritorio (1440 px) y en celular (390 px). No se inventa ni se «mejora» ningún diseño: si algo falta o parece un error, se pregunta antes de decidir. El HTML de los prototipos no se copia tal cual (usan un runtime propio): se reimplementa en React con los componentes de `packages/ui`, reproduciendo exactamente los valores de los archivos.

- Lienzo completo (todas las pantallas, escritorio 1440 y celular 390): https://claude.ai/artifact/L4fz1hzfymubYM6sB2FGGy
- `vacamuerta-diseno/` es el export completo de Claude Design del 05/12/2026 (133 pantallas, tokens, inventario, rutas, reglas de negocio, componentes). **Empezá por `vacamuerta-diseno/CLAUDE.md` y `vacamuerta-diseno/docs/`.** Tokens listos para usar en `vacamuerta-diseno/tokens/`.
- Cada archivo `.dc.html` es un componente con estados (propiedad `estado`/`modo` en `data-props`). Abrirlo como texto: ahí están los textos exactos, los campos, las validaciones visibles y los estados. Sintaxis en `vacamuerta-diseno/docs/FORMATO-DC.md`.
- Los envoltorios `Mobile*` (390 px) solo envuelven al componente de escritorio; el responsive está en las reglas `@container` del componente.
- **Versión navegable:** `referencia-navegable/` es el mismo diseño con su runtime y sus imágenes, para abrirlo en un navegador y comparar. Servirla por HTTP (por ejemplo `cd docs/design/referencia-navegable && python3 -m http.server 8765`) y abrir `http://localhost:8765/Acceso.dc.html` (escritorio, 1440 px) o `http://localhost:8765/MobileAcceso.dc.html` (celular, 390 px). Cada componente se ve en su estado por defecto; los demás estados se leen del archivo (`data-props` y `renderVals()`).
- **Capturas:** `capturas/cuenta/` tiene capturas de referencia de las pantallas del bloque Cuenta (1440, 390 y emails a 600 px). Se agregan carpetas por bloque a medida que se implementan.
- **Comparación pixel a pixel:** renderizar la implementación y la referencia en el mismo navegador, con el mismo viewport, y comparar las capturas (por ejemplo con pixelmatch); las diferencias se corrigen o se declaran en el PR.
- Nota: el diseño original tiene la franja «Datos de ejemplo» arriba; en la implementación no va.
- **Rutas:** `vacamuerta-diseno/docs/RUTAS.md` es solo una sugerencia. Mandan el PRD y las decisiones del fundador (por ejemplo `/cuenta/…` y la URL de ficha `{slug}-{id}` de DA-37).
- Decisiones del diseño aún abiertas: `vacamuerta-diseno/docs/PENDIENTES.md` (no implementar la parte afectada sin confirmar).

## Pixel perfect: qué significa
- Cada valor sale del archivo: tamaños, márgenes y espaciados en px, colores hexadecimales, familias, pesos, tamaños, interlineado y espaciado de letras de cada texto, radios, bordes, sombras, anchos máximos, alturas de campos y botones, íconos.
- Mismos textos, mismo orden, mismos estados (vacío, cargando, error, éxito), mismas transiciones visibles.
- Comportamiento responsive igual al diseño en 390, 768 y 1440 px; los cortes de columna y los anchos máximos como en el archivo.
- Verificación obligatoria en cada PR: capturas de la implementación en 1440 y 390 px de cada pantalla y estado, junto a la lista de valores medidos contra el archivo. Cualquier diferencia se corrige o se declara en el PR con el motivo.
- El orden de prioridad ante una duda es: diseño, luego decisiones F-xx, luego PRD.

## Reglas al implementar
1. Prevalecen `decisiones-complementarias-2026-12-04.md` (F-xx) y el PRD sobre cualquier texto del diseño.
2. Sacar el cartel «Datos de ejemplo» y todo dato inventado; los valores salen de la base o de la configuración.
3. Sin modales: slide-over o confirmación en línea.
4. Tokens (colores, tipografías Archivo / Public Sans / IBM Plex Mono, espaciado, radios) se extraen de estos archivos y reemplazan a los provisionales de `packages/ui/tokens.css`.
5. Accesibilidad AA, foco visible, objetivos táctiles de 44 px en celular.
