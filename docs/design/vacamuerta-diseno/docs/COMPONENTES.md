# Componentes y patrones

Patrones que se repiten en todas las pantallas, con sus valores exactos. Usá los tokens de `tokens/tokens.css`. Las clases (`.fld`, `.lbl`, `.tgl`…) están en `tokens/estilos-compartidos.css`.

## Botones
| Variante | Uso | Estilo |
|---|---|---|
| Principal (amarillo) | La acción más importante de la pantalla: Publicar, Pagar, Ver mi aviso | fondo `--vm-yellow`, texto `--vm-ink`, alto 48 px, radio 8 px, padding 0 22 px, 15 px / 700. Hover `--vm-yellow-hover` |
| Oscuro | Acción principal en formularios del panel y BackOffice | fondo `--vm-deep-teal`, texto blanco. Hover `--vm-teal` |
| Secundario | Acciones alternativas | fondo blanco, borde 1.5 px `--vm-deep-teal`, texto `--vm-deep-teal`. Hover: invierte colores |
| Peligro | Confirmar eliminar, suspender o reembolsar | fondo `--vm-danger`, texto blanco |
| Peligro contorno | Botón «Eliminar» antes de confirmar | borde y texto `--vm-danger`, fondo blanco |
| Enlace (`.linkbtn`) | Acciones menores en línea («Borrar filtros») | sin fondo, subrayado, `--vm-teal`, alto mínimo 44 px |

BackOffice: mismas variantes en tamaño compacto: alto 44 px, radio 6 px, padding 0 14 px, 14 px / 700, borde secundario 1 px `--vm-line-strong`.

Estados: `aria-busy="true"` y texto en gerundio mientras carga («Enviando…», «Abriendo Mercado Pago…»). Deshabilitado con `disabled` y opacidad .5.

## Chips de estado
Alto 22–24 px, padding 0 8–9 px, radio 4 px, 12 px / 700, sin salto de línea. Tonos (texto / fondo):
- `success` `--vm-success` / `--vm-success-bg`: Activa, Aprobado, Resuelta, Enviado
- `warning` `--vm-warning` / `--vm-warning-bg`: Pausada, Pendiente, Nueva, Abierto
- `danger` `--vm-danger` / `--vm-danger-bg`: Eliminada, Rechazado, Suspendida, Rebotado
- `info` `--vm-info` / `--vm-info-bg`: Reembolsado, Respondida, Formulario
- `neutral` `--vm-neutral` / `--vm-neutral-bg`: Borrador, Simple · no vence
- `premium` `--vm-premium` / `--vm-premium-bg`: Premium
- `dest` blanco / `--vm-deep-teal`: Destacado

## Campos (`.fld`, `.lbl`, `.req`, `.hint`, `.ferr`)
- Alto 48 px (44 en BackOffice), borde 1 px `--vm-line-strong`, radio 8 px, 16 px (evita el zoom en iOS).
- Foco: contorno 2 px `--vm-teal`.
- Error: `aria-invalid="true"` → borde 2 px `--vm-danger` y fondo `--vm-danger-field`; mensaje `.ferr` con ícono debajo, enlazado por `aria-describedby`.
- Obligatorio: `<span class="req" aria-hidden="true">*</span><span class="sr"> (obligatorio)</span>`.
- En formularios largos, además, un resumen de errores arriba con `role="alert"`.

## Slide-over (reemplaza a los modales)
- Panel a la derecha, ancho `min(480px, 100%)`, alto 100vh, sombra `--vm-shadow-panel`, fondo con velo `--vm-scrim` que cierra al tocarlo.
- Estructura: encabezado (título 21 px + subtítulo + botón cerrar 44 px) · cuerpo con scroll · pie fijo con acciones.
- `role="dialog"` + `aria-labelledby`. Entrada: `translateX(100%) → 0` en 280 ms `--vm-ease-out`. Sin animación con `prefers-reduced-motion`.
- En el prototipo se posiciona con un contenedor `position: sticky; top: 0; height: 0` al inicio de la raíz, porque `position: fixed` queda atrapado por el `container-type`. En la app real conviene un portal con `position: fixed`.
- Se usa en: Denunciar aviso, detalle de aviso, interesado, consulta, filtros de listados en celular, detalle de filas del BackOffice, invitar usuario.

## Confirmación en línea
Bloque que reemplaza a los botones de la fila o del pie: fondo `--vm-danger-soft`, borde `--vm-danger-border`, texto 14 px / 600 `--vm-danger` explicando la consecuencia («Deja de verse al instante y no se puede deshacer»), botón de peligro + «Cancelar». `role="group"` con `aria-label`.

## Toast (aviso de resultado)
Barra en el flujo del contenido (no flotante), fondo `--vm-deep-teal`, texto blanco 15 px, ícono ✓ en círculo menta, botón «Deshacer» opcional y cerrar 40 px. `role="status"`.

## Alertas
- Error de servidor: caja roja suave con título, texto y botón «Probá de nuevo».
- Éxito: caja `--vm-success-bg` con texto `--vm-success`.
- Información (BackOffice): caja `--vm-info-bg` con «i».

## Vacío y sin resultados
Caja con borde punteado `--vm-line-strong`, ícono en círculo 64 px `--vm-mist`, título 22 px Archivo, texto 15 px y acciones. «Sin resultados» ofrece «Borrar filtros».

## Cargando
Esqueletos `.sk` (degradado animado `--vm-mist` ↔ `#f1f6f7`, 1.4 s) con la forma del contenido real. Texto oculto «Cargando…» con `role="status"` y `aria-busy="true"` en el contenedor.

## Encabezados y navegación
- Sitio público: header `--vm-deep-teal` de 64 px, logo «vacamuerta**.co**» (Archivo 800, «.co» en amarillo).
- Panel del anunciante: menú lateral oscuro con ítem activo en menta; en celular, menú desplegable. Campana con desplegable de notificaciones (último ítem «Ver todas» → Notificaciones) y badge rojo con el número sin leer.
- BackOffice: menú lateral `--vm-ink` de 236 px agrupado (Operación, Ingresos, Soporte, Contenido, Sistema) con badges amarillos de pendientes; bajo 900 px pasa a un botón «Menú».

## Tablas (BackOffice)
Encabezado 11 px mayúsculas `--vm-slate` sobre `--vm-surface-alt`; celdas 14 px con padding 10 × 12 px; la primera celda es un botón que abre el detalle en slide-over; columna «Acciones» alineada a la derecha. En celular, scroll horizontal.

## Interruptor (`.tgl`)
52 × 30 px, `role="switch"` + `aria-checked`, encendido `--vm-deep-teal`, apagado `--vm-line-strong`.

## Emails
Tablas con estilos en línea, ancho 600 px, Arial/Helvetica, header `--vm-deep-teal` con logo, botón amarillo de bloque, tarjeta de datos `--vm-surface-alt`, pie con enlaces y motivo del envío. Ver los archivos `Email*.dc.html`.
