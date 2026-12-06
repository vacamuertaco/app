# CLAUDE.md · Diseño de vacamuerta.co

Esta carpeta es la **fuente de verdad del diseño**. Usala para construir o revisar la interfaz de la app.

## Qué es cada cosa
- `pantallas/*.dc.html`: prototipos de Claude Design. Son especificación, **no código para copiar tal cual**: dependen de un runtime que no está en el repo. Tomá de ahí el marcado, los textos, los estilos en línea, los estados y la lógica de `renderVals()`. La sintaxis está explicada en `docs/FORMATO-DC.md`.
- `pantallas/Mobile*.dc.html`: solo envuelven al componente de escritorio a 390 px. El diseño responsive está en las reglas `@container` del componente de escritorio.
- `tokens/tokens.css` y `tokens/tokens.json`: valores de diseño. Mapealos al sistema del repo (variables CSS, tema de Tailwind, etc.) y no escribas colores sueltos.
- `docs/INVENTARIO.md`: lista de pantallas, estados y enlaces. `docs/RUTAS.md`: URL sugeridas.
- `docs/REGLAS-DE-NEGOCIO.md`: reglas de producto. Si el diseño y el código no coinciden, mandan estas reglas.
- `docs/COMPONENTES.md`: patrones reutilizables. Construilos una vez como componentes compartidos.

## Reglas al implementar
1. **Textos:** copialos tal cual del prototipo. Español rioplatense con voseo. No inventes textos nuevos sin avisar.
2. **Sin modales:** detalles y formularios rápidos en slide-over (480 px, ancho completo en celular); confirmaciones en línea.
3. **Estados:** cada pantalla implementa los estados de `INVENTARIO.md`: vacío, cargando (esqueletos), con datos, error de validación, error de servidor (con reintento) y éxito.
4. **Accesibilidad AA:** foco visible, objetivos de 44 px, `*` + «(obligatorio)» en campos requeridos, errores con `aria-invalid` y `aria-describedby`, `role="status"` / `role="alert"` donde el prototipo los usa, `prefers-reduced-motion`.
5. **Datos de ejemplo:** la franja «Datos de ejemplo» y los arrays de datos del prototipo no van a producción. Reemplazalos por datos reales.
6. **Automatización:** no agregues flujos que requieran trabajo manual del equipo (revisión previa, carga de comprobantes, aprobaciones). Ver las reglas de negocio.
7. **Pagos:** solo Mercado Pago. Pendiente → el aviso queda Borrador; Aprobado → se publica con el destaque automáticamente.
8. **Emails:** los `Email*.dc.html` son plantillas de 600 px con tablas y estilos en línea; pasalas al sistema de emails del repo sin perder esa estructura.

## Orden sugerido
1. Tokens y estilos base (fuentes, colores, `.fld`, botones, chips).
2. Componentes compartidos: header, footer, menú del panel, menú del BackOffice, slide-over, confirmación en línea, toast, vacío, esqueleto, alerta.
3. Pantallas por bloque, en el orden de `INVENTARIO.md`.

Antes de implementar algo listado en `docs/PENDIENTES.md`, preguntá.
