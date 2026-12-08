# Verificación pixel a pixel: listado y ficha de Empleos (Fase 4, PR B)

Mismo método que `../sitio/README.md` y `../publicar-empleos/README.md`: Chromium de Playwright,
`deviceScaleFactor` 1, viewports 1440 × 900 y 390 × 844, página completa después de
`document.fonts.ready`, pixelmatch con `threshold: 0.1` (si los altos difieren, la diferencia
cuenta). La implementación se renderiza con los datos de ejemplo del diseño en páginas de prueba
locales que no se commitean; cada estado del diseño se fija cambiando el `default` de su enum
(`Empleos.dc.html`: resultados, filtrado, vacío, cargando, error; `FichaEmpleo.dc.html`: publicado,
cargando, error, no-disponible, y la propiedad `confidencial`).

Cada `*.jpg` muestra referencia | implementación | mapa de diferencias (1440 al 33 %, 390 al 75 %).

Normalización del prototipo (no es un desvío): el runtime del diseño envuelve cada valor interpolado
en `<span class="sc-interp">`. Ese span corta el texto en varios nodos y además toma reglas como
`.chipx span` (24 px). Se desenvuelve en la referencia antes de capturar.

| Pantalla | Estado | Referencia | 1440 | 390 |
| --- | --- | --- | --- | --- |
| Empleos | resultados | Empleos.dc.html | 0 px | 0 px |
| Empleos | filtrado (chips) | Empleos.dc.html | 0 px | 0 px |
| Empleos | vacío | Empleos.dc.html | 0 px | 0 px |
| Empleos | cargando | Empleos.dc.html | 0 px | 0 px |
| Empleos | error | Empleos.dc.html | 0 px | 0 px |
| Empleos | hoja de filtros (celular) | Empleos.dc.html | — | 0 px |
| Ficha | publicado, confidencial | FichaEmpleo.dc.html | 0 px | 0 px |
| Ficha | publicado, empresa con nombre | FichaEmpleo.dc.html (`confidencial: false`) | 0 px | 0 px |
| Ficha | cargando | FichaEmpleo.dc.html | 0 px | 0 px |
| Ficha | error | FichaEmpleo.dc.html | 0 px | 0 px |
| Ficha | no disponible (404) | FichaEmpleo.dc.html | 0 px | 0 px |

Regresión del sitio (`../sitio/`, cabecera y pie compartidos): todas las pantallas siguen en 0 px,
salvo la diferencia ya documentada del placeholder de Contacto (322 px).

## Desvíos declarados (aplicados a la referencia antes de capturar)

### Listado

- Sin el espacio de publicidad (F-13: la publicidad no es de esta fase).
- Tarjeta sin «Guardar» (todavía no hay avisos guardados). «Postularme» pasa a «Ver aviso», que
  lleva a la ficha, porque postularse es la Fase 5.
- Vacío y error: sin la línea «Mostrando 1–12 · actualizado hoy», porque no hay resultados. En error
  el título no lleva la cantidad, porque no se conoce.

### Ficha

- Ruta (breadcrumb) sin el nivel «Seguridad y ambiente», y «Resumen del puesto» sin «Categoría»:
  Empleos tiene un solo nivel de taxonomía, el rubro (DA-06), que el diseño llama «Sector».
- Confidencial: «Empresa confidencial» en la cabecera y en la tarjeta de empresa. El aviso no tiene
  una descripción genérica de la empresa («Empresa de servicios petroleros») para mostrar en su
  lugar.
- Empresa con nombre: el nombre va sin enlace al perfil, y la tarjeta va sin descripción ni «Ver
  perfil de la empresa». El perfil público es de otra fase.
- Sin publicidad, sin «Los avisos vencen solos… reportá este aviso» y sin «Denunciar», junto con su
  diálogo. Las denuncias son de otra fase, y F-05 dice que los avisos Simple no vencen.
- «Otros empleos que pueden interesarte» sin la insignia «Vence en 3 días» (F-05). «Nuevo» se
  muestra en los publicados hoy.
- «Postularme» (cabecera, columna lateral y barra fija del celular) y «Guardar» quedan en su lugar,
  pero deshabilitados (opacidad 0,5, cursor no permitido). Debajo del botón de la columna lateral
  hay una línea: «Todavía no se puede postular desde vacamuerta.co.». Si el aviso tiene postulación
  en la web de la empresa, «Postularme» es un enlace a esa web, habilitado y sin esa línea.
- No disponible: sin la línea «Aviso VM-1048 · Finalizado». El 404 no distingue entre un aviso que no
  existe y uno que dejó de ser público, para no revelar avisos pausados ni eliminados.
- El estado «cargando» del diseño se verificó, pero en producción la ficha no lo usa. A propósito no
  tiene `loading.tsx`: con streaming, el 404 y la redirección por slug viejo dejarían de ser
  respuestas HTTP reales.
