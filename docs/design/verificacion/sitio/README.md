# Verificación pixel a pixel: sitio público

Se compararon las pantallas implementadas con la referencia navegable (`docs/design/referencia-navegable`,
servida por HTTP con `python3 -m http.server`), en el mismo navegador y con el mismo viewport.

## Método

- Chromium de Playwright, `deviceScaleFactor` 1. Viewports: 1440 × 900, 768 × 1024 y 390 × 844.
- Captura de página completa, después de `document.fonts.ready`. Sin animaciones ni cursor, y sin foco ni hover.
- Se quita la banda «Datos de ejemplo» de la referencia.
- pixelmatch con `threshold: 0.1`. Si los altos no coinciden, la imagen más baja se rellena y la diferencia cuenta.
- La implementación es un `next build` + `next start` local, sin sesión.
- Los desvíos declarados (ver abajo) se aplican **a la referencia** antes de capturar. Así el resto se compara 1:1:
  - Inicio sin datos: se quitan los bloques de avisos y de notas, los conteos quedan en «0 avisos activos» y se quita la nota «Conteos reales en producción.».
  - Contacto enviado: se quita la frase con el número de ejemplo C-10482.
  - Mantenimiento: «sábado 05/12» pasa a la fecha del día de la prueba, porque la hora sale de `MANTENIMIENTO_VUELVE`.
- Los estados que no se pueden provocar sin backend (Contacto enviado, error 500) se renderizan con páginas de prueba locales. Esas páginas usan la misma vista con el estado inicial correspondiente y no se commitean.

Cada `*.jpg` muestra referencia | implementación | mapa de diferencias (escala: 1440 al 33 %, 768 al 50 %, 390 al 75 %).

## Resultado

| Caso | 1440 | 768 | 390 |
|---|---|---|---|
| `inicio` | 0 px (1881 px de alto) | 0 px (2583 px de alto) | 0 px (3635 px de alto) |
| `inicio-pestana-servicios` | 0 px (1881 px de alto) | 0 px (2583 px de alto) | 0 px (3635 px de alto) |
| `inicio-menu-celular` | — | 0 px (2583 px de alto) | 0 px (3635 px de alto) |
| `como-funciona` | 0 px (1748 px de alto) | 0 px (2386 px de alto) | 0 px (3582 px de alto) |
| `sobre-nosotros` | 0 px (1574 px de alto) | 0 px (1730 px de alto) | 0 px (2336 px de alto) |
| `preguntas-frecuentes` | 0 px (5616 px de alto) | 0 px (6538 px de alto) | 0 px (9146 px de alto) |
| `contacto` | 322 px (1359 px de alto) | 322 px (1924 px de alto) | 322 px (2203 px de alto) |
| `contacto-sin-placeholder` | 0 px (1359 px de alto) | 0 px (1924 px de alto) | 0 px (2203 px de alto) |
| `contacto-enviado` | 0 px (1119 px de alto) | 0 px (1550 px de alto) | 0 px (1741 px de alto) |
| `terminos` | 0 px (2185 px de alto) | 0 px (2806 px de alto) | 0 px (3017 px de alto) |
| `privacidad` | 0 px (2076 px de alto) | 0 px (2670 px de alto) | 0 px (2882 px de alto) |
| `reglas` | 0 px (1967 px de alto) | 0 px (2535 px de alto) | 0 px (2746 px de alto) |
| `cookies` | 0 px (1422 px de alto) | 0 px (1858 px de alto) | 0 px (2070 px de alto) |
| `mantenimiento` | 0 px (900 px de alto) | 0 px (1024 px de alto) | 0 px (844 px de alto) |
| `error-404` | 0 px (900 px de alto) | 0 px (1024 px de alto) | 0 px (844 px de alto) |
| `error-500` | 0 px (900 px de alto) | 0 px (1024 px de alto) | 0 px (844 px de alto) |

Las 50 capturas de Cuenta (acceso, activación, recuperación, panel, errores) se volvieron a correr después del
cambio de CSS por pantalla: todas dan 0 px.

### Única diferencia: placeholder de «Código del aviso» en Contacto (322 px)

`Contacto.dc.html` usa `font-family: 'IBM Plex Mono'` en ese campo, pero no carga esa fuente: su `<link>` de Google
Fonts trae solo Archivo y Public Sans. Por eso la referencia cae a la monoespaciada del sistema. La implementación
usa la IBM Plex Mono del sistema de diseño (`--vm-font-mono`), que sí está cargada. Con el placeholder quitado en
ambas (`contacto-sin-placeholder`) la página da 0 px.

## Valores medidos

`medidas.json` tiene 1278 valores calculados (`getComputedStyle`) de referencia e implementación, en cada página y
ancho:

- cabecera: alto, fondo, ancho máximo y márgenes del contenedor;
- logo, `h1`, primer `h2` y primer `p` del contenido: familia, tamaño, peso, interlineado, espaciado y color;
- `main`: ancho máximo, padding y gaps;
- botón amarillo: alto, padding, radio, color, tamaño y peso de letra;
- campos `.fld`: alto, borde, radio y tamaño de letra;
- pie: columnas de la grilla, padding y tamaño de letra de la franja legal.

Resultado: 1278 iguales, 0 distintos. En `font-family` se compara la primera familia, porque `next/font` agrega
su propia fuente de respaldo detrás.

## Fuera de la comparación

- `contacto-errores-1440-solo-implementacion.jpg`: el diseño de Contacto no dibuja errores. Se usan los de
  COMPONENTES.md (borde 2 px `--vm-danger`, fondo `--vm-danger-field` y mensaje `.ferr`), con los mismos valores
  que en Cuenta.
- Cabecera con sesión («Mi panel»): el diseño no tiene esa variante. Ver las preguntas del PR.
