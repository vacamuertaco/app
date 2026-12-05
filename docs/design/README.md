# Diseños de pantallas (referencia)

Prototipos hechos en Claude Design. Son la **referencia visual y de contenido**: no se copian como código. Se reimplementan con los componentes de `packages/ui` y los tokens reales extraídos de estos archivos.

- Lienzo completo (todas las pantallas, escritorio 1440 y celular 390): https://claude.ai/artifact/L4fz1hzfymubYM6sB2FGGy
- Esta carpeta guarda solo las pantallas del ticket en curso, para que el desarrollo no dependa de acceder al lienzo. Se suman carpetas por tema a medida que se implementan (`cuenta/`, luego sitio público, panel, BackOffice).
- Cada archivo `.dc.html` es un componente con estados (propiedad `estado`/`modo` en `data-props`). Abrirlo como texto: ahí están los textos exactos, los campos, las validaciones visibles y los estados.
- Los envoltorios `Mobile*` (390 px) no se guardan: la versión celular es el mismo componente responsive.

## Reglas al implementar
1. Prevalecen `decisiones-complementarias-2026-12-04.md` (F-xx) y el PRD sobre cualquier texto del diseño.
2. Sacar el cartel «Datos de ejemplo» y todo dato inventado; los valores salen de la base o de la configuración.
3. Sin modales: slide-over o confirmación en línea.
4. Tokens (colores, tipografías Archivo / Public Sans / IBM Plex Mono, espaciado, radios) se extraen de estos archivos y reemplazan a los provisionales de `packages/ui/tokens.css`.
5. Accesibilidad AA, foco visible, objetivos táctiles de 44 px en celular.
