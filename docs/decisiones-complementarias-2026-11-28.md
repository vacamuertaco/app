# Decisiones complementarias al plan (28/11/2026)

Complementa el plan de ejecución del MVP, que todavía no refleja estos puntos. Si hay diferencia entre este documento y el plan, vale este documento. Las decisiones comerciales aprobadas (precios, D-08, D-09) no cambian. Fuente: Proyecto "Vaca Muerta" en claude.ai (`claude/decisiones-complementarias-2026-11-28.md`).

## 1. Infraestructura
- Un solo par de proyectos Supabase, ambos en São Paulo: `vacamuertaco-staging-sp` (owbxcrdiqkikqzrarugs) y `vacamuertaco-production-sp` (pxiznlmghctygtxrctto).
- La base del newsletter es `public.waitlist` de `production-sp` (2 registros del 17/11, verificados el 28/11). No se recrea ni se altera desde `app`. `production-sp` solo tiene la migración `create_waitlist`; no se aplicó nada del marketplace.
- Los proyectos viejos de us-east siguen pausados; los borra el fundador desde el panel de Supabase tras verificar que no tienen datos.

### Planes gratuitos hasta el lanzamiento (decisión del fundador, 28/11)
- Supabase Free y Vercel Hobby hasta lanzar.
- **No se crean más proyectos** en Vercel ni en Supabase. Vercel: `landing`, `app` y `app-admin`. Staging son los despliegues de vista previa, que apuntan a `staging-sp`.
- La landing sigue en su propio proyecto y repo, con el dominio vacamuerta.co, recolectando mails. No se toca durante el desarrollo.
- Antes del lanzamiento: pasar Vercel y Supabase a Pro.

## 2. Repositorio
- Monorepo en `app` (pnpm workspaces + Turborepo): `apps/web`, `apps/admin`, `packages/db`, `validacion`, `reglas`, `ui`. Migraciones de Supabase en `supabase/` en la raíz.

## 3. Rubros y subrubros (ABM en el BackOffice)
- Máximo dos niveles: rubro y subrubro. Tablas `categoria` (rubro) y `subcategoria` (subrubro).
- "Para hogar y personas" / "Para empresas e industria" no es un nivel del árbol: es un atributo `publico` del rubro (hogar, empresas o ambos).
- Inmuebles (tipos de Tokko, operación como filtro) y Vehículos (tipo plano) no usan subrubros por ahora. Empleos: rubros sin subrubros al inicio.
- ABM: vista de árbol por sección; alta y modificación; baja = desactivar; borrado real solo sin avisos ni subrubros; mover o fusionar reasigna avisos; nombres únicos dentro del mismo padre; slug automático y editable con redirección 301 del anterior; auditoría; permisos SuperAdmin y Administrador.
- Las páginas de rubro y de localidad van en su propio tramo de URL (por ejemplo `/proveedores/rubros/{rubro}/`), nunca en el tramo de las fichas, y sus slugs quedan reservados. Se indexan con 5 o más avisos.
- **Atributo `publico` de los 8 rubros del PRD (DA-06, decidido):** empresas = Mantenimiento industrial, Transporte de personal, Transporte de cargas, Alquiler de equipos; ambos = Gastronomía y catering, Seguridad, Limpieza, Talleres.

## 4. URLs de las fichas (DA-37, DECIDIDO 28/11/2026: opción A, con id)
- Formato `{slug}-{id}`. Ejemplo: `/empleo/ofertas/operador-equipo-pesado-anelo-4821/`.
- Se busca por id. Si el slug no coincide con el actual, 301 a la URL canónica. No hay tabla de historial de slugs.
- Español, minúsculas, sin tildes, guiones, sin fechas ni parámetros, máximo 3 niveles, canonical con barra final, filtros y paginación sin indexar.
- Slug a partir de título y localidad, sin palabras de relleno, unos 60 caracteres. Se fija al publicar.
- Fichas de avisos no activos: 404/410 y fuera del sitemap.

## 5. Sitemaps
- Generados desde la base de datos, un `sitemap.xml` índice con un sitemap por sección. `lastmod` real. Con caché. Referenciado en `robots.txt`.
- Entran: avisos activos, páginas generadas con 5 o más avisos, contenido y notas publicados. No entran: borradores, pendientes, rechazados, pausados, vencidos, páginas con `noindex`, URLs con filtros, cuenta y BackOffice.

## 6. Fichas de avisos no activos
- El PRD (§14.1) indica 404/410 y fuera del sitemap. **Vale el PRD.** Un cambio a "visible con cartel" requiere decisión del fundador.

## 7. Estados del aviso
- Según PRD §9.1: `rechazada → pendiente` (reenviar o restaurar, sin cobrar de nuevo); `vencida → activa` (renovar, BackOffice) y `vencida → pendiente` (republicar, con pago nuevo si es de pago). `activa → rechazada` se mantiene por la revisión posterior del Simple (D-08).
- **D-08 (decisión del fundador):** el aviso Simple se publica directo ("Tu aviso ya está publicado. Lo revisamos en las próximas horas") y se revisa después. Destacado y Premium, tras el pago acreditado, quedan en revisión y no aparecen hasta aprobarse. Esto prevalece sobre PRD §9.7 y Q-03, que decían que todo pasa por revisión.
- Las localidades sembradas son 27 (15 Neuquén, 8 Río Negro, 2 Mendoza, 2 La Pampa). Coordenadas en `NULL` hasta tener fuente (Georef); no cargar de memoria.

## 8. Categorías activas el primer día (DA-01, DECIDIDO 28/11/2026)
- Se construye el motor completo (las cuatro secciones).
- Se lanza con **Empleos**. Si **Inmuebles** llega listo para la beta cerrada, se suma; si no, sale Empleos solo. Después **Servicios**. **Vehículos** al final.
- Cada categoría se activa desde Configuración, sin tocar código.
- No se demora el lanzamiento esperando Servicios ni Vehículos. El módulo de notas aporta contenido propio desde el primer día.

## 9. Listas de valores (DA-06, DECIDIDO 28/11/2026)
- **Empleos, experiencia:** Sin experiencia, Junior, Semi Senior, Senior (una sola lista; resuelve Q-13).
- **Empleos, carga laboral** en dos campos: **Jornada** (completa / parcial) y **Régimen** (días fijos / rotativo 14x14 / rotativo 7x7 / otro).
- **Empleos, rubros:** Petróleo y gas; Construcción y obra civil; Mantenimiento y servicios industriales; Transporte y logística; Gastronomía y hotelería; Seguridad; Administración y oficina; Salud; Comercio y ventas; Oficios; Educación.
- **Vehículos, tipos:** Camionetas y pick-ups (un solo tipo), Camiones, Autos, SUV, Motos. Año y kilometraje como valores exactos; filtro por rango "desde-hasta".
- **Servicios, rubros nuevos de "Para hogar y personas":** Plomería, Electricidad, Gas, Albañilería, Pintura, Cuidado de personas, Clases particulares, Mudanzas y fletes, Belleza y bienestar. Limpieza y Talleres ya están entre los 8 del PRD.

## 10. Decisiones abiertas
DA-02 (tipografías y colores), DA-08 (textos legales), DA-09, DA-26, DA-27 y DA-28 (datos de cobro, alias o CBU, reembolsos), DA-17 (pausa y reloj de vencimiento: propuesta implementada, falta aprobación), DA-22 ("Guardar aviso"), DA-29, DA-34, DA-35 y las menores.
