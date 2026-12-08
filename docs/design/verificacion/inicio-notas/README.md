# Verificación pixel a pixel: Home, listado y ficha de notas (Fase 4, PR C)

Mismo método que `../empleos/README.md`: Chromium de Playwright, `deviceScaleFactor` 1, viewports
1440 × 900, 768 × 1024 y 390 × 844, página completa después de `document.fonts.ready`, pixelmatch
con `threshold: 0.1` (si los altos difieren, la diferencia cuenta). La implementación se renderiza
con los datos de ejemplo del diseño (las 6 notas de `Main.dc.html` y las 9 de `Notas.dc.html`, los
4 empleos y los conteos de la Home) en páginas de prueba locales que no se commitean.

Cada `*.jpg` muestra referencia | implementación | mapa de diferencias (1440 al 33 %, 390 al 75 %).
El 768 se verificó igual, pero no se guarda la imagen.

Normalizaciones de la captura (no son desvíos):

- El runtime del diseño envuelve cada valor interpolado en `<span class="sc-interp">`. Se
  desenvuelve en la referencia antes de capturar, como en Empleos.
- Carrusel: los clics (pasar a la nota 2, pausar) se hacen antes de esa normalización, para que el
  runtime del prototipo actualice el ícono de pausa.
- Después de un clic, Chrome reusa la foto ya decodificada con otro remuestreo. La foto se vuelve a
  pedir (`?r=1`) en las dos capturas.

| Pantalla | Estado | Referencia | 1440 | 768 | 390 |
| --- | --- | --- | --- | --- | --- |
| Home | con datos (empleos, notas) | Main.dc.html | 0 px | 0 px | 0 px |
| Home | carrusel en la nota 2, pausado | Main.dc.html | 0 px | 0 px | 0 px |
| Home | sin notas (bloque oculto) | Main.dc.html sin la sección de notas | 0 px | 0 px | 0 px |
| Notas | todas | Notas.dc.html | 0 px | 0 px | 0 px |
| Notas | filtro «Empleos» | Notas.dc.html | 0 px | 0 px | 0 px |
| Notas | «Mostrar más notas» | Notas.dc.html | 0 px | 0 px | 0 px |
| Ficha de nota | sin fuente enlazada | FichaNota.dc.html | 0 px | 0 px | 0 px |
| Ficha de nota | con fuente enlazada | FichaNota.dc.html | 0 px | 0 px | 0 px |

Regresión: el listado y la ficha de Empleos (`../empleos/`) siguen en 0 px. El sitio (`../sitio/`)
también, salvo la diferencia ya documentada del placeholder de Contacto (322 px). La Home del sitio
se compara con los conteos en blanco, porque no hay base local.

## Desvíos declarados (aplicados a la referencia antes de capturar)

### Home

- **Solo Empleos (Fase 4):** no se muestran los bloques de Inmuebles, Vehículos y Servicios, ni la
  línea del prototipo «Conteos reales en producción.». «Explorá por categoría» queda con los conteos
  reales de las cuatro categorías.
- **Premium y Destacado (hasta la Fase 6):** las 4 tarjetas de «Oportunidades laborales destacadas»
  son los 4 Empleos más recientes, todos con la variante Simple del diseño (la tarjeta 4). No llevan
  insignia, borde ni sombra de Premium o Destacado. El pie de la tarjeta muestra «Publicado
  dd/mm/aaaa» en lugar del sueldo.
- **Primera línea de condiciones:** el diagrama (régimen) si el aviso lo tiene. Si no, la jornada.
  Después va la modalidad. El diseño muestra en la tarjeta 3 una línea de licencia que el aviso no
  tiene como dato, así que ahí va el ícono de calendario.
- **Confidencial:** escudo en lugar de iniciales y «Empresa confidencial · rubro».
- **Subtítulo:** «Puestos publicados esta semana en la cuenca.» solo si los 4 son de los últimos 7
  días. Si no, «Los últimos puestos publicados en la cuenca.».
- **Bloques vacíos:** sin Empleos activos, el bloque de Empleos no se muestra. Sin notas
  publicadas, el bloque de notas tampoco. Si no hay notas destacadas, el carrusel muestra la más
  reciente.
- **Conteos:** si la base falla, el conteo queda en blanco (sin número inventado).

### Notas (listado y ficha)

- Una nota sin foto muestra solo el degradé del diseño, sin el rótulo «Imagen de ejemplo». En la
  ficha, sin foto no hay figura. El pie de foto suma el crédito («{alt}. {crédito}»).
- Las pestañas de sección y «Mostrar más notas» son enlaces: el filtro y la página viven en la URL
  (`?seccion=&pagina=`), compartibles y sin indexar.
- Estados que el diseño no dibuja, con el mismo estilo que el contador: «Todavía no hay notas
  publicadas.», «Todavía no hay notas de esta sección.» y «No pudimos cargar las notas. Probá de
  nuevo en unos minutos.».
- Cuerpo: además de `p` y `h2` del diseño, admite `h3`, `b`, `i`, `u`, `s` y listas (control de la
  base). `h3` y las listas tienen estilos propios (`.vm-cuerpo-nota` en `globales.css`) que el
  diseño no muestra.
- «Más notas para la cuenca»: si no hay otras notas publicadas, el título no se muestra.
- La CSP suma el origen de Supabase a `img-src`, porque las fotos de las notas vienen de su
  Storage público.
