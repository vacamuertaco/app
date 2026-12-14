# Plan de ejecución del MVP · vacamuerta.co

> **Estado al 03/12/2026:** este plan es la propuesta del 23/11 y no se reescribe línea por línea. El seguimiento vigente está en el tablero de tickets (Zoho, prefijo VM1-T#). Fase 1 en curso: T21 y T25 cerrados; T24 (keep-alive) en observación hasta el 7/12; T23 (migraciones a producción) pendiente de aprobación del fundador; T26 y T27 abiertos. Ante cualquier diferencia, prevalece el orden de docs/README.md.

**Fecha:** 23/11/2026 · **Estado:** propuesta para aprobación (no se modificó código)
**Actualización 23/11 (tarde):** la Fase 8 incorpora GEO y AEO (visibilidad en asistentes de IA). **Resueltas por el fundador:** DA-32 (CMS básico de notas, módulo 4B en la Fase 4, con carrusel de destacadas), DA-33 (rastreadores de IA permitidos) y DA-36 (las notas citan siempre la fuente; no se republica texto ajeno). DA-34 tiene responsable propuesto (Francisco, a confirmar con él). Se detectó una brecha del plan: faltaba el bloque de noticias del Home y la capa de contenido SEO del PRD (DA-35, abierta).
**Base:** diagnóstico del 23/11/2026, PRD (v1.0), decisiones D-01 a D-12 y brief de producto.

## 0. Reglas de este plan

1. **Prevalecen** las decisiones documentadas (D-01 a D-12), lo que aprobaste en el proyecto y el PRD. El brief solo orienta.
2. **Nada aprobado se cambia sin consultarte.** Donde una propuesta mía toca algo ya aprobado, está marcada como decisión en el §11.
3. **No se construye nada de fases posteriores** (ver §10, "Fuera del MVP").
4. **Criterio rector (D, escalabilidad):** la sección como dato, monolito modular, sin `if (seccion === …)` repartidos.
5. Una fase se da por terminada solo cuando cumple sus criterios de aceptación y pasa sus pruebas.

### Corrección al diagnóstico
En el diagnóstico sugerí postergar la importación CSV y la redacción con IA. El PRD (§17, Fase 1) las incluye en el alcance. Como el PRD prevalece, **quedan en el plan** como últimos ítems de la Fase 3, con una decisión tuya (DA-18) sobre si salen en el lanzamiento o en una versión 1.1.

### Corrección al plan (23/11, tarde)
La primera versión de este plan no contemplaba los **bloques de noticias y eventos del Home** (PRD §5.1 y §13.4, pregunta abierta Q-12) ni la **capa de contenido SEO** (PRD §4.1: 68 páginas en tres fases). Quedaron tratadas como "fuera del MVP" por error. El fundador pidió un CMS básico de notas: se incorpora como módulo 4B. La capa de contenido SEO queda como decisión DA-35.

### Convenciones
- **[PRD]** viene del PRD o de una decisión aprobada. **[PROPUESTA]** lo agrego yo y necesita tu OK.
- Tamaño relativo: **S** (días), **M** (1–2 semanas), **L** (más de 2 semanas). Son relativos al trabajo de un equipo chico; no son fechas. Faltan los datos de capacidad del equipo para calendarizar.
- Los nombres de tablas son los del PRD §10.

## 1. Estrategia de lanzamiento por categoría

El PRD fija el orden **Empleos → Vivienda y hospedaje → Proveedores y servicios**; Vehículos está diseñado y su fase sigue abierta (Q-02).

El plan construye un **motor genérico** (cuenta, aviso, listado, ficha, contacto, pago, moderación) y **cada categoría entra como un módulo de definición** (campos, filtros, facetas, tipos de aviso). Con eso:
- **Línea de corte del MVP: Empleos completo** (PRD Fase 1).
- Vivienda, Servicios y Vehículos se agregan como incrementos chicos (S–M cada uno) sin tocar el motor, y se activan desde Configuración cuando haya inventario.
- Cada fase de abajo indica el **alcance por categoría**. Si preferís lanzar con las cuatro, el motor es el mismo; cambia solo el tiempo de los módulos. Es la decisión DA-01.
- **Efecto sobre GEO/AEO:** la visibilidad en asistentes de IA depende de tener datos reales y variados. Lanzar con una sola categoría y pocos avisos limita el resultado (ver Fase 8). Las notas (módulo 4B) aportan contenido propio sobre la región desde el primer día.

## 2. Resumen y ruta crítica

| Fase | Contenido | Tamaño | Depende de |
|---|---|---|---|
| 0 | Correcciones del prototipo y decisiones | M | Tus aprobaciones |
| 1 | Arquitectura y base | M | Fase 0 (decisiones DA-02, DA-05) |
| 2 | Autenticación, usuarios y empresas | M | Fase 1 |
| 3 | Publicaciones y categorías | L | Fase 2 |
| 4 | Listados, búsqueda y fichas **+ 4B Notas (CMS básico)** | L | Fase 3 (4B solo necesita la base de apps/admin de la Fase 2) |
| 5 | Contacto e interesados | M | Fase 4 |
| 6 | Pagos y planes | M | Fase 3 (6A), cuenta Mercado Pago (6B) |
| 7 | BackOffice y moderación | L | Fases 2, 3, 6 |
| 8 | SEO, **GEO/AEO**, seguridad y lanzamiento | L | Todas |

**Ajustes de orden dentro de tus fases (para evitar bloqueos):**
- La **base de apps/admin** (login, roles, MFA) se construye en la Fase 2, porque la gestión de usuarios y el SuperAdmin existen desde el inicio.
- El módulo **Pagos del BackOffice** (acreditar transferencias) se construye en la Fase 6, porque sin él no se puede cobrar.
- Las **listas y combos** nacen como datos sembrados por migración en la Fase 1 y 3; su pantalla de edición llega en la Fase 7.
- La **moderación** (Fase 7) es requisito para abrir al público, porque Simple se publica directo y se revisa después (D-08).
- Las Fases 5 y 6 pueden avanzar en paralelo una vez terminada la Fase 4 (6A solo necesita Fase 3).
- **El editor de notas (4B) se construye en la Fase 4**, no en la 7, para poder cargar contenido durante las Fases 5 a 7 y llegar al lanzamiento con notas y guías ya publicadas.
- **GEO/AEO se prepara antes de la Fase 8:** el HTML en servidor y los datos estructurados se construyen en la Fase 4; en la Fase 8 se completan, se publican y se miden.

---

## FASE 0 · Correcciones del prototipo y decisiones pendientes

**Objetivo:** que el diseño y las decisiones queden consistentes antes de escribir código, para no construir sobre contradicciones.

**Funcionalidades (trabajo de diseño y documentación; no de la app):**
1. **Datos de ejemplo:** rotular el prototipo como "Datos de ejemplo" y quitar afirmaciones inventadas (contadores, "empresas verificadas", "desde 2024", visitas, "suele responder en el día"). Especificar que producción calcula conteos reales y usa estados vacíos honestos.
2. **Flujo de pago alineado a D-08 y D-09:**
   - Destacado y Premium: tras el pago acreditado el aviso queda **en revisión**, no activo.
   - Agregar la opción **Transferencia** (alias o CBU, referencia, subida de comprobante) y el estado "pago pendiente de acreditar".
   - Mercado Pago queda como opción habilitable cuando exista la cuenta.
3. **Catálogo único de localidades** usado por todas las pantallas (hoy hay "Neuquén Capital" y "Neuquén", y listas distintas).
4. **Conteos y valores de listas coherentes** (Home vs listados; Nivel de experiencia y Carga laboral, Q-13; tipos de vehículo y filtros de año y kilometraje).
5. **Alcance de Inmuebles** definido (DA-07) y aplicado a Home, formulario y listado.
6. **Estados de carga, vacío y error** en listados, fichas y formularios; filtros activos como chips; drawer de filtros en celular.
7. **Páginas faltantes:** Términos, Privacidad, Reglas de publicación, Cookies, Cómo funciona, **Sobre vacamuerta.co y Preguntas frecuentes** (base de contenido para GEO/AEO, con respuestas reales y verificables), Contacto, Verificar mi empresa (explica el proceso) y flujo **Reportar aviso**. Los textos legales los redacta o revisa asesoría (DA-08).
8. **Verificación:** niveles, documentos y texto de cada sello (DA-03).
9. **Perfil público de empresa:** enlace desde todas las fichas.
10. **BackOffice:** confirmar si sus pantallas existen en otro lienzo; agregar lo que el PRD marca como brecha (motivo de rechazo, estado de pago "Rechazado", cola de reportes).
11. **Identidad visual:** unificar tipografía entre landing y sitio (DA-02) y extraer los tokens (colores, tipografías, espaciado).
12. **Landing (cambio chico de código, después de tu OK):** texto de consentimiento y enlace a Privacidad al captar el email, límite de intentos y reCAPTCHA (D-12), `robots.txt` y sitemap, y corregir el comentario del SQL que cita los proyectos de us-east.
13. **Notas (nuevo):** diseñar el **bloque de notas del Home** (carrusel de destacadas más últimas notas), el **listado de notas**, la **ficha de nota** (con la fuente visible) y las pantallas del **BackOffice › Contenido** (listado y editor). Hoy no existen en el diseño.
14. **Resolver las decisiones del §11** que bloquean las Fases 1 a 3.

**Dependencias:** tus aprobaciones; asesoría legal para los textos; confirmar dónde está el diseño del BackOffice.

**Tablas:** ninguna del marketplace. Landing: `waitlist` (propuesta: agregar `consentimiento_en` y `texto_consentimiento_version`).

**Pantallas afectadas:** Main, Empleos, Inmuebles, Vehiculos, Proveedores, las cuatro fichas, PerfilPublico, PublicarTipo, PublicarRevisar, Panel, MiEmpresa, Acceso, pie común, y las nuevas (legales, Sobre, Preguntas frecuentes, reportar, transferencia, estados vacíos, **notas: bloque del Home, listado, ficha y editor del BackOffice**).

**Criterios de aceptación:**
- Ninguna pantalla muestra un dato inventado sin la etiqueta "Datos de ejemplo".
- Ningún texto dice "verificado", "homologado", "certificado" **ni "referente" o "líder"** sin su criterio documentado.
- Todas las pantallas leen la misma lista de localidades y los mismos valores de listas.
- Todos los enlaces del pie y las fichas tienen destino.
- El flujo de pago del prototipo coincide con D-08 y D-09.
- El Home incluye el bloque de notas con su carrusel, y existen las pantallas de notas y del editor.
- Todas las decisiones del §11 marcadas como "Fase 0/1" tienen respuesta escrita.

**Pruebas:**
- Recorrido guiado del prototipo con checklist (cada enlace, cada estado).
- Búsqueda automática de cadenas prohibidas en los archivos del prototipo.
- Revisión de contraste y foco con una herramienta de accesibilidad.
- Landing: prueba manual de envío válido, inválido, duplicado y con honeypot; verificar que el consentimiento queda registrado.

---

## FASE 1 · Arquitectura y base del proyecto

**Objetivo:** dejar el repositorio, los entornos y el modelo base listos, con las reglas de negocio compartidas y probadas.

**Funcionalidades [PRD, D-01 a D-12]:**
1. **Monorepo** (D-01): `apps/web`, `apps/admin` (`admin.vacamuerta.co`), `packages/db`, `packages/validacion` (zod con los mensajes textuales del PRD), `packages/ui`, `packages/reglas` (máquinas de estado de aviso, pago, contacto y verificación).
2. **Entornos:** Supabase producción-sp y staging-sp (D-04); Vercel `app` en `gru1`; previews contra staging; secretos por entorno (incluye reemplazar `SUPABASE_SERVICE_ROLE_KEY`, pendiente en `app`).
3. **Migraciones versionadas** y extensiones: `unaccent`, `pg_trgm`, `pg_jsonschema`, `pg_cron`, `pgmq` (D-02, D-06, D-07).
4. **Modelo base** y datos sembrados de configuración: secciones, provincias, localidades, categorías, sectores, listas y tipos de aviso con los valores del PRD §8.10 y §8.11.
5. **RLS como segunda barrera** (D-03) desde la primera tabla; capa intermedia en `/api/v1` y `/bo`.
6. **Layout y sesión:** cabecera y pie comunes, estado de sesión resuelto en servidor (sin parpadeo), páginas 404 y 500.
7. **Tokens y componentes base** de `packages/ui` a partir de la Fase 0.
8. **Calidad:** lint, tipos y pruebas en CI; previews automáticos.
9. **Coexistencia con la landing** (D-10, un solo dominio): definir cómo `vacamuerta.co` sigue sirviendo la landing hasta el lanzamiento.
10. **Pendientes de infraestructura:** pasar a Supabase Pro antes del lanzamiento (D-05, ver Fase 8); eliminar los proyectos pausados de us-east cuando lo confirmes.

**Dependencias:** Fase 0 (DA-02 identidad, DA-05 localidades, DA-06 listas).

**Tablas:** `seccion`, `provincia`, `localidad`, `categoria`, `subcategoria`, `lista_item`, `tipo_aviso`, `auditoria` (estructura), `waitlist` (existente). La tabla de notas se crea en el módulo 4B.

**Pantallas afectadas:** ninguna de negocio; solo cabecera, pie, 404, 500 y un esqueleto de Home.

**Criterios de aceptación:**
- Un clon limpio instala, compila y levanta con un solo comando documentado.
- Cada merge pasa lint, tipos y pruebas en CI; cada rama genera un preview contra staging.
- Staging y producción tienen el mismo esquema por migración; no hay cambios manuales de esquema.
- Toda tabla tiene RLS activa; el rol `anon` no lee nada que no sea público.
- Agregar una sección nueva (dato, no código) no requiere tocar `packages/reglas` ni el motor.
- Las máquinas de estado cubren todas las transiciones del PRD §9.1 y §9.2.

**Pruebas:**
- Unitarias de `reglas` (todas las transiciones permitidas y las prohibidas).
- Unitarias de `validacion` (cada mensaje del PRD §12).
- Pruebas de RLS por rol (anónimo, anunciante, BO) en la base de pruebas.
- Prueba de migraciones: aplicar desde cero y desde la versión anterior.
- Humo del despliegue (la home responde en staging).

---

## FASE 2 · Autenticación, usuarios y empresas

**Objetivo:** que una persona pueda crear una cuenta validada, completar su empresa y pedir la verificación; y que el equipo tenga acceso seguro al BackOffice.

**Funcionalidades [PRD §7, D-02, D-12 y lo aprobado]:**
1. Registro con nombre, email, contraseña, tipo (Particular o Empresa) y aceptación de términos; **validación solo por email con link de activación** (no por WhatsApp).
2. Ingreso con clave y con **Google** (OAuth); recuperación de contraseña; cierre de sesión; cookies `HttpOnly` con `@supabase/ssr`.
3. "Publicar aviso" sin sesión lleva a crear la cuenta y **conserva el borrador** al volver (DA-12).
4. Cuenta **validada** (obligatoria para publicar) separada de **empresa verificada** (opcional, da el sello).
5. **Mi empresa:** datos de la empresa en un solo lugar, usados en todos los avisos; logo (PNG/JPG/SVG/WebP ≤ 2 MB); CUIT de 11 dígitos; solicitud de verificación (el estado se resuelve en la Fase 7).
6. **Ajustes:** datos de acceso, contraseña, categorías activas (mínimo una), notificaciones, recordatorios, noticias (desactivado por defecto), eliminar cuenta con la palabra ELIMINAR.
7. **Panel** base con KPIs vacíos honestos y estado de cuenta nueva.
8. **Notificaciones:** bandeja interna y correos por la cola `pgmq` hacia **Brevo** (D-11): activación, recuperación, bienvenida.
9. **BackOffice base:** login de `usuario_bo`, roles (SuperAdmin, Administrador, Moderador, Finanzas, Soporte), **MFA TOTP** (D-02), usuario protegido (`lock`), invitación por mail, sesión con expiración.
10. **reCAPTCHA** y límite de intentos en registro, ingreso y recuperación (D-12).

**Dependencias:** Fase 1; configuración de Brevo (SPF, DKIM, DMARC) y credenciales de Google (DA-30); texto de Términos y Privacidad (Fase 0).

**Tablas:** `anunciante` (vinculada a `auth.users`), `empresa`, `usuario_bo`, `notificacion`, `auditoria`; bucket público de logos.

**Pantallas afectadas:** Acceso, CrearCuenta, Activacion, EmailActivacion, CuentaActivada, Panel, MiEmpresa (y sus versiones de celular); Ajustes y Notificaciones (definidas en el PRD, hay que confirmar su diseño en la Fase 0); BackOffice: login y usuarios.

**Criterios de aceptación:**
- Una cuenta no activada no puede publicar; una activada sí.
- El link de activación expira y es de un solo uso; el de recuperación expira en 1 hora.
- Un anunciante solo accede a sus propios datos (verificado a nivel de base, no solo de interfaz).
- La cabecera muestra "Ingresar" o "Mi panel" sin parpadeo.
- Los mensajes de error son los textuales del PRD.
- Todo usuario del BackOffice con rol alto exige MFA; el SuperAdmin inicial no se puede desactivar, eliminar ni cambiar de rol.
- Eliminar la cuenta anonimiza al anunciante y conserva los pagos.

**Pruebas:**
- Unitarias de validaciones (email, contraseña, CUIT, teléfono, logo).
- Integración: registro → activación → ingreso → publicar; Google; recuperación.
- Seguridad: intento de leer o editar datos de otro anunciante (IDOR), fuerza bruta (se bloquea), reutilización de token.
- RLS por rol.
- E2E del flujo "Publicar sin cuenta → crear cuenta → vuelve al borrador".
- Entrega real de correos en staging (activación y recuperación).

---

## FASE 3 · Publicaciones y categorías

**Objetivo:** que un anunciante pueda crear, editar y gestionar avisos, con las reglas de estado y moderación aprobadas.

**Funcionalidades [PRD §6, §7.5, §9.1, D-07, D-08]:**
1. **Asistente de publicación en 4 pasos** manejado por la definición de cada categoría (campos, validaciones y mensajes del PRD §6): elegir categoría → datos → tipo de aviso → revisar y publicar.
2. **Borrador** con guardado automático y desde "Mis avisos".
3. **Modelo del aviso** (D-07): campos comunes + `atributos` validado por sección; los campos filtrables se extraen a columnas indexadas.
4. **Estados y transiciones** del PRD §9.1 aplicados en `packages/reglas`: borrador, pendiente, activa, pausada, vencida, rechazada.
5. **Regla D-08:** Simple pasa a `activa` al publicar, con revisión posterior. Destacado y Premium quedan en `pendiente` hasta que el pago esté acreditado (Fase 6) y pasan por revisión (Fase 7).
6. **Snapshot** del tipo de aviso (precio, días, límites) en cada aviso.
7. **Vencimiento automático** (`pg_cron`, job diario 00:05 hora de Argentina) y recordatorio a 3 días.
8. **Fotos** (Vivienda y Vehículos): carga con validación de tipo y tamaño; máximo según DA-15.
9. **Empleos:** descripción con editor enriquecido y **saneado en servidor** (lista blanca de etiquetas, enlaces eliminados), salario opcional, empresa confidencial, preguntas (hasta 5), redirección a web del anunciante.
10. **Mis avisos:** filtros, detalle, acciones (editar, pausar, reactivar, republicar, enviar a revisión, eliminar con confirmación).
11. **Control de spam y duplicados** [PROPUESTA]: detección de avisos duplicados por anunciante y límites por cuenta (DA-20).
12. **Códigos de aviso** con un solo formato (DA-19).
13. **Importación CSV y "Mejorar con IA"** [PRD Fase 1]: se construyen **al final de la fase**, tras la decisión DA-18.

**Alcance por categoría:** Empleos completo en el MVP. Vivienda, Vehículos y Servicios son módulos de definición que se suman con el mismo motor (ver §1).

**Dependencias:** Fase 2; listas y tipos sembrados (Fase 1); decisiones DA-15, DA-16, DA-17, DA-19, DA-20.

**Tablas:** `aviso`, `aviso_foto`, `aviso_pregunta`, `tipo_aviso`, `importacion` (si se hace), `auditoria`; bucket público de fotos.

**Pantallas afectadas:** Publicar, PublicarEmpleo, PublicarInmueble, PublicarVehiculo, PublicarServicio, PublicarTipo (parte de datos), Panel, y **Mis avisos** (definida en el PRD, a confirmar en la Fase 0).

**Criterios de aceptación:**
- Cada categoría muestra solo sus campos y aplica las validaciones del PRD §6, con mensajes textuales.
- Un aviso Simple válido queda activo al publicar; uno Destacado o Premium no se vuelve público sin pago acreditado y revisión.
- Ninguna transición fuera de la tabla del PRD §9.1 es posible (ni por API ni por base).
- El HTML de la descripción no puede contener scripts, estilos ni enlaces.
- Un aviso vencido deja de ser público dentro de la hora de su vencimiento; republicar vuelve a revisión.
- Un anunciante no puede editar ni ver avisos ajenos.

**Pruebas:**
- Unitarias: validaciones por categoría, transiciones de estado, cálculo de vencimiento y de duración por tipo.
- Integración: crear → publicar → pausar → reactivar → vencer → republicar.
- Seguridad: saneado de HTML (cargas de XSS conocidas), subida de archivos con tipo falso o tamaño excedido, IDOR.
- Prueba del job de vencimiento con fechas simuladas.
- E2E del asistente por categoría en escritorio y celular.

---

## FASE 4 · Listados, búsqueda y fichas (+ 4B Notas)

**Objetivo:** que cualquier visitante encuentre y vea avisos reales, rápido, desde el celular, con páginas indexables **y legibles por máquinas** (buscadores y asistentes de IA); y que el equipo pueda publicar notas sobre la región que se muestren en el Home.

**Funcionalidades [PRD §5, D-06, brief §6 y §11]:**
1. **Home real:** buscador (texto y localidad), categorías con conteo de avisos activos (caché de hasta 5 min), destacados Premium reales, **bloque de notas (ver 4B)**, estados vacíos honestos cuando no hay avisos.
2. **Listados** por categoría con filtros del PRD §5.3 y §5.5, **conteos vivos por faceta** (cada faceta ignora su propio filtro), orden, "Mostrar más avisos" (+10) y `?pagina=n` rastreable.
3. **Búsqueda** (D-06): `tsvector` en español + `unaccent` + `pg_trgm`, columnas derivadas indexadas para rangos (año, kilometraje, capacidad). Motor externo solo si las facetas superan 400 ms p95.
4. **Orden:** más recientes, con Premium > Destacado > Simple dentro de cada página (DA-21).
5. **URLs compartibles** con los filtros; chips de filtros activos; drawer de filtros en celular; estado vacío con sugerencias.
6. **Fichas** con la estructura del PRD §5.4 y §5.5.4: render en servidor, migas de pan, avisos similares, variantes Simple/Destacado/Premium, "Nuevo" (≤ 48 h) y "Vence en N días" (≤ 3).
7. **Aviso no activo:** ficha con "Ya no está disponible" y enlace a similares; `noindex` si venció hace más de 30 días.
8. **Perfil público de empresa** con sus avisos activos.
9. **Mapa de Google** en Vivienda, solo si el anunciante lo activa y hay dirección; **geocodificación** al guardar (D-12). Dirección exacta o zona aproximada, según elija el anunciante.
10. **Vistas por aviso** con deduplicación y exclusión de bots.
11. Caché e invalidación (ISR) al aprobar, pausar o vencer.
12. **Guardar aviso:** según DA-22.
13. **Base para GEO/AEO** [PROPUESTA]: los datos clave de cada ficha y listado (título, empresa, localidad, fecha de publicación y de actualización, precio o salario si existe, requisitos) salen **en el HTML renderizado en servidor**, en texto, sin depender de JavaScript; una sola forma de escribir cada dato (misma localidad, mismas unidades y formato de fecha); campo "actualizado el" visible.

### 4B · Notas (CMS básico) [PRD §13.4 y Q-12; pedido del fundador el 23/11; DA-32 y DA-36]
14. **Modelo de la nota:** título, bajada, cuerpo (nota), **imagen principal** (obligatoria, con texto alternativo), imágenes adicionales opcionales, identificador de URL, estado (borrador o publicada), fecha de publicación y de actualización, **fuente (nombre del medio u organismo) y enlace a la fuente**, localidad o sección opcional, y marca **"Destacada en el carrusel del Home"** con orden.
15. **Editor en el BackOffice (sección "Contenido"):** listar, crear, editar, previsualizar, publicar, despublicar y eliminar (lógico). Editor enriquecido con **saneado en servidor**: lista blanca de etiquetas; enlaces solo `http` o `https` con `rel` seguro. Subida de imagen con validación de tipo y tamaño y optimización automática.
16. **Público:** bloque en el Home (carrusel de notas destacadas y últimas notas), `/notas/` (listado paginado) y `/notas/{identificador}/` (ficha con migas de pan, imagen, fecha, **fuente visible con enlace**, y notas relacionadas).
17. **Carrusel accesible:** el contenido está en el HTML (no solo en JavaScript), se maneja con teclado, tiene pausa y respeta "reducir movimiento"; sin reproducción automática agresiva; la primera imagen se carga con prioridad para no empeorar el LCP.
18. **Estado vacío honesto:** si no hay notas publicadas, el bloque del Home no se muestra.
19. **Permisos:** crear, editar y publicar solo SuperAdmin y Administrador (el rol Editor queda como decisión DA-35). Toda acción queda en `auditoria`.
20. **Fuera de 4B:** páginas editoriales con CMS completo, eventos del Home, traducciones, programación de publicación, comentarios, importación automática de noticias.
21. **Reglas de uso de fuentes (DA-36):** las notas se redactan con texto propio y **citan siempre la fuente**. No se copia texto ajeno: como máximo una cita corta entrecomillada por fuente. La fuente (nombre y enlace) es **obligatoria** en toda nota basada en material de terceros o que publique cifras; las guías propias del equipo no la requieren. No se usan imágenes de terceros sin licencia o autorización: la imagen principal es propia, de banco con licencia o con permiso. La fuente también se declara en los datos estructurados de la nota (Fase 8).

**Dependencias:** Fase 3 (avisos reales); claves de Google Maps restringidas (DA-30). 4B solo necesita la base de apps/admin (Fase 2), las pantallas de la Fase 0 y el bucket de imágenes.

**Tablas:** `aviso` (columnas derivadas, índice de texto), `aviso_foto`, `empresa`, `localidad` (con `lat` y `lng`), `lista_item`; tabla de deduplicación de vistas [PROPUESTA]; **`nota`, `nota_imagen`** y bucket público de imágenes de notas (propuesta del PRD §13.4, ajustada a lo pedido).

**Pantallas afectadas:** Main (con el bloque de notas), Empleos, Inmuebles, Vehiculos, Proveedores, FichaEmpleo, FichaInmueble, FichaVehiculo, FichaProveedor, PerfilPublico y todas sus versiones de celular; **Notas (listado), Nota (ficha) y BackOffice › Contenido (listado y editor)**.

**Criterios de aceptación:**
- Solo los avisos `activa` aparecen en listados, buscador y sitemap.
- Los conteos de la Home y de los listados salen de la base y coinciden entre sí.
- Con un conjunto de prueba de al menos 10.000 avisos, listado de 10 y facetas responden en ≤ 400 ms (p95).
- LCP ≤ 2,5 s y CLS ≤ 0,1 en móvil 4G (PRD §14.5), **con el carrusel de notas incluido**.
- Buscar sin acentos y con errores leves de tipeo devuelve resultados relevantes.
- Una búsqueda sin resultados muestra sugerencias, no una página vacía.
- El mapa nunca muestra una dirección que el anunciante eligió ocultar.
- La respuesta HTML cruda (sin ejecutar JavaScript) de una ficha y de un listado contiene los datos clave y los enlaces a las fichas.
- **Una nota publicada aparece en el Home, en `/notas/` y en el sitemap; una despublicada desaparece de los tres.**
- **Una nota no se puede publicar sin título, bajada, cuerpo ni imagen principal con texto alternativo.**
- **Una nota marcada como basada en terceros, o que contiene cifras, no se puede publicar sin nombre y enlace de la fuente; la ficha pública muestra la fuente.**
- **El cuerpo de la nota no admite scripts ni estilos; los enlaces permitidos son solo `http` y `https`.**
- **El carrusel funciona con teclado y sin JavaScript muestra al menos la primera nota.**

**Pruebas:**
- Unitarias: lógica de facetas (la faceta ignora su propio filtro), rangos derivados, deduplicación de vistas.
- Integración: filtros combinados contra datos de prueba con resultados conocidos.
- Rendimiento: carga con 10.000 avisos y consultas de facetas; Lighthouse en móvil.
- Accesibilidad (WCAG 2.1 AA): teclado, foco, contraste, etiquetas.
- E2E: buscar → filtrar → abrir ficha → volver conservando filtros, en escritorio y celular.
- Verificación del HTML renderizado sin JavaScript (menú, texto y enlaces visibles).
- **Notas:** saneado del cuerpo con cargas de XSS conocidas; subida de imagen con tipo falso o tamaño excedido; obligatoriedad de la fuente; publicar, despublicar y reflejo en Home, listado y sitemap; carrusel con teclado, pausa y "reducir movimiento"; permisos por rol.

---

## FASE 5 · Contacto y gestión de interesados

**Objetivo:** que cada consulta o postulación llegue al anunciante, de forma segura y medible.

**Funcionalidades [PRD §5.4.1, §5.5.4, §7.7, lo aprobado]:**
1. **Formulario de consulta** (Nombre, Apellido, Mail, Teléfono, Mensaje) en Vivienda, Vehículos y Servicios; contacto por formulario con **WhatsApp opcional** (según el tipo de aviso).
2. **Postulación en Empleos:** formulario con CV dentro del sitio (PDF, DOC, DOCX ≤ 5 MB, almacenamiento privado), preguntas del anunciante y un solo envío por persona y aviso.
3. **Antispam:** reCAPTCHA, límite por IP y por mail, deduplicación (D-12).
4. **Avisos al anunciante** por mail (Brevo, cola `pgmq`) y bandeja interna; confirmación a quien contacta.
5. **Botón WhatsApp** (`wa.me`) solo si el tipo de aviso lo permite y el anunciante lo activó. Sin WhatsApp Business API (Q-17, DA-24).
6. **Límite de contactos por tipo de aviso** (Simple 10, Destacado 30, Premium sin límite) y comportamiento al alcanzarlo (DA-24).
7. **Interesados (cuenta del anunciante):** filtros, estados nuevo, respondido y archivado, acciones (responder por mail, escribir por WhatsApp, marcar, archivar), descarga del CV con URL firmada de corta duración.
8. **Privacidad:** el mail y el teléfono del anunciante no se publican (DA-25); el teléfono del interesado solo lo ve el anunciante; retención configurable (DA-14).
9. **Eventos de analítica** para la métrica norte: `submit_contact`, `click_whatsapp` (definición en DA-24).
10. Recordatorio "interesados sin responder" a las 48 h.

**Dependencias:** Fase 4 (fichas); Brevo; reCAPTCHA.

**Tablas:** `contacto`, `contacto_respuesta`, `notificacion`, `aviso` (contador de contactos), bucket privado de CV, cola `pgmq`.

**Pantallas afectadas:** formularios en las cuatro fichas, tarjeta lateral de contacto, Panel (últimos interesados), **Interesados** y Notificaciones (PRD, a confirmar en la Fase 0), correos de nuevo contacto y de confirmación.

**Criterios de aceptación:**
- Cada envío válido crea un contacto y notifica al anunciante; uno inválido muestra los mensajes del PRD.
- La misma persona no puede postularse dos veces al mismo aviso.
- Un anunciante solo ve los interesados de sus propios avisos; los CV no son accesibles sin sesión y URL firmada.
- Al alcanzar el límite del tipo, el formulario deja de aceptar y el anunciante recibe aviso.
- El mail del anunciante no aparece en ninguna respuesta pública de la API.

**Pruebas:**
- Unitarias: validaciones de formulario y de archivo (tipo real por firma, tamaño).
- Integración: envío → contacto → notificación → correo; límite de contactos; duplicados.
- Seguridad: archivo malicioso o con extensión falsa, IDOR sobre contactos y CV, expiración de URL firmada, spam por ráfaga.
- Entrega real de correos en staging.
- E2E: postulación con CV y respuesta a preguntas, desde celular.

---

## FASE 6 · Pagos y planes

**Objetivo:** cobrar los avisos Destacado y Premium de forma segura, operable desde el primer día y sin depender de Mercado Pago hasta que haya cuenta.

**Funcionalidades [PRD §7.8, §8.9, §8.11, §9.2, §9.4, D-08, D-09]:**

**6A · Cobro operativo sin Mercado Pago**
1. **Interfaz de proveedor de pago**; la implementación inicial es **transferencia manual** (D-09).
2. **Tipos de aviso** configurables (Simple $ 0 y 180 días por defecto, editable en BackOffice › Configuración; Destacado $ 18.000 y 30 días; Premium $ 45.000 y 30 días), con snapshot en el aviso y el pago. Los cambios de precio no afectan avisos ya contratados.
3. Al publicar un aviso pago: se crea el pago `pendiente` (importe tomado del servidor) y se muestran alias o CBU y la referencia; el anunciante puede subir el comprobante.
4. **Acreditación manual** en BackOffice (módulo Pagos): `pendiente → acreditado`; el aviso pasa a la cola de revisión (D-08).
5. **Pagos del anunciante:** Pagado, Pendiente, Rechazado; comprobante interno en PDF.
6. **Republicar y renovar** generan un pago nuevo por el precio vigente.
7. **Reembolso manual** (rol Finanzas): estado final; efecto sobre el aviso según DA-28.
8. **Facturas manuales** (aprobado): registrar los datos fiscales del anunciante y el estado de facturación; sin facturación electrónica.

**6B · Mercado Pago (bloqueado hasta tener cuenta y credenciales)**
9. Checkout Pro con **webhook firmado** e idempotencia por `ref_externa`; el estado lo fija el webhook, nunca el navegador.
10. Conciliación contra `pago.ref_externa`.

**Dependencias:** Fase 3 (avisos pagos) para 6A; base de apps/admin (Fase 2) y módulo Pagos; datos bancarios y política de reembolso (DA-27); **cuenta y credenciales de Mercado Pago** (DA-26) y confirmación de cómo cobra y factura Dibrand LLC (DA-09) para 6B.

**Tablas:** `pago`, `tipo_aviso`, `aviso` (snapshot), `auditoria`; bucket privado de comprobantes.

**Pantallas afectadas:** PublicarTipo, PublicarRevisar (con resultados: aprobado, pendiente, rechazado), **Pagos** del anunciante, **transferencia/comprobante** (a diseñar en la Fase 0), BackOffice: Pagos.

**Criterios de aceptación:**
- Ningún aviso Destacado o Premium es público sin pago acreditado **y** revisión (verificado a nivel de base de datos, no solo de interfaz).
- El importe del pago lo define siempre el servidor; el cliente no puede alterarlo.
- Cambiar el precio de un tipo no modifica los pagos ni los avisos ya contratados.
- Acreditar, rechazar o reembolsar queda en `auditoria` con quién y cuándo.
- (6B) Un webhook repetido o con firma inválida no cambia ningún estado.

**Pruebas:**
- Unitarias: máquina de estados del pago, cálculo de importes, snapshot.
- Integración: aviso pago → pago pendiente → acreditación → cola de revisión → activo; republicación con precio nuevo; reembolso.
- Seguridad: manipulación del importe desde el cliente, acreditar sin rol Finanzas, acceso a comprobantes ajenos.
- (6B) Webhook: idempotencia, firma inválida, orden de eventos, pagos pendientes de efectivo, ambiente de pruebas de Mercado Pago.

---

## FASE 7 · BackOffice y moderación

**Objetivo:** que el equipo pueda moderar, verificar, cobrar y configurar el sitio de forma segura, con trazabilidad.

**Funcionalidades [PRD §2.2, §2.3, §8, §9.7]:**
1. **Panel** con KPIs por período (Hoy, Ayer, 7 y 30 días, Personalizado, Histórico) en zona horaria de Argentina.
2. **Publicaciones:** cola de pendientes (más antiguos primero), aprobar, rechazar **con motivo** (DA-29), pausar, reactivar, renovar, restaurar, edición completa, eliminación lógica; detalle con cambio de estado y de plan.
3. **Revisión posterior de Simple** (D-08): cola de avisos publicados aún no revisados.
4. **Contactos:** listado por período, filtros, exportación CSV con neutralización de fórmulas (`=`, `+`, `-`, `@`).
5. **Anunciantes:** verificar o quitar verificación (con el documento revisado), suspender o reactivar (DA-29).
6. **Pagos:** completar el módulo de la Fase 6 (estado Rechazado, exportación CSV, reembolsos).
7. **Configuración del sitio:** secciones, localidades, categorías y sectores, tipos de vehículo y de servicio, tipos de aviso y combos, con alta, orden, activar/desactivar y eliminación con doble confirmación. Una sección con avisos no se elimina.
8. **Usuarios del BackOffice:** alta por invitación, rol, activar/desactivar, MFA.
9. **Reportes de avisos** (Q-21): cola con motivo y comentario, acciones de moderación.
10. **Permisos por rol** según la matriz del PRD §2.3 (DA-29) aplicada en cada endpoint `/bo`.
11. **Auditoría** persistida de todas las acciones de moderación, cobro, configuración, verificación, exportación y acceso a CV.
12. **Contenido (notas):** incluir la sección "Contenido" del módulo 4B en la matriz de permisos y en la auditoría (el editor ya existe desde la Fase 4).

**Dependencias:** Fases 2, 3 y 6; matriz de permisos aprobada; definición operativa de la moderación (quién, SLA) en DA-29.

**Tablas:** `usuario_bo`, `aviso`, `anunciante`, `empresa`, `pago`, `contacto`, `reporte_aviso`, `lista_item`, `seccion`, `provincia`, `localidad`, `categoria`, `subcategoria`, `tipo_aviso`, `nota`, `auditoria`.

**Pantallas afectadas:** BackOffice completo (BO-01 a BO-30 del PRD §3.5, a confirmar su diseño en la Fase 0), más rechazo con motivo, estado de pago Rechazado y cola de reportes.

**Criterios de aceptación:**
- Cada rol hace solo lo que permite la matriz; las acciones no permitidas fallan en el servidor aunque se llamen directamente.
- Rechazar exige motivo; el anunciante lo ve y recibe un mail.
- Todo cambio de estado, pago, configuración y verificación queda en `auditoria`.
- Desactivar una opción de una lista la quita de formularios y filtros sin borrar los avisos existentes.
- Una sección con avisos publicados no puede eliminarse.
- El CSV de contactos no ejecuta fórmulas al abrirse en una planilla.
- Publicar o despublicar una nota queda en `auditoria` y solo lo pueden hacer los roles autorizados.

**Pruebas:**
- Matriz de permisos automatizada: cada rol × cada endpoint (permitido y denegado).
- Integración: pendiente → aprobar → activa; rechazo con motivo; reporte → pausa.
- Seguridad: MFA obligatorio, escalada de privilegios, CSV con carga de fórmulas.
- Pruebas de configuración: cambios reflejados en formularios y filtros, y no en avisos ya publicados.
- E2E de un día de operación (moderar, acreditar, verificar).

---

## FASE 8 · SEO, GEO/AEO, seguridad y lanzamiento

**Objetivo:** abrir al público con el sitio indexable, **legible y citable por los asistentes de IA**, seguro y operable.

**Qué significan GEO y AEO en este plan.** GEO (Generative Engine Optimization) y AEO (Answer Engine Optimization) buscan que buscadores con IA y asistentes (ChatGPT, Claude, Perplexity, Gemini, Copilot, los resúmenes de Google) **puedan encontrar el sitio, leerlo completo y citar sus datos correctamente** cuando alguien pregunta por Vaca Muerta: empleo, vivienda, hospedaje, vehículos, proveedores y servicios.

**Alcance honesto.** El plan trabaja accesibilidad para rastreadores, estructura, exactitud, frescura y autoridad ganada. **Nadie puede garantizar que un asistente recomiende o cite a vacamuerta.co como referente.** Esa posición se gana con datos propios, reales, actualizados y consistentes, y con menciones de terceros. Los efectos suelen verse a partir de los 30 días. El resultado depende del inventario real (un sitio con pocos avisos tiene poco para citar) y del contenido de referencia (notas y guías, DA-32). Por eso no se promete un puesto ni se informa un "puntaje de visibilidad": se mide qué pasa cuando se hacen preguntas reales (ver Pruebas).

**Funcionalidades [PRD §14, brief §11, D-05, D-11, D-12; GEO/AEO = PROPUESTA; DA-32, DA-33 y DA-36 resueltas, DA-34 con responsable propuesto]:**

**8.A · SEO técnico**
1. **SEO técnico:** sitemap por sección (actualizado al aprobar y vencer, con `lastmod` real, **incluye las notas publicadas**), `robots.txt`, `canonical` sin parámetros de filtro, títulos y metadescripciones únicos, Open Graph, URLs legibles de hasta 3 niveles; datos estructurados fieles al contenido (`JobPosting`, `LocalBusiness`, `BreadcrumbList`).
2. **Reglas de indexación:** páginas generadas con menos de 5 avisos en `noindex`; filtros combinados y búsquedas sin resultados sin indexar; avisos vencidos fuera del sitemap.

**8.B · GEO/AEO: que la IA pueda leer y citar el sitio**
3. **Política de acceso para rastreadores de IA** (DA-33, **aprobada**: se permiten los de búsqueda y respuesta y también los de entrenamiento): `robots.txt` con reglas explícitas por rastreador (por ejemplo `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`; los nombres vigentes se verifican al implementar). Siempre bloqueadas las rutas privadas (`/panel`, `/bo`, `/api`, comprobantes y CV). Verificar que la protección de bots y el firewall de Vercel no bloqueen por error a los rastreadores permitidos. Revisión de la política cada 6 meses.
4. **Contenido legible sin JavaScript:** todo el contenido público sale en HTML desde el servidor (base en Fase 4); revisión de las páginas principales con la respuesta cruda.
5. **`llms.txt`** [PROPUESTA]: archivo en la raíz, **generado desde los datos del sitio** (qué es vacamuerta.co, secciones, localidades cubiertas, enlaces a páginas clave, a "Cómo funciona" y a las notas principales), con solo hechos verificables. Es un estándar emergente y de bajo costo; no hay garantía de que un asistente lo use.
6. **Datos estructurados ampliados**, siempre iguales al contenido visible: `Organization` y `WebSite` (con `sameAs` a los perfiles reales), `ItemList` en listados, `JobPosting`, tipos propios de vivienda, hospedaje, vehículo y servicio según la ficha, `Place` para localidades, **`Article` para las notas (fecha de publicación y de actualización, imagen y la fuente citada, por ejemplo con `isBasedOn` o `citation`)**, `BreadcrumbList` y `FAQPage` solo donde hay preguntas y respuestas reales en la página.
7. **Entidad y hechos consistentes:** página "Sobre vacamuerta.co" (qué es, qué cubre, quién lo opera, cómo funciona la verificación, cómo contactar), con los mismos datos en el pie, en `Organization` y en los perfiles externos. Cada dato (cobertura, precios de planes, plazos) se declara en un solo lugar y sin contradicciones.
8. **Formato de respuesta (AEO):** páginas de preguntas frecuentes por sección y por localidad, con respuesta directa en las primeras líneas y datos propios actualizados (por ejemplo cantidad de avisos activos por localidad y categoría, rangos publicados, fecha de actualización), **calculados desde la base y nunca inventados**. Las páginas localidad × categoría se publican e indexan solo si superan el umbral de avisos de la regla 2.
9. **Frescura:** `dateModified` y `lastmod` reales; aviso de cambios a buscadores (Search Console, Bing Webmaster y, si se aprueba, IndexNow) al aprobar y vencer avisos y al publicar notas.
10. **Contenido de referencia sobre Vaca Muerta** (DA-32 y DA-36, **aprobadas**): el set mínimo de lanzamiento se publica con el módulo 4B: una guía por localidad principal (Añelo, Neuquén, Plottier, Cipolletti, Rincón de los Sauces), notas sobre cómo buscar trabajo, vivienda y hospedaje para trabajadores y cómo ofrecer servicios a empresas de la región, y notas que **citan siempre la fuente** (texto propio, sin copiar). Cada cifra lleva fuente y fecha (PRD §4.2). Redacta o revisa una persona del equipo con conocimiento de la zona.
11. **Presencia externa verificable** (DA-34, responsable propuesto: **Francisco**, a confirmar con él): Search Console y Bing Webmaster verificados; perfiles reales (LinkedIn y los que defina el equipo) con los mismos datos; enlaces y menciones de cámaras, empresas y medios de la región. Wikipedia o Wikidata solo si hay notoriedad documentable; no se promete.
12. **Reglas anti-manipulación (parte del criterio de calidad):** sin texto oculto, sin instrucciones dirigidas a asistentes de IA dentro de las páginas, sin reseñas ni credenciales inventadas, sin declarar "referente" o "líder" sin respaldo. Se agrega una verificación automática en CI.
13. **Medición:** registro mensual de preguntas reales hechas a varios asistentes (qué respondió, si apareció vacamuerta.co, qué fuentes citó); revisión de los registros del servidor para ver qué rastreadores de IA visitan el sitio; visitas originadas en dominios de asistentes (por ejemplo `chatgpt.com`, `perplexity.ai`, `claude.ai`) en la analítica. Los resultados varían entre corridas: se reportan tal cual, sin puntaje.

**8.C · Seguridad, operación y lanzamiento**
14. **Páginas legales publicadas** y revisadas por asesoría; consentimiento de cookies si se usa analítica.
15. **Analítica:** eventos del PRD §16 y métrica norte definida (DA-24).
16. **Seguridad:** auditoría de RLS (advisors de Supabase), cabeceras CSP y HSTS, límites de tasa, revisión de dependencias, rotación de secretos, MFA, copias de seguridad (**Supabase Pro**, D-05), claves de Google restringidas por dominio y API con tope de gasto.
17. **Correo:** SPF, DKIM y DMARC verificados; política de reintentos y rebotes; listas de marketing separadas de las transaccionales (D-11).
18. **Accesibilidad WCAG 2.1 AA** y rendimiento móvil en las páginas principales.
19. **Observabilidad:** registro de errores, alertas y tableros mínimos; runbooks operativos (moderación diaria, acreditación de transferencias, soporte, incidentes).
20. **Lanzamiento controlado:** beta cerrada con inventario piloto (cargado con autorización de cada anunciante), checklist de go/no-go y plan de reversión; cambio de la landing por el sitio bajo el mismo dominio (D-10).
21. **Datos personales:** validar con asesoría la obligación de registro ante la AAIP (Ley 25.326), plazos de retención y atención de pedidos de acceso y supresión.
22. **Revisión de GEO/AEO a los 30 días del lanzamiento:** repetir la medición del punto 13 y ajustar contenido, datos estructurados y política de rastreadores.

**Dependencias:** todas las fases anteriores; asesoría legal; Supabase Pro; claves de producción de reCAPTCHA, Maps y Brevo; **DA-34 (responsable y perfiles externos)**; módulo 4B con contenido cargado; inventario real suficiente para tener datos propios que citar.

**Tablas:** `auditoria`, tareas de retención (`pg_cron`) sobre `contacto`, cuentas eliminadas y avisos vencidos. GEO/AEO no agrega tablas; usa `nota` (módulo 4B).

**Pantallas afectadas:** todas (metadatos y rendimiento); páginas legales; cookies; 404 y 500; **Sobre vacamuerta.co, Preguntas frecuentes por sección y por localidad, y notas y guías (módulo 4B)**; archivos `robots.txt`, `llms.txt` y sitemaps.

**Criterios de aceptación:**
- `sitemap.xml` y `robots.txt` correctos; la validación de datos estructurados no arroja errores en una muestra por tipo de ficha **y en una muestra de notas**.
- Ninguna página de cuenta ni de BackOffice es indexable.
- Sin advertencias críticas de seguridad en la revisión de la base; backups automáticos activos.
- Pasan el checklist de accesibilidad y los objetivos de rendimiento del PRD §14.5 en las páginas principales.
- Un incidente simulado (caída del proveedor de correo, pago duplicado) tiene procedimiento documentado y se resuelve con él.
- Todos los puntos del checklist de go/no-go están aprobados por una persona responsable nombrada.
- **GEO/AEO:** al solicitar `robots.txt`, `llms.txt` y una muestra de fichas y notas con el identificador de cada rastreador permitido, el servidor responde 200 con el contenido completo (ningún bloqueo por firewall); las rutas privadas siguen bloqueadas.
- **GEO/AEO:** el HTML crudo de las páginas principales contiene los datos clave sin JavaScript.
- **GEO/AEO:** los datos estructurados de una muestra por tipo de ficha coinciden con el contenido visible; ningún dato se declara dos veces con valores distintos.
- **GEO/AEO:** `llms.txt` se genera desde datos reales y no contiene ninguna afirmación sin respaldo.
- **GEO/AEO:** el set mínimo de notas y guías de DA-32 está publicado antes del lanzamiento, y cada nota basada en terceros o con cifras muestra su fuente y fecha.
- **GEO/AEO:** existe una **línea base** de al menos 20 preguntas reales sobre Vaca Muerta (empleo, vivienda, hospedaje, vehículos, servicios) registrada antes del lanzamiento, y se repite a los 30 días.
- **GEO/AEO:** la verificación automática no encuentra texto oculto ni instrucciones dirigidas a asistentes en ninguna página.

**Pruebas:**
- Rastreo del sitio en staging (enlaces rotos, canonicals, noindex).
- Prueba de penetración básica o revisión equivalente de los flujos de cuenta, contacto, pago y BackOffice.
- Prueba de carga sobre listados, búsqueda y formularios.
- Ensayo de restauración de backup.
- Ensayo general de operación con el piloto: publicar, moderar, contactar, pagar y acreditar de punta a punta.
- **GEO/AEO:** solicitudes con el identificador de cada rastreador (permitidos y bloqueados) contra staging y producción; lectura de las páginas con la respuesta cruda; validadores de datos estructurados; verificación en Search Console y Bing Webmaster.
- **GEO/AEO:** prueba con asistentes: las preguntas de la línea base en al menos tres asistentes y en dos redacciones cada una; se registra qué respondió, si apareció vacamuerta.co y qué fuentes citó. Es una foto, no un ranking.
- **GEO/AEO:** revisión de los registros del servidor a las dos semanas para confirmar qué rastreadores de IA visitan el sitio.

---

## 10. Fuera del MVP (no se desarrolla en este plan)

Según el PRD §17 y el brief: cuenta para postulantes y compradores (favoritos y alertas persistentes), perfiles de candidatos, solicitudes de servicio, gestión avanzada de postulaciones, chat interno, app nativa, facturación electrónica (ARCA), suscripciones y planes recurrentes, cuentas corporativas multiusuario, estadísticas para anunciantes, WhatsApp Business API, mapa isométrico interactivo, **CMS completo para páginas editoriales (el CMS básico de notas, módulo 4B, sí está en el plan)**, **importación automática de noticias y borradores con IA (no solicitados; ver DA-36)**, **eventos del Home (a decidir en DA-35)**, inglés más allá de las páginas definidas, categoría Compra venta (oculta), reseñas, maquinaria pesada y vial como vertical propia.

## 11. Decisiones que necesitan tu aprobación

Cada una trae mi propuesta por defecto; si estás de acuerdo con todas las que dicen "propuesta", alcanza con confirmarlo.

### Bloquean la Fase 0 y 1
| ID | Decisión | Propuesta por defecto |
|---|---|---|
| DA-01 | **Alcance del lanzamiento:** ¿solo Empleos primero (orden del PRD) o las cuatro categorías juntas? ¿En qué fase sale Vehículos (Q-02)? | Motor completo y lanzamiento con Empleos; Vivienda y Servicios como módulos siguientes; Vehículos después de Servicios. Todas activables desde Configuración. |
| DA-02 | **Identidad visual:** la landing usa Barlow Condensed + IBM Plex Sans; el prototipo usa Archivo + Public Sans. | Definir una sola (tu elección) y extraer los tokens. |
| DA-03 | **Verificación de empresa:** niveles, documentos (¿CUIT y razón social, constancia de ARCA, seguro de responsabilidad civil?), quién revisa y qué dice cada sello (Q-06). | Tres niveles: email validado / empresa declarada / documentación revisada. Documentos y revisor a definir por vos. |
| DA-04 | **Confirmar que el prototipo se alinea a D-08 y D-09** (Destacado y Premium en revisión tras el pago; transferencia disponible). No cambia tus decisiones. | Confirmar. |
| DA-05 | **Catálogo inicial de localidades:** el seed del PRD incluye 17 (Neuquén: Añelo, Centenario, Cutral Co, Neuquén, Piedra del Águila, Plottier, Rincón de los Sauces, San Patricio del Chañar; Río Negro: Allen, Catriel, Cinco Saltos, Cipolletti, Contralmirante Cordero; Mendoza: Malargüe, Mendoza; La Pampa: Colonia 25 de Mayo, Santa Rosa); el prototipo suma Zapala; el brief menciona Plaza Huincul y Senillosa. Nombre único para "Neuquén". | Usar el seed del PRD, agregar las que indiques y fijar "Neuquén (NQ)". |
| DA-06 | **Valores de listas:** Nivel de experiencia (Senior, Semi Senior, Junior, Sin experiencia vs. Con/Sin experiencia), Carga laboral, tipos de vehículo (Camionetas vs. Pick-ups), año y kilometraje (rangos vs. desde-hasta) (Q-13). | Los de Configuración del PRD como única fuente. |
| DA-07 | **Alcance de Inmuebles:** ¿se ofrecen galpón, oficina, local, terreno y base operativa ahora o solo Vivienda y hospedaje? | Solo los tipos del PRD; quitar galpón y oficina de Home y formulario hasta que lo decidas. |
| DA-08 | **Textos legales:** quién redacta Términos, Privacidad, Reglas de publicación y Cookies; registro ante AAIP. | Redacción con asesoría legal antes de la Fase 8; borradores en la Fase 0. |
| DA-09 | **Titular del cobro:** el titular legal es Dibrand LLC; confirmar con contador y abogado cómo cobra en Argentina (Mercado Pago y transferencia) y cómo factura. | Consulta profesional antes de la Fase 6. |

### Antes de las Fases 2 y 3
| ID | Decisión | Propuesta por defecto |
|---|---|---|
| DA-10 | Login con Google: ¿solo `@gmail.com` o cualquier cuenta de Google verificada (Q-04)? | Cualquier cuenta de Google verificada. |
| DA-11 | Contraseñas: ≥ 8 con letra y número; MFA obligatorio en roles altos del BackOffice (Q-19). | Aprobar. |
| DA-12 | Borrador antes de crear la cuenta: dónde se guarda hasta que el usuario se registra. | En el navegador, y se asocia a la cuenta al activarla. |
| DA-13 | Diferencias entre Particular y Empresa (pantalla Mi empresa, verificación, límites) (Q-06). | Solo Empresa puede pedir verificación; Particular con perfil mínimo. |
| DA-14 | Retención de datos (CV, contactos, cuentas eliminadas) (Q-20). | 24 meses para CV y contactos; 30 días de recuperación tras eliminar la cuenta. |
| DA-15 | Máximo de fotos por aviso: 10 o 20 (Q-10). | 10. |
| DA-16 | **Editar un aviso activo:** ¿vuelve a revisión? (D-08 implica revisión posterior). | Simple no vuelve a pendiente; Destacado y Premium vuelven solo si cambian título, descripción, precio o fotos. |
| DA-17 | Reloj de vencimiento durante la pausa (Q-07). | Sigue corriendo; reactivar no extiende, solo renovar. |
| DA-18 | **Importación CSV y "Mejorar con IA"** (están en el PRD Fase 1): ¿salen en el lanzamiento o en una versión 1.1? La IA suma un proveedor, costo por uso y límites. | Versión 1.1, después de validar el lanzamiento. |
| DA-19 | Formato de códigos (Q-16): el prototipo usa `VM-n` y `P-n`; el BackOffice, `AV-n` y `PG-n`. | `VM-nnnn` para avisos y `PG-nnnn` para pagos. |
| DA-20 | Límites antispam: cantidad de avisos Simple por cuenta y por día. | Definir con vos; propuesta inicial de 5 por día y por cuenta. |

### Antes de las Fases 4 a 6
| ID | Decisión | Propuesta por defecto |
|---|---|---|
| DA-21 | Orden de resultados: Premium > Destacado > Simple, luego fecha (Q-09). | Aprobar. |
| DA-22 | "Guardar aviso": ¿se mantiene (en el navegador) o se omite en el MVP? Favoritos persistentes ya están fuera. | Omitir y sacarlo del prototipo. |
| DA-23 | Motor de búsqueda: Postgres (D-06). | Ya decidido; sin acción. |
| DA-24 | Qué cuenta como "contacto" para la métrica norte; WhatsApp solo con botón `wa.me` (Q-17); qué pasa al alcanzar el límite de contactos (Q-22). | Contacto = formulario enviado o postulación; el clic en WhatsApp se mide aparte. Al llegar al límite se avisa y se deja de aceptar formularios. |
| DA-25 | **Datos de contacto visibles:** las fichas del prototipo tienen enlaces "teléfono" y "WhatsApp". ¿Se muestra el teléfono del anunciante o solo el formulario y el botón de WhatsApp? | Teléfono y mail del anunciante no se publican; contacto por formulario y, si el tipo de aviso lo permite, botón de WhatsApp. |
| DA-26 | Cuenta y credenciales de Mercado Pago: responsable y fecha. Sin ellas, ¿se lanza solo con transferencia? | Lanzar con transferencia y habilitar Mercado Pago cuando exista la cuenta. |
| DA-27 | Datos bancarios (alias o CBU), plazo de acreditación y política de reembolsos. | A definir por vos. |
| DA-28 | Qué pasa con el aviso si se reembolsa el pago (Q-03). | El aviso se pausa. |

### Antes de las Fases 7 y 8
| ID | Decisión | Propuesta por defecto |
|---|---|---|
| DA-29 | **Operación del BackOffice:** matriz de permisos (PRD §2.3, marcada como propuesta); quién modera y en qué plazo; motivos tipificados de rechazo (Q-18); suspensión (Q-14); reportes (Q-21). | Aprobar la matriz del PRD; rechazo con motivo obligatorio; suspender bloquea el ingreso y pausa los avisos activos; plazo de moderación ≤ 24 h hábiles. |
| DA-30 | **Servicios externos pendientes (D-11, D-12):** Brevo (SPF, DKIM, DMARC, plantillas en Brevo o en el código); reCAPTCHA v3 o Enterprise y en qué formularios; APIs de Google Maps y tope de gasto; herramientas de analítica y de registro de errores (nuevas dependencias). | Plantillas en el código; reCAPTCHA v3 en contacto, postulación, registro, ingreso y suscripción; Maps Embed y Geocoding con claves restringidas. |
| DA-31 | **Costos y limpieza:** pasar a Supabase Pro antes del lanzamiento (D-05); eliminar los proyectos pausados de us-east; quién da el go/no-go y cuándo se reemplaza la landing por el sitio. | Pasar a Pro al iniciar la Fase 8; decidir fechas con vos. |

### GEO/AEO y contenido (decisiones del 23/11)
| ID | Decisión | Estado |
|---|---|---|
| DA-32 | **Contenido de referencia sobre Vaca Muerta:** CMS básico de notas con título, bajada, nota e imagen principal, y carrusel en el Home. | **Resuelta por el fundador (23/11):** se incluye como módulo 4B. El carrusel del Home muestra las notas marcadas como destacadas (**confirmado**). Las guías por localidad se publican como notas (se mantiene salvo que indiques otra cosa). |
| DA-33 | **Rastreadores de IA:** permitir los de búsqueda y respuesta y también los de entrenamiento. | **Aprobada por el fundador (23/11).** Revisión cada 6 meses. Las rutas privadas siguen bloqueadas y el mail y el teléfono del anunciante no están en el HTML público. |
| DA-34 | **Presencia externa y responsable:** verificar el sitio en Google Search Console y Bing Webmaster, crear y mantener perfiles con los mismos datos, conseguir menciones de sitios de la región y medir una vez por mes qué responden los asistentes de IA. | **Responsable propuesto: Francisco** (a confirmar con él). Falta definir qué perfiles y directorios se crean. Para verificar el dominio se necesita acceso a los registros DNS. |
| DA-35 | **Brecha detectada en el PRD y en este plan:** (a) la **capa de contenido SEO** (PRD §4.1: 7 secciones y 68 páginas en tres fases; 24 páginas en los meses 0 a 3 sobre Industria, Negocios y Empleo) no tiene pantallas ni CMS; (b) los **eventos del Home** (PRD §13.4); (c) **rol Editor** para las notas. | **Abierta.** Propuesta: (a) publicar esas páginas como archivos versionados en el repositorio, sin CMS, con una plantilla común, redactadas por el equipo; el calendario depende de cuánto de ese contenido ya está escrito; (b) dejar los eventos fuera del MVP; (c) por ahora solo SuperAdmin y Administrador editan notas. |
| DA-36 | **Noticias del sector:** ¿se pueden tomar de otros medios y republicarlas, reescritas por IA? | **Resuelta por el fundador (23/11):** las notas se hacen **citando siempre la fuente**, con texto propio y sin copiar contenido ajeno (reglas en 4B, ítem 21). **No se solicitó** el módulo de borradores asistidos por IA ni la importación automática de noticias; quedan fuera de este plan. Si más adelante querés evaluarlos, se arman como un módulo aparte con aprobación humana antes de publicar. |

**Datos que me faltan para calendarizar:** cantidad de personas del equipo y su dedicación, fecha objetivo de lanzamiento, confirmación de dónde está el diseño del BackOffice y cuánto del contenido SEO de la fase 1 (24 páginas) ya está redactado.
