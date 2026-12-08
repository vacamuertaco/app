# Verificación pixel a pixel: publicación de Empleos (Fase 3, PR B)

Mismo método que `../sitio/README.md`: Chromium de Playwright, `deviceScaleFactor` 1, viewports
1440 × 900 y 390 × 844, página completa después de `document.fonts.ready`, pixelmatch con
`threshold: 0.1` (si los altos difieren, la diferencia cuenta). La implementación se renderiza con
los datos de ejemplo del diseño en páginas de prueba locales que no se commitean.

Cada `*.jpg` muestra referencia | implementación | mapa de diferencias (1440 al 33 %, 390 al 75 %).

| Pantalla | Referencia | 1440 | 390 |
| --- | --- | --- | --- |
| Publicar | Publicar.dc.html | 0,08 % | 0,15 % |
| Datos del empleo | PublicarEmpleo.dc.html | 14,0 % | 18,5 % |
| Tipo de aviso | PublicarTipo.dc.html (Simple) | 0,00 % | 0,11 % |
| Revisar y publicar | PublicarRevisar.dc.html (Simple) | 0,07 % | 0,13 % |
| Aviso publicado | AvisoPublicado.dc.html | 0,57 % | 1,44 % |
| Mis avisos | MisAvisos.dc.html | 5,8 % | 9,5 % |

## Desvíos declarados (aplicados a la referencia antes de capturar)

- **Todas:** el menú lateral muestra solo «Panel de control» y «Mis avisos» (el resto es de fases
  siguientes).
- **Aviso publicado:** sin bloque «Enlace para compartir» ni «Ver mi aviso» (la ficha pública es
  Fase 4). La nota de pagos es [PROPUESTA]: no hay checkout. La diferencia que queda está en los
  botones: «Ir a Mis avisos» pasa a ser el principal porque ya no está «Ver mi aviso».
- **Mis avisos:** sin «Ver», «Destacar este aviso», «Renovar destaque», estadísticas
  («812 vistas · 9 interesados»), «Importar avisos» ni la campana. Lo que queda es la campana y unos
  3 px por tarjeta en la fila de acciones, donde estaba la línea de estadísticas.

## Diferencias abiertas (preguntas de diseño)

- **Datos del empleo, «Sobre el puesto»** (`pregunta-editor-sobre-el-puesto.jpg`): el diseño
  muestra un textarea y la decisión 3 pide un editor de texto enriquecido. La barra de formato suma
  unos 46 px, y todo lo que sigue se corre esa altura. Las secciones 1 a 3 coinciden píxel a píxel
  (salvo la etiqueta del diagrama, que sale de la base: «Rotativo 14x14»).
- **Datos del empleo, «Cómo recibís las postulaciones» y contacto**
  (`pregunta-canales-y-contacto.jpg`): el diseño no tiene la elección email / web de la empresa
  (DA-25), WhatsApp (deshabilitado en Simple), hasta 5 preguntas ni el teléfono opcional. El bloque
  es [PROPUESTA] y explica el resto del alto de la página.
