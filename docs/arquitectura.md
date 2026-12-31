# Arquitectura (Fase 1)

Monorepo pnpm + Turborepo, TypeScript estricto.

```
apps/web      vacamuerta.co        (Next.js App Router, SSR)
apps/admin    admin.vacamuerta.co  (Next.js, backoffice en /bo; todo detrás de sesión + rol, ver «Acceso al BackOffice»)
packages/db          cliente Supabase (público, SSR con cookies HttpOnly, service role) + tipos generados
packages/validacion  esquemas zod y mensajes de error textuales del PRD
packages/reglas      máquinas de estado (aviso, pago) y reglas de publicación. Sin dependencias.
packages/ui          tokens del diseño y componentes (Boton, Campo, Selector, Aviso, Cabecera, Pie, estructura de la cuenta)
packages/config      configuración compartida de ESLint
supabase/            migraciones versionadas y pruebas pgTAP
```

## Un solo comando

```bash
corepack enable && pnpm arrancar
```

Instala con lockfile congelado, prepara `.env.local`, verifica tipos, compila y levanta
web (http://localhost:3000) y admin (http://localhost:3001). Requiere Node 22 (`.nvmrc`).
Sin credenciales de Supabase la app arranca en "modo sin base".

Otros comandos: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm verificar` (todo junto).

## Reglas de diseño

- **Las secciones son datos.** `packages/reglas` no conoce secciones ni nombres de plan: recibe
  `requierePago` (derivado de `tipo_aviso.precio_ars > 0`) y el estado del pago. Agregar una
  sección es un `insert`, no un cambio de código. Hay una prueba que lo garantiza.
- **Dos barreras.** La lógica de negocio vive en `/api/v1` (web) y `/bo` (admin) y usa la
  service role solo en servidor. RLS está activa en toda tabla y es la segunda barrera.
- **Sesión en servidor.** `@supabase/ssr` con cookies HttpOnly; `proxy.ts` refresca el token y
  protege el área de la cuenta, y el servidor valida la sesión con `getUser()` (nunca
  `getSession()`). No hay cliente de auth en el navegador: registro, ingreso y recuperación son
  server actions. Detalle en [cuentas-y-acceso.md](cuentas-y-acceso.md).
- **CSP con nonce.** `proxy.ts` arma una Content-Security-Policy con nonce por request; por eso
  todas las páginas de apps/web se renderizan dinámicamente. Los demás encabezados de seguridad
  están en `next.config.ts`.
- **Paquetes como fuente.** Los paquetes internos exportan TypeScript sin paso de build y las
  apps los transpilan (`transpilePackages`).

## Marca Línea E (logo y favicon)

- El logo es siempre el SVG oficial del manual de marca (26/12/2026), nunca texto: `ImagenMarca`
  (`packages/ui/src/diseno/Marca.tsx`) con `variante="inverso"` sobre Deep Teal o Charcoal y `"color"` sobre
  fondos claros. Los archivos están en `public/marca/` de **las dos** apps (`apps/web` y `apps/admin`) y en
  `docs/design/vacamuerta-diseno/pantallas/marca/`.
- Alto: 36 px en encabezados de escritorio y 28 px en celular (regla `@container (max-width: 700px)` en
  `globales.css` de cada app). En las barras laterales el ancho no da para 36 px: 32 px en el panel del
  anunciante y 28 px en el BackOffice (mínimo del manual: 120 px de ancho). El enlace del logo conserva
  `aria-label="vacamuerta.co, ir al inicio"`.
- En celular, el encabezado del sitio achica márgenes (16 px) y separaciones y oculta el «+» de «Publicar»
  para que entren logo, «Publicar» y menú a 390 px (clases `hdr-in` y `hdr-pub`).
- Emails: los clientes de correo no muestran SVG, así que el encabezado usa
  `public/marca/vacamuerta-E_horizontal_inverso@2x.png`, exportado tal cual del SVG oficial (480 × 72, se
  muestra a 240 × 36).
- Favicon e íconos: `app/favicon.ico`, `app/icon.svg` y `app/apple-icon.png` en las dos apps (convención de
  archivos de Next) y `app/manifest.ts` en web con los íconos de `public/marca/icon-*.png`.

## Máquinas de estado

Aviso: `borrador, activa, pausada, vencida, eliminada` (PRD §9.1 ajustado por F-01: se publica al
instante, sin `pendiente` ni `rechazada`). Pago: `pendiente, acreditado, rechazado, reembolsado`.

Aristas, actores (`anunciante`, `moderacion`, `sistema`), guardas y estados finales están en
`packages/reglas/src/{aviso,pago}.ts` y se prueban exhaustivamente (matriz 5×5×3 contra una tabla
escrita a mano, y 4×4 para pagos). La misma tabla vive en la base (`public.aviso_transicion_permitida`
+ trigger en `aviso`), así que una transición fuera de la tabla es imposible tanto por la API como por
SQL directo; pgTAP lo prueba en `supabase/tests/database/08_avisos.test.sql`.

## Avisos (Fase 3)

- **Motor genérico por categoría.** `aviso` tiene los campos comunes como columnas y lo propio de
  cada categoría en `atributos` (jsonb), validado por la base contra `seccion_campo` y en el
  servidor por la misma definición (`packages/validacion/src/empleos.ts`; una prueba compara las
  dos). Inmuebles entra sembrando sus filas en `seccion_campo` y escribiendo su definición.
- **Quién es quién** sale del rol de la conexión, no de datos del cliente: `authenticated` =
  anunciante, `service_role` = moderación (o sistema si el servidor lo declara), `postgres`/pg_cron =
  sistema.
- **Lectura pública:** anon solo ve avisos activos y vigentes, y solo columnas públicas (sin nombre
  real de una empresa confidencial, sin contacto, sin el salario oculto). Los listados y fichas
  (Fase 4) consultan `aviso_publico` con `crearClientePublico()` (sin la sesión del usuario): con la
  sesión, RLS solo muestra los avisos propios.
- **Descripción:** HTML saneado en el servidor con lista blanca (`sanearHtml`) y verificado otra vez
  por un CHECK en la base; el texto plano lo calcula la base.
- **Antispam (DA-20):** límite diario y duplicados en la base (misma transacción que la
  publicación); ráfagas, en el limitador del servidor, que falla cerrado.

## Publicación de Empleos (Fase 3, PR B)

- **Rutas** (todas bajo `app/cuenta/(panel)`, con la sesión del usuario y RLS; nunca service role):
  `publicar` (categoría y rubro: crea el borrador) → `publicar/[id]` (datos) → `[id]/tipo` →
  `[id]/revisar` → `[id]/publicado`; `avisos` (Mis avisos) y el Panel real en `/cuenta`.
- **IDOR:** cada paso lee el aviso con `leerAvisoPropio(db, usuario.id, id)` (filtra por
  `anunciante_id` además de la RLS) y responde 404 si no es propio, no existe o está eliminado.
  Las server actions repiten la lectura, filtran los `update` por id + dueño + estado actual y nunca
  reciben dueño, estado ni actor desde el cliente.
- **Borrador:** se crea una sola vez al elegir el rubro; cada «Continuar» guarda (orden: leer las
  preguntas actuales → borrarlas → `update` del aviso → insertar las nuevas). Si el `update` o la
  carga de las nuevas falla, se vuelven a insertar las anteriores; si no se pueden leer, no se borra
  nada. Recargar no duplica: el id está en la URL.
  Un borrador incompleto se guarda igual y vuelve con los errores marcados (`modo: "borrador"`).
- **Validación:** `lib/avisos/formulario.ts` traduce el `FormData` a `EntradaAviso` y
  `validarAviso` (packages/validacion) normaliza: beneficios sin repetir, preguntas vacías fuera
  (máx. 5), remoto sin localidad, redirección que apaga email/WhatsApp/CV/preguntas. Los errores
  `aviso_*` de la base se traducen con `interpretarErrorAviso` (nunca texto crudo).
- **«Qué buscamos» (`requisitos`) es obligatorio** en la app y en la base desde la migración
  `20261209120000_requisitos_obligatorio.sql` (publicar sin requisitos: `aviso_atributo_obligatorio:requisitos`).
  La prueba de `empleos.test.ts` aplica esos `update` de `seccion_campo` al comparar con la definición.
- **Editor de «Sobre el puesto»:** Tiptap con extensiones mínimas (p, h3, b, i, u, s, listas, br),
  cargado con `next/dynamic` solo en el paso de datos. El HTML que manda el navegador no se confía:
  `sanearHtml` en el servidor y el CHECK de la base. Las vistas que lo muestran sanean otra vez
  antes de `dangerouslySetInnerHTML`.
- **Tipos pagos sin checkout:** el tipo elegido se guarda en `tipo_elegido_id` y el aviso se
  publica como Simple (`tipo_aviso_id` = simple); la base rechaza publicar un tipo pago si el actor
  no es el sistema (`aviso_requiere_pago`).
- **Mis avisos:** acciones según `accionesDisponibles` (packages/reglas). Lo pausado por la
  moderación no se reactiva desde la cuenta; lo pausado por el anunciante o por denuncias, sí.
  Republicar pasa por la misma publicación (cuenta para el límite diario).
- **Pruebas:** unitarias en `apps/web/pruebas/publicar-empleos.test.ts` (validación, XSS, IDOR,
  orden de guardado, errores de la base) y E2E en `apps/web/e2e` (Playwright contra Supabase local,
  job «e2e» del CI; usuarios creados con la API de administración de la instancia local).

## Listados públicos, notas y vistas (Fase 4, PR A)

Migración `20261210120000_listados_notas_vistas.sql` (se aplica a mano en staging y producción).

- **Todo pasa por `aviso_publico`** (security_invoker): las funciones del listado corren como quien
  consulta (anon), así que la RLS (solo `activa` y no vencidos) y los permisos por columna (sin
  mail, teléfono, nombre real ni salario oculto; DA-25) siguen mandando. Ninguna es SECURITY DEFINER.
  Solo anon las ejecuta: el sitio público lee sin sesión (`crearClientePublico`).
- **`listar_avisos(seccion, filtros, q, orden, cursor, limite)`**: una página (máx. 50) con
  paginación por keyset (`cursor` de la última fila; nunca OFFSET). Orden `recientes`
  (publicado_en desc, id desc), `relevancia` (solo con búsqueda) o `salario` (dólares, pesos, sin
  salario al final: no hay tasa de cambio). Filtros como jsonb de listas de slugs/claves:
  `localidad` (o `no-informada`), `rubro`, `experiencia`, `jornada`, `regimen`, `presencialidad`,
  `tipo` y `fecha` (`hoy`/`ayer` en hora de Argentina, `7`/`15`/`30` días). O dentro de un filtro,
  Y entre filtros.
- **`facetas_avisos(seccion, filtros, q)`**: `('total', '', n)` y cada (faceta, valor, cantidad)
  ignorando el filtro de su propia faceta (PRD §5.3.1). En `fecha`, `cualquiera` da «Cualquier fecha».
- **Cómo usa los índices:** `filtros_resueltos` traduce slugs a ids una vez; `avisos_candidatos` es
  SQL simple sin `SET`, así que Postgres la expande dentro de la consulta con los filtros como
  valores conocidos. Con 27.000 avisos activos (medido en local): página de recientes ~2 ms (recorre
  `aviso_recientes_idx` y corta), con filtros ~5 ms, búsqueda ~15 ms, facetas ~95 ms sin filtros.
  Índices parciales (`estado = 'activa'`) por orden, atributos de lista y tipo.
- **Búsqueda (FTS en español):** `aviso.busqueda` = título (A) + empresa si no es confidencial (B)
  + descripción (C), sin acentos. `consulta_busqueda` arma prefijos (`perfor` → perforación) de
  hasta 8 palabras; el rubro también se busca por nombre. La vista expone `busqueda` (se deriva de
  columnas públicas).
- **Código VM-nnnn:** se corrigió la columna generada (`lpad` truncaba: el aviso 10000 daba
  `VM-1000` y chocaba). Ahora rellena hasta 4 dígitos sin cortar.
- **`contar_avisos_publicos()`**: avisos públicos por sección (Home).
- **Notas (`nota`):** las escribe el BackOffice (Fase 7, clave de servicio). El público lee solo
  `publicada` con `publicada_en <= now()` (una fecha futura se publica sola). No se puede publicar
  sin fuente (nombre; el enlace es opcional y https), bajada, cuerpo, tema y fecha; con imagen, el
  texto alternativo es obligatorio. El cuerpo usa la lista blanca del aviso más `h2`.
- **Vistas de la ficha (`aviso_vista`):** una fila (aviso, hora) por visita deduplicada; sin IP,
  usuario ni agente. Con la clave pública nadie escribe (ni anon ni authenticated: la clave anon es
  pública y permitiría inundar la tabla contra la API). Registra solo el servidor con la clave de
  servicio, vía `registrar_vista_aviso(aviso)`, que vuelve a verificar que el aviso sea público
  (service_role saltea RLS) y devuelve si registró. Antes, el servidor deduplica por cookie de
  visita, descarta bots por user-agent y limita por IP con el limitador de Contacto (falla
  cerrado). El anunciante lee solo las vistas de sus avisos.
- **Tipos:** `packages/db/src/types.generated.ts` regenerado desde staging con la migración aplicada.
- **Pruebas:** `supabase/tests/database/09_listados.test.sql` (RLS anónima, columnas públicas,
  filtros, facetas, búsqueda, orden, keyset, notas y vistas).

## Listado y ficha de Empleos (Fase 4, PR B)

Diseño: `Empleos.dc.html` y `FichaEmpleo.dc.html` (verificación en
`docs/design/verificacion/empleos/`).

Migración `20261211120000_cursor_listado_numerico.sql` (se aplica a mano). Corrige
`listar_avisos`: la clave del cursor era `double precision` en texto, y PostgREST conecta con
`extra_float_digits = 0`. Con 15 dígitos, el rango leído de vuelta ya no coincidía con el de la
fila, así que la página 2 por relevancia llegaba vacía. La clave ahora es `numeric`, de precisión
fija, independiente de la conexión. Lo cubren el pgTAP (con `extra_float_digits = 0`) y el E2E de
paginación.

- **URLs (DA-37 A):** listado `/empleo/ofertas/`, ficha `/empleo/ofertas/{slug}-{id}/`
  (`lib/listados/rutas.ts`). La ficha se busca por id. Si el slug de la URL no es el del aviso,
  `permanentRedirect` lleva a la canónica con un 308 (Next usa 308, no 301: también es permanente y
  conserva el método). `/empleos` redirige al listado (next.config). Las secciones con URL amigable
  llevan barra final (`proxy.ts` redirige con 308; `skipTrailingSlashRedirect`). El resto del sitio
  va sin barra. La redirección se arma con `URL` y no con `NextURL`, porque `NextURL` quita la barra
  al serializar.
- **Filtros en la URL, compartibles** (`lib/listados/filtros.ts`):
  `?q=&localidad=a,b&rubro=&experiencia=&jornada=&regimen=&presencialidad=&tipo=&fecha=&orden=&pagina=`.
  Lo inválido se ignora (lista blanca de formato, como mucho 30 valores, página entre 1 y 20).
  Paginación por keyset: «Mostrar más avisos» suma páginas de 10 con el cursor de la última fila;
  `?pagina=n` reconstruye las n páginas en el servidor. Cualquier variante (filtros, búsqueda, orden
  o página) lleva `noindex, follow` y su canonical es el listado sin filtros.
- **Caché:** la CSP con nonce hace que las páginas sean dinámicas, así que la caché es de datos:
  `unstable_cache` con las etiquetas `avisos-publicos` (listado 120 s, ficha 300 s, relacionados) y
  `catalogo-publico` (1 h). Las funciones cacheadas lanzan ante un error de la base (un error no se
  guarda); los envoltorios devuelven null y la pantalla muestra su estado de error. La ficha vuelve
  a mirar `vence_en` sobre lo cacheado. Publicar, editar, pausar, reactivar, republicar y eliminar
  llaman a `updateTag("avisos-publicos")`, así que el cambio se ve al instante. Cualquier cambio de
  estado por fuera de esas acciones (cron de vencimiento, SQL a mano) tiene que invalidar la misma
  etiqueta; la moderación del BackOffice ya lo hace con `POST /api/v1/revalidar`. Si no, la ficha cacheada puede seguir visible hasta 300 s.
- **Ficha** (`app/(sitio)/empleo/ofertas/[slugId]/`): el layout tiene la cabecera y el pie. Un aviso
  inexistente, no público o de otra sección da 404 (`not-found.tsx`, estado «no disponible»). Un
  error de la base va a `error.tsx` (estado «error», con «Reintentar»). No hay `loading.tsx`: con
  streaming, el 404 y la redirección por slug viejo dejarían de ser respuestas HTTP reales. La
  descripción se sanea otra vez con la lista blanca al mostrarse. La redirección a la web de la
  empresa acepta solo http(s). JobPosting va en JSON-LD con el nonce y sin `<` crudo. Sin contacto
  (DA-25); en un aviso confidencial, sin el nombre de la empresa.
- **Postularse (Fase 5):** «Postularme» y «Guardar» quedan en su lugar, deshabilitados, con la línea
  «Todavía no se puede postular desde vacamuerta.co.». Si el aviso redirige a la web de la empresa,
  «Postularme» es un enlace a esa web (`rel="noopener noreferrer nofollow"`).
- **Vistas:** la ficha hace un `POST /api/v1/avisos/{id}/vista` por carga. El handler:
  1. exige el mismo origen (403);
  2. descarta bots por user-agent;
  3. deduplica 24 h con la cookie httpOnly `vm_vistas` (con path `/api/v1/avisos`, solo ids y horas,
     hasta 100);
  4. verifica que el aviso sea público;
  5. limita a 120 por IP y por hora (`vista_ip`, limitador de Contacto: clave HMAC, falla cerrado,
     429);
  6. registra con la clave de servicio (`registrar_vista_aviso`).

  Los logs no tienen datos personales (solo códigos de error).
- **Pruebas:**
  - Unitarias: `pruebas/listados.test.ts` (filtros, slug e id, barra final, saneado, JSON-LD,
    confidencial, redirección http(s)) y `pruebas/vistas-aviso.test.ts`.
  - E2E: `e2e/listado-empleos.spec.ts`, sin sesión. Cubre búsqueda, filtros en la URL, paginación,
    estado vacío, ficha, JSON-LD, canonical, 308 por slug viejo y por barra, `/empleos`, 404
    (inexistente, inválido, pausado), sin contacto, confidencial y vistas (una por cookie, origen
    ajeno, bot, aviso pausado).

## Home real y notas (Fase 4, PR C)

Diseño: `Main.dc.html`, `Notas.dc.html` y `FichaNota.dc.html` (verificación en
`docs/design/verificacion/inicio-notas/`). Sin migraciones nuevas: usa la tabla `nota`, las vistas
y las funciones del PR A.

- **Home** (`app/(sitio)/page.tsx`, `lib/inicio.ts`):
  - Conteos reales por categoría con `contar_avisos_publicos` (caché 120 s, etiqueta
    `avisos-publicos`). Si la base falla, el conteo queda en blanco.
  - La página llama a `connection()` antes de leer: sin eso, `next build` la prerenderiza, ejecuta
    las lecturas y deja en la caché de datos los valores del momento del build.
  - Los 4 Empleos más recientes con `listar_avisos` (orden `recientes`, misma vista
    `aviso_publico`, sin contacto). Destacado y Premium se muestran como Simple hasta la Fase 6.
  - El buscador envía a `/empleo/ofertas/?q=&localidad=`.
  - El bloque de Empleos se oculta si no hay avisos y el de notas si no hay notas publicadas. El
    bloque Premium del diseño no está (Fase 6).
- **Notas** (`lib/notas/`, `app/(sitio)/notas/`), solo lectura:
  - URLs `/notas/` y `/notas/{slug}-{id}/`. Si el slug cambió o falta la barra, 308 a la canónica.
    Borradores, futuras e inexistentes dan 404 (la RLS solo deja ver `publicada` con fecha cumplida).
  - Listado con `?seccion=&pagina=` en la URL: 6 por página, «Mostrar más notas» pide las primeras
    `pagina × 6` filas (límite, sin OFFSET), hasta la página 20. Con filtro o página, `noindex` y
    canonical a `/notas/`.
  - Ficha con JSON-LD `Article` (con nonce, sin `<` crudo), canonical y metadatos. El cuerpo se
    sanea otra vez al mostrarse con `sanearHtmlNota` (`@vm/validacion`): la lista blanca de los
    avisos más `h2`, lo mismo que el control `cuerpo_html` de la base. La fuente acepta solo https y
    se enlaza con `rel="noopener noreferrer nofollow"`. Las fotos se muestran solo si son del
    Storage público del mismo Supabase (`imagenPermitida`). Por eso la CSP suma ese origen a
    `img-src`.
  - Caché: `unstable_cache` con la etiqueta `notas-publicas` (300 s). Hasta que exista el
    BackOffice de notas (Fase 7), una nota cargada o cambiada por SQL se ve en hasta 5 minutos. El
    BackOffice tendrá que llamar a `updateTag("notas-publicas")`.
- **Semilla de staging** (`supabase/semillas/staging_notas.sql`): las 9 notas de ejemplo del
  diseño. No es una migración, la base local y la de CI no la cargan, y corta con error si la
  sesión no tiene `set vm.entorno = 'staging'`. Nunca en producción. Es idempotente (por slug).
- **Pruebas:**
  - Unitarias: `pruebas/notas.test.ts` (filtros, URL, tarjetas, fechas, foto permitida, saneado,
    fuente https, JSON-LD, tarjetas de la Home, «esta semana») y `sanearHtmlNota` en
    `packages/validacion` (cargas XSS, control de la base, idempotencia).
  - E2E: `e2e/inicio-notas.spec.ts`, sin sesión. Cubre conteo real, últimos Empleos sin contacto,
    notas en la Home sin borradores ni futuras, buscador hacia el listado, listado y filtro por
    sección en la URL, ficha saneada, JSON-LD `Article`, canonical, 308 (slug viejo y sin barra) y
    404 (borrador, futura, inexistente). El estado «sin notas» de la Home lo cubre la verificación
    de componentes: la caché de datos no deja ver los dos estados en una misma corrida.

## Datos de ejemplo de staging

Todo en `supabase/semillas/`. Nada de esto es una migración: `supabase db push` no lo aplica, la
base local y la de CI no lo cargan, y no va nunca a producción. Lo aplica a mano quien revisa.

- **Patrón común de las semillas SQL:** cortan con error si la sesión no tiene
  `set vm.entorno = 'staging'`, van en una transacción, son idempotentes y traen en el encabezado
  las líneas para sacarlas.
- **Empleos** (`staging_empleos.sql`): 14 avisos activos, todos Simple, de la cuenta de prueba de
  staging («QA Persona Prueba»; no crea usuarios). Hay variedad de:
  - rubros y localidades de Neuquén, Río Negro y Mendoza, y uno remoto;
  - diagramas y jornadas, con y sin salario, y uno con el salario oculto;
  - uno confidencial y dos con preguntas.

  Pasan por el mismo trigger que la publicación: nacen borrador y se publican con
  `estado = 'activa'`, así la base valida y calcula el código VM-nnnn, el slug, la búsqueda y la
  provincia. Para escalonar `publicado_en` (siete en la última semana y otros hasta 41 días atrás),
  el trigger se desactiva dentro de la transacción solo para corregir las fechas de los avisos
  recién cargados. Los datos están en un bloque JSON que `packages/validacion/src/semilla-empleos.test.ts`
  pasa por `validarAviso` y `sanearHtml`. Se reconocen por el mail `postulaciones@semilla.example.com`.
- **Imágenes de las notas** (`imagenes-notas/`, `staging_notas_imagenes_subir.mjs`,
  `staging_notas_imagenes.sql`): son 9 ilustraciones de ejemplo, una por nota de `staging_notas.sql`.
  - `imagenes-notas/generar.mjs` las dibuja en SVG con los tokens del diseño y las pasa a WebP de
    1600×900 (12 a 16 KB) con el Chromium de Playwright, sin dependencias nuevas.
  - El script de Node las sube al bucket público `notas` (`ejemplos/<slug>.webp`) con la clave de
    servicio de staging, que lee del entorno. Se niega a correr si la URL no es la de staging, y
    crea el bucket solo con `--crear-bucket`.
  - El SQL asocia `imagen_url`, `imagen_alt` (texto alternativo descriptivo) e `imagen_credito`
    («Ilustración de ejemplo»). Desactiva el trigger de `actualizado_en` para no cambiar la fecha
    «Actualizada» de las notas.
  - El bucket de imágenes de notas no existía en ningún entorno. En producción lo tendrá que crear
    una migración cuando llegue el BackOffice de notas (Fase 7).

## Mi empresa y logos (Fase 2, punto 5)

Diseño: `MiEmpresa.dc.html` (0 px de diferencia a 1440, 768 y 390 con los desvíos de abajo), y el
logo dentro de las cajas de iniciales de `Empleos`, `FichaEmpleo` y `Main`. Migración
`20261212120000_mi_empresa.sql`, pruebas en `supabase/tests/database/10_mi_empresa.test.sql`.

- **Datos.** El perfil público vive en la tabla nueva `empresa` (1 a 1 con `anunciante`):
  - Campos: nombre comercial, presentación, años en la zona, personal, sitio web, localidad base,
    dirección, `logo_url` y verificación.
  - Lo privado sigue en `anunciante`, que anon no lee: razón social, CUIT (con su CHECK de dígito
    verificador), email de consultas, WhatsApp y datos de facturación.
  - Las columnas de perfil que `anunciante` tenía sin uso (`presentacion`, `anios_en_la_zona`,
    `personal_rango`, `sitio_web`, `localidad_base_id`, `direccion`) se copian a `empresa` y se
    borran de `anunciante`.
- **RLS.**
  - `authenticated` lee, crea y actualiza solo su fila (`auth.uid() = anunciante_id`).
  - Por grants de columna no puede cambiar `anunciante_id` ni la verificación.
  - anon no lee `empresa`. Lo público sale solo por `logos_de_avisos(ids)` (SECURITY DEFINER,
    máximo 60 ids): devuelve el logo de avisos activos y vigentes, y nunca el de un aviso
    confidencial. El perfil público completo es T54.
- **Verificación.**
  - `empresa.verificacion_estado` nace `sin_verificar`.
  - `solicitar_verificacion_empresa()` la pasa a `en_revision`. Exige tipo empresa, razón social
    y CUIT.
  - Resolverla (`verificada`) es de la Fase 7 y solo puede hacerlo la moderación.
- **Nombre en los avisos.** Un trigger copia el nombre comercial a `aviso.nombre_anunciante` de los
  avisos no eliminados del anunciante. El aviso nuevo toma el email de consultas de la cuenta
  (`emailDeConsultas`).
- **Logo.**
  - **Bucket:** `logos`, público, 2 MB, PNG/JPG/WebP. Sin políticas de escritura: solo sube el
    servidor, con la clave de servicio.
  - **Validación:** `prepararLogo` (`@vm/validacion`) detecta el tipo por los bytes (no por la
    extensión ni el `Content-Type`) y quita metadatos: EXIF, XMP y textos de PNG/JPEG/WebP.
  - **SVG:** se rechaza. Un SVG puede llevar scripts y no hay forma simple y segura de sanearlo
    sin una dependencia nueva.
  - **Ruta y límites:** cada archivo va a `<anunciante_id>/<24 hex>.<ext>`, nombre nuevo en cada
    subida, y el anterior se borra solo si está en la carpeta propia. La base además valida
    `logo_url` con un CHECK que exige esa carpeta. Límites: 20 logos por hora y 60 guardados por
    hora por usuario. Las server actions aceptan cuerpos de hasta 3 MB (`next.config.ts`).
  - **Dónde se muestra:** tarjeta del listado, ficha (cabecera y lateral), Home y
    `hiringOrganization.logo` del JobPosting.
  - **Filtro:** `sumarLogos` (`lib/listados/datos.ts`) completa los logos y `logoPublico`
    (`lib/listados/vista.ts`) los filtra. Así nunca se muestra el logo de un aviso confidencial, y
    solo se aceptan URLs del bucket `logos` de este Supabase (`imagenPermitida`, `lib/imagenes.ts`,
    el mismo origen que deja la CSP).
  - **Sin logo:** iniciales, como antes; en la ficha, el ícono del diseño.
  - **Caché:** guardar el nombre o el logo llama a `updateTag("avisos-publicos")`.
- **Avisos de resultado** (`app/cuenta/_vistas/AvisoPanel.tsx`): guardar, subir, cambiar y quitar el
  logo y pedir la verificación muestran un aviso, con éxito o con error.
  - **Diseño:** `MiEmpresa.dc.html` no define un aviso, solo el botón «✓ Cambios guardados». Se
    reutiliza el de Mis avisos, Pagos y Notificaciones (barra `deep-teal`, ✓ en círculo `mint`,
    «Cerrar aviso»). Para el error, que el diseño no define para acciones, se usa el patrón de error
    de Mis avisos: fondo `danger-soft`, borde `danger-border`, ícono «!».
  - **Ubicación:** flota sobre la barra de guardado (`position: absolute` dentro de la barra
    sticky), así siempre está a la vista y no mueve nada de la pantalla.
  - **Accesibilidad:**
    - Dos regiones vivas siempre presentes: `role="status"` para el éxito y `role="alert"` para el
      error.
    - Cada aviso se monta con una `key` nueva, así un mismo texto repetido se vuelve a anunciar.
    - No depende del color: ícono distinto (✓ o !) y texto.
    - No se cierra solo (WCAG 2.2.1). Se cierra con el botón, o al editar el formulario si era el
      aviso de «guardar».
  - **Errores sin respuesta:** las acciones se llaman dentro de `useTransition` con `try/catch`. Si
    la red cae o el servidor lanza una excepción, igual se muestra «No pudimos completar el pedido…»
    en lugar de romper la pantalla.
  - **Mensajes:** todo resultado trae su texto en `packages/validacion/src/mensajes.ts`. Los nuevos
    son `logoCambiado` («Propio») y `verificacionEnviada` (PRD §7.9).
  - **Barra de guardado:** vuelve a mostrar siempre «Los cambios se aplican a todos tus avisos
    publicados.», como en el diseño. El resumen de error que mostraba antes pasó al aviso.
- **Desvíos del diseño:**
  - **Alineación de campos (aprobado):**
    - En `MiEmpresa.dc.html` el «(opcional)» de «Sitio web o red», «WhatsApp» y «Dirección» es una
      línea aparte dentro de la etiqueta y empuja esos campos 16 px más abajo que sus vecinos de fila
      (medido en la referencia a 1440, 768 y 390).
    - Ahora el «(opcional)» va en la misma línea que el nombre del campo, con el mismo texto, tamaño y
      color. Las filas de «Perfil público» y «Contacto y zona» usan `subgrid` (`CampoDeFila`): el
      texto queda arriba y el campo siempre abajo, así los bordes superiores coinciden aunque la
      etiqueta ocupe dos líneas (pasa con la de «Dirección» a unos 880 px).
    - La comparación de píxeles se hace contra la referencia con el mismo ajuste: 0 px a 1440 y 13
      px (0,001 %) a 768 y 390. E2E: `los campos de cada fila quedan alineados…`.
  - Sin «Ver mi perfil público» (T54).
  - El bloque de verificación del lateral usa los textos del PRD §7.9: el diseño solo trae la
    insignia, sin el flujo para pedirla.
  - Menú del panel sin Interesados, Pagos, Ajustes ni Ayuda (fases futuras).
- **Pruebas:**
  - pgTAP `10_mi_empresa`: estructura, CHECK, RLS entre dos anunciantes, verificación,
    propagación del nombre y logos públicos (con confidencial, pausado y más de 60 ids).
  - Unitarias: `pruebas/mi-empresa.test.ts` (acciones con mocks: IDOR, SVG, peso, Storage,
    verificación, logo público), `pruebas/listados.test.ts` y `packages/validacion` (esquema,
    CUIT, tipo real y metadatos).
  - E2E: `e2e/mi-empresa.spec.ts` (guardar, logo con metadatos quitados, SVG rechazado, RLS por la
    API REST, logo en listado y ficha y no en el confidencial, quitar logo), con el aviso de éxito y de
    error en cada acción (visible en pantalla, con ícono y texto, que se cierra), red caída y
    verificación sin CUIT y completa. Unitarias de los avisos: `pruebas/avisos-panel.test.ts`.
  - El job E2E y el de pgTAP del CI ahora levantan `storage-api`.

## Acceso al BackOffice (apps/admin)

Dos migraciones, **se aplican a mano y en este orden**, primero staging y después producción:
`20261213120000_acceso_backoffice.sql` y `20261214120000_backoffice_mfa_e_intentos.sql`. No cargan
usuarios ni roles: las dos personas SuperAdmin se dan de alta por SQL
(`insert into privado.rol_bo (usuario_id, rol, activo) values (…, 'superadmin', true)`), **recién
cuando cada una está por completar el alta de su app de autenticación** (ver «Verificación en dos
pasos»).

- **Quién entra:** solo quien tiene una fila activa en `privado.rol_bo` con un rol de
  `ROLES_CON_ACCESO` (`apps/admin/lib/roles.ts`, hoy solo `superadmin`) **y** una sesión que pasó la
  verificación en dos pasos (`aal2`). Es la única fuente de autorización: nunca `user_metadata` ni
  nada que mande el cliente. Una cuenta de anunciante válida ve «No tenés acceso» y nada más.
- **Base:** `public.mi_rol_bo()` (security definer, `search_path` vacío, sin parámetros, solo
  `authenticated`) devuelve el rol del `auth.uid()` del JWT **solo si el JWT es `aal2`**
  (`auth.jwt() ->> 'aal' = 'aal2'`); con la contraseña sola (`aal1`) devuelve null.
  `public.mi_rol_bo_sin_mfa()` responde el rol con cualquier nivel y existe **solo** para decidir si
  hay que pedir el código o el alta: nada la usa para autorizar. `public.intentos_restantes(clave,
  acción, máximo, ventana)` (solo `service_role`) lee el contador del limitador sin consumirlo, para
  «Te quedan N intentos…». `public.email_con_rol_bo(p_email)` (solo `service_role`) deja que
  «Olvidé mi contraseña» mande el link únicamente a quien tiene rol. `privado.rol_bo` sigue sin acceso
  para `anon` y `authenticated`. pgTAP: `11_acceso_backoffice` (24 aserciones: permisos, rol falso en
  metadata y en el JWT, inactivo, otros roles, cascada, ahora con claims `aal2`) y
  `12_backoffice_mfa_e_intentos` (35: aal2/aal1/sin claim/«AAL2»/aal3, `mi_rol_bo_sin_mfa`,
  permisos, `intentos_restantes` con lectura sin consumo, ventana vencida y parámetros inválidos).
  `types.generated.ts` se editó a mano con las dos funciones nuevas (no se aplicó nada a ningún
  entorno); regenerarlo con `pnpm db:types` cuando las migraciones estén en staging.
- **Dos controles en el servidor, en cada request:**
  1. `apps/admin/proxy.ts` refresca la sesión con `getUser()` y decide según `lib/rutas.ts`: rutas
     públicas (`/bo/ingresar`, `/recuperar`, `/nueva-contrasena`, `/auth/callback`, `/auth/salir`,
     `/api/v1/salud`, `/robots.txt`), rutas solo con sesión (`/acceso-denegado`) y todo lo demás
     (incluidas las rutas que no existen) exige rol con `aal2`. Sin sesión: 307 a
     `/bo/ingresar?next=…` (401 `sin_sesion` en `/api/`); sesión `aal1` de alguien con rol: 307 a
     `/bo/ingresar` (401 `mfa_requerida`); con sesión sin rol: 307 a `/acceso-denegado` (403 en
     `/api/`); si falla la consulta del rol: 503 (falla cerrado). La ruta vieja `/ingresar` ya no
     existe (redirige al ingreso nuevo como cualquier ruta desconocida).
  2. `exigirBackoffice()` (`lib/acceso.ts`, que usa `resolverAcceso()` con estados `sin_sesion |
     sin_rol | mfa | error | ok`) en `bo/(panel)/layout.tsx`, en cada página y en cada server action:
     un layout no se vuelve a ejecutar en las navegaciones del cliente, así que no alcanza con él. El
     `next` del ingreso solo admite rutas `/bo…` y nunca el propio ingreso (`destinoBo()`).
- **Sin registro:** no hay ruta, enlace ni acción de alta; el alta de usuarios no existe en admin.
  Prueba que lo vigila: `pruebas/sin-registro.test.ts` (no hay `signUp`, `getSession` ni
  `user_metadata` en el código) y el E2E.
- **Ingreso (`/bo/ingresar`, docs/RUTAS.md):** una sola server action `ingresar` con tres pasos
  (campo oculto `paso`): `credenciales` (email y contraseña, botón «Continuar»), `verificacion`
  (código de 6 dígitos, «Verificar e ingresar») y `alta` (la primera vez, «Activar e ingresar»). Error
  de credenciales siempre genérico, con los intentos que quedan («El email o la contraseña no
  coinciden. Te quedan 4 intentos antes de que bloqueemos el acceso por 15 minutos.»; con 0 restantes
  se muestra el aviso de límite). Limitador propio con el mismo mecanismo que web
  (`public.consumir_limite`/`reiniciar_limite`, clave HMAC de IP + email, sin guardar la IP) y
  contadores `bo_*` más estrictos (`lib/limitador.ts`), incluido `bo_codigo_usuario` (5 códigos cada
  15 minutos por persona: el código tiene solo un millón de combinaciones). Sin
  `SUPABASE_SERVICE_ROLE_KEY` en producción el limitador falla cerrado.
- **Verificación en dos pasos (D-02, PRD):** TOTP de Supabase Auth (`lib/mfa.ts`, todo en el
  servidor). Tras la contraseña (sesión `aal1`) y con rol: si la persona tiene un factor verificado se
  pide el código (`challengeAndVerify`; recién entonces la sesión pasa a `aal2` y se confirma con
  `getAuthenticatorAssuranceLevel`); si no, la pantalla de alta muestra el QR (SVG en data URI, la CSP
  ya permite `img-src data:`) y la clave en texto y activa el factor con el primer código. El alta borra
  antes los factores sin verificar de hace más de 2 minutos (no los recién creados: cuando una
  action escribe cookies, Next vuelve a renderizar la página en la misma request, y esa página no
  crea otro factor —`next-action`— ni pisa el que se está mostrando), le pone a cada factor un nombre distinto (Auth no
  admite dos iguales) y el paso 3 solo corre mientras no haya un factor verificado (con uno ya
  verificado no se puede dar de alta otro); que el factor sea de esa persona lo comprueba Auth al
  verificarlo. En
  `supabase/config.toml` se activó `[auth.mfa.totp]` (en los proyectos de Supabase se activa en
  Authentication → Multi-Factor).
  **Riesgo y por qué el rol se da de alta tarde:** quien conozca la contraseña de una cuenta que ya
  tiene rol y todavía no activó su app podría enrolar *su propio* TOTP. Por eso el rol se inserta por
  SQL cuando la persona está por completar el alta, no antes.
  **Factor perdido:** el restablecimiento lo hace la cuenta del otro administrador; hoy es manual
  (borrar el factor del usuario en el dashboard de Supabase), porque la herramienta del BackOffice
  no se construyó (fuera del alcance de este PR).
- **Recuperar y cambiar contraseña:** «Olvidé mi contraseña» responde igual exista o no la cuenta
  (demora mínima de 900 ms) y manda el link solo si el email tiene rol. El correo es el de
  `EmailRecuperarContrasena.dc.html` (`supabase/templates/recuperacion.html`, sin plantillas nuevas).
  El link vuelve a `/auth/callback` (solo `token_hash` + `type=recovery`, vence a la hora, exige rol sin
  mirar el nivel) y lleva a `/nueva-contrasena`. Como Auth exige `aal2` para cambiar la contraseña de
  quien tiene un factor, **el link solo no alcanza**: la pantalla pide también el código (y se
  verifica antes de `updateUser`). «Cambiar contraseña» (`/bo/contrasena`, dentro del grupo
  `bo/(panel)`) pide la actual (se comprueba con un cliente aparte), cierra todas las sesiones y
  vuelve a `/bo/ingresar`.
- **Sesión (8 h de inactividad, PRD):** cookies de Supabase HttpOnly, `SameSite=Lax` (Strict
  rompería el link del email) y `Secure` en producción. La inactividad la lleva la cookie firmada
  `vm_bo_act` (`lib/actividad.ts`, HttpOnly, `Lax`, 8 h): el proxy la renueva como mucho una vez por
  minuto en cada request con sesión; si falta, venció o no tiene firma válida, hace `signOut` global,
  borra las cookies `sb-*` y `vm_bo_act` y manda a `/bo/ingresar` (401 `sesion_vencida` en `/api/`).
  Ingresar y volver del link de recuperación la inician; `/auth/callback` y `/auth/salir` están
  exentos. Salir es solo `POST /auth/salir` desde el propio sitio y hace `signOut({ scope:
  "global" })`: revoca los refresh tokens, no solo borra las cookies (si Auth no responde, igual
  borra las locales). La defensa CSRF usa `Sec-Fetch-Site: same-origin`, con `Origin` de respaldo; el
  `Referrer-Policy` es `same-origin` porque con `no-referrer` el navegador manda `Origin: null` en los
  formularios y el cierre de sesión daba 403 (lo detectó el E2E).
- **Encabezados:** CSP con nonce por request (sin orígenes externos, `connect-src 'self'`,
  `frame-ancestors 'none'`), HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy: same-origin`,
  `Permissions-Policy`, `Cache-Control: no-store` y `X-Robots-Tag: noindex, nofollow, noarchive,
  nosnippet` en todos los entornos y en toda respuesta (también las redirecciones y los errores).
  `robots.txt` bloquea todo y `metadata.robots` también (`lib/seguridad.ts`, `app/robots.ts`).
- **Pantallas:** `BOLogin.dc.html` y `MobileBOLogin.dc.html` (BO-01; el de celular es el mismo
  componente en un marco de 390 px) replicadas pixel perfect: **0 px de diferencia en los 7 estados
  del prototipo** (con datos, error de validación, credenciales incorrectas, cargando, verificación,
  error de servidor y éxito) **a 1440 y a 390**, sin desvíos de texto: «Continuar», «Verificar e
  ingresar», «Verificando…», «Te quedan 4 intentos…» y el pie sobre el restablecimiento por el otro
  administrador. No se agregó el banner «Datos de ejemplo» (a pedido). El CSS lo genera
  `scripts/diseno/estilos.py` en `packages/ui/src/diseno/estilos-bo.css` (grupo `bo`, raíz `vm
  p-bo`).
- **Textos que el diseño no trae (marcados «Propio» en `packages/validacion/src/mensajes.ts`, para
  revisar):** acceso denegado («No tenés acceso», «Esta cuenta no tiene permiso para entrar acá.»,
  «Ingresaste como {email}.», «Salir»); cambiar contraseña («Cambiar contraseña», «Contraseña
  actual», «Contraseña nueva», «Repetí la contraseña», «Guardar contraseña» y el aviso de cierre de
  sesión); alta del factor («Activá la verificación en dos pasos», el texto del QR, «Si no podés
  escanear, copiá esta clave:», «Activar e ingresar», el texto alternativo del QR); «El código no es
  correcto.» y el singular «Te queda 1 intento…». Recuperar y contraseña nueva reutilizan
  `RecuperarContrasena.dc.html` dentro de la tarjeta de BOLogin. Acceso denegado y alta no tienen
  diseño de referencia (alta usa los tokens y la tarjeta de BOLogin; se revisó a 390 px sin
  desbordes).
- **Variables en el proyecto de Vercel de admin:** `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (solo servidor; sin ella el limitador
  y las cookies firmadas fallan cerrado en producción) y `NEXT_PUBLIC_SITE_URL=https://admin.vacamuerta.co`.
  En Supabase Auth hay que agregar `https://admin.vacamuerta.co/auth/callback**` (y los de staging y
  previews de admin) a Redirect URLs, y activar MFA TOTP en cada proyecto.
- **Pruebas:** unitarias en `apps/admin/pruebas` (proxy con inactividad y aal1, rutas, seguridad,
  robots, acciones con los tres pasos, acceso, `actividad`, `mfa`, `totp` con los vectores del RFC 6238,
  rutas de auth, vistas, sin registro) y esquemas en `packages/validacion` (`esquemaCodigoBo`,
  `msgCredencialesBo`). E2E en `apps/admin/e2e` (`acceso.spec.ts` + `apoyo.ts` + `totp.ts`: sin sesión
  al ingreso, alta del factor con QR y clave, código incorrecto y bloqueo, `aal1` que no entra a nada
  (ni a `/bo`, ni a la API, ni a la base: `mi_rol_bo()` por la API de datos), sin rol «acceso
  denegado», con rol `/bo`, inactividad, sin ruta de registro, encabezados, cookies, cierre de
  sesión que revoca, cambio de contraseña). El job «e2e» del CI compila y arranca también `@vm/admin`
  en el puerto 3001; los usuarios, sus contraseñas y las claves TOTP se generan en cada corrida, el
  rol se da por SQL y `supabase/config.toml` sube el tope local de ingresos por IP (solo la instancia
  de pruebas). No hay E2E de «Olvidé mi contraseña» completo: el CI no levanta el servidor de correo.

## Notas en el BackOffice (VM1-T58, apps/admin)

**APP.** La landing no se toca. Una migración, **se aplica a mano, primero staging y después
producción** (nunca se aplicó a ningún entorno desde esta rama): `20261215120000_notas_backoffice.sql`.
Es idempotente (`add column if not exists`, `create or replace`, `on conflict` en los buckets): `notas`
puede existir ya en staging y no se borra ninguna imagen de ejemplo. pgTAP: `13_notas_backoffice`
(86 aserciones: permisos, orden de la Home, slug, auditoría, buckets, URL de imagen). La migración también
reemplaza la restricción `imagen_url` de `nota` (solo https) por una que además admite `http://127.0.0.1` y
`http://localhost`: es la URL pública del Storage del Supabase local de desarrollo y del CI; en staging y
producción sigue siendo solo https.

- **Pantallas** (`apps/admin/app/bo/(panel)/notas`): listado (`/bo/notas`), nueva (`/bo/notas/nueva`) y
  editar (`/bo/notas/[id]`), con `loading.tsx` y `error.tsx`. Replican BONotas, BONotaEditor y sus
  versiones móviles (que solo envuelven el escritorio a 390 px); las vistas de cliente son
  `app/_vistas/notas/VistaNotas.tsx` y `FormNota.tsx`, y las conectan `ListadoNotas` y `EditorNota`
  (reciben las server actions por props: así la verificación de píxeles las usa con acciones
  falsas). El shell (`ShellBo`, `NavBo`) muestra **solo lo que existe**: Contenido › Notas,
  «Cambiar contraseña» y «Cerrar sesión» (sin enlaces rotos ni contadores). Sin modales: detalle en
  panel lateral y confirmaciones en línea. El CSS sale de `scripts/diseno/estilos.py` (grupo
  `bo-notas`, raíz `vm p-bo-notas`); se agregó el token `--vm-danger-row` (`#fdf6f5`, el fondo de la fila
  con confirmación).
- **Autorización:** `exigirBackoffice()` (sesión + rol superadmin + `aal2`) al inicio de **cada página
  y cada server action** de `app/_acciones/notas.ts`: un action se invoca por su cuenta y no lo protege
  el layout. La escritura es solo del servidor con la clave de servicio, a través de funciones SQL
  `security definer` que ejecuta únicamente `service_role` y que además verifican el rol del actor
  (`privado.exigir_actor_bo`). **No se abrió ninguna política de escritura de `nota` a `anon` ni a
  `authenticated`.** El listado y la lectura para el editor también van por el servidor.
- **Funciones SQL** (todas transaccionales): `bo_listar_notas` (filtros por estado, tema y título;
  paginación por cursor `actualizado_en|id`, 20 por página, índices existentes), `bo_guardar_nota`,
  `bo_publicar_nota`, `bo_despublicar_nota`, `bo_eliminar_nota`.
- **Orden en la Home (1 a 5):** `privado.nota_colocar_en_home` toma un `pg_advisory_xact_lock`, y
  corre las demás hacia abajo en la misma transacción (si los cinco lugares están ocupados, la última
  deja de ser destacada). Hay restricciones en la tabla (orden entre 1 y 5, único entre destacadas,
  solo si es destacada): no pueden quedar órdenes duplicados ni con dos personas guardando a la vez. La
  ayuda del editor (`ayudaOrdenHome`) muestra qué se corre, con el mismo algoritmo
  (`movimientosHome`) que usa la base. Un borrador **no ocupa** lugar en la Home: se guarda sin
  destacar (el editor lo avisa).
- **Slug:** sale del título en la primera vez y **queda fijo desde la primera publicación**
  (`primera_publicacion_en`; un trigger lo impide aunque se escriba por otro camino). La dirección
  pública sigue siendo `/notas/{slug}-{id}/`.
- **Fecha y zona horaria:** la fecha de publicación es un día en `America/Argentina/Buenos_Aires`;
  una fecha futura deja la nota «publicada» pero con `publicada_en` en el futuro, y el sitio la muestra
  recién ese día (la política de lectura pública de `nota` ya exige `publicada_en <= now()`, y el sitio
  renueva su caché cada 5 minutos): se publica sola, sin tarea programada.
- **Cuerpo:** textarea con párrafos separados por línea en blanco. `## ` al inicio de línea es h2,
  `### ` h3 y `- ` / `1. ` listas (`packages/validacion/src/notas-cuerpo.ts`: `cuerpoAHtml` /
  `htmlACuerpo`, de ida y vuelta sin pérdida para h2, h3 y listas, con pruebas). Todo pasa por
  `sanearHtmlNota`. Si una nota existente tiene formato que el texto no conserva (negrita, enlaces,
  imágenes…), **no se borra en silencio**: el editor avisa qué se perdería, si el texto no se toca se
  conserva el HTML original tal cual, y si se modifica pide confirmación («Sí, guardar sin formato»;
  el servidor exige `aceptaPerdida`).
- **Validación:** `validarNota` / `faltantesParaPublicar` (`packages/validacion/src/notas.ts`) son las
  mismas reglas en el cliente y en el servidor: el borrador exige el título; publicar exige todo
  (bajada, tema, cuerpo, fuente, enlace, orden si es destacada, texto alternativo si hay imagen…). El
  servidor además revalida al publicar desde el listado.
- **Imagen (JPG o PNG, mínimo 1200 px de ancho, hasta 5 MB):** Vercel limita el cuerpo de una request
  a 4,5 MB, así que **el archivo no pasa por una server action**. Flujo: (1) `pedirSubidaImagen`
  devuelve una URL de subida firmada a `notas-originales` (bucket **privado** temporal, solo
  JPG/PNG, 5 MiB, en la carpeta del propio usuario); (2) el navegador sube directo a Storage;
  (3) `procesarImagenSubida` descarga el original, verifica el **tipo real por los bytes** y las
  medidas con sharp (aplicando la orientación EXIF), lo recodifica a **WebP sin metadatos** (máximo
  2400 px), lo guarda en el bucket público `notas` con un nombre al azar y **borra el original**
  (siempre, también si falla). Un contador (`bo_imagen_usuario`, 40 por hora) limita los pedidos.
  Antes de guardar, la URL tiene que pasar `imagenPermitida` (la misma función que usa apps/web, ahora
  en `packages/validacion/src/imagen-url.ts`; `apps/web/lib/imagenes.ts` la reexporta) y ser un archivo
  generado por el BackOffice o la imagen que la nota ya tenía (las de `ejemplos/` no se pueden elegir
  ni se borran nunca). Al cambiar o eliminar una nota se borra la imagen anterior solo si ninguna otra
  nota la usa. Limitación conocida: una imagen subida y abandonada cerrando la pestaña queda huérfana
  en `notas` (el original sí se limpia: se borran los de más de 1 hora en cada pedido).
- **CSP del admin:** `lib/seguridad.ts` agrega **solo el origen de Supabase** a `img-src` (miniatura) y
  `connect-src` (subida firmada), a partir de `NEXT_PUBLIC_SUPABASE_URL`; nada más cambia.
- **Caché entre proyectos:** `admin` y `web` son proyectos separados de Vercel, y `updateTag` en admin
  no invalida la web. `apps/web/app/api/v1/revalidar/route.ts` (POST) invalida **solo** las etiquetas
  `notas-publicas`, `configuracion-publica` (T109) y `avisos-publicos` (T76) (`expire: 0`), autenticado con `Authorization: Bearer <REVALIDAR_SECRETO>` con
  comparación en tiempo constante (se comparan hashes SHA-256); sin secreto (o de menos de 16
  caracteres) rechaza todo con 401, no hay modo abierto, y no lee ningún dato del pedido. `admin`
  lo llama (`lib/notas/revalidar.ts`, timeout de 5 s, solo `https` o `localhost`, nunca lanza) después
  de cada cambio; **si el aviso falla, la nota se guarda igual**, el editor lo informa y el sitio la
  toma solo al vencer su caché (5 minutos).
- **Auditoría:** `nota_crear`, `nota_editar` (con la lista de campos cambiados), `nota_publicar`,
  `nota_despublicar` y `nota_eliminar` en la tabla `auditoria` existente: actor, rol, antes y después
  (resumen sin el cuerpo). **Sin IP ni user agent.**
- **Variables nuevas (sin valores):** `REVALIDAR_SECRETO` en **ambos** proyectos de Vercel (`web` y
  `admin`, el mismo valor, mínimo 16 caracteres, recomendado 32 o más al azar, como "sensitive");
  `WEB_URL` solo en `admin` (origen público del sitio: `https://vacamuerta.co` en producción, el de
  staging en Preview). `NEXT_PUBLIC_SUPABASE_URL` ya existe y ahora además fija el origen permitido en
  la CSP. Los buckets los crea la migración.
- **Pasos manuales:** aplicar la migración (staging y luego producción), cargar las dos variables en
  Vercel y volver a desplegar `web` y `admin`. En el CI el job «e2e» genera `REVALIDAR_SECRETO` y
  `WEB_URL=http://localhost:3000` para cada corrida.
- **Textos «Propio» (el diseño no los trae; marcados así en `packages/validacion/src/mensajes.ts`,
  para revisar):** «No pudimos completar la acción», su texto, «Guardamos la nota como programada para
  el {fecha}…», el aviso de que el sitio tarda hasta 5 minutos en mostrar el cambio, el aviso de que un
  borrador no ocupa lugar en la Home, «Se publica sola», el límite de subidas de imagen, los errores
  de imagen (tipo, peso, ancho, error, «Subiendo la imagen…»), la advertencia y confirmación de formato
  perdido, las frases de la ayuda de orden cuando se corren varias notas o se quita una, «La nota ya
  no existe», «Elegí una sección en el menú.» (la portada `/bo`) y «SuperAdmin» como rótulo del rol.
- **Desvíos del diseño (declarados):** el menú tiene solo los ítems que existen; el bloque de usuario
  muestra el email real, el rol y **«Cambiar contraseña»** (que ya existía y se mantuvo); el Tema se
  rotula «Vivienda» (como el diseño) aunque la sección del sitio se llame «Inmuebles»; «Anterior» /
  «Siguiente» se ven al 50 % cuando no hay más; el `accept` del selector de archivos es JPG/PNG; la
  miniatura de la imagen es la imagen real (el diseño usa un degradé de ejemplo).
- **Pruebas:** unitarias en `packages/validacion` (cuerpo, notas, imagen-url), `apps/web`
  (`revalidar.test.ts`: sin secreto, secreto corto, incorrecto, correcto, solo POST) y `apps/admin`
  (`notas-acciones` —cada action corta sin acceso antes de usar la base, validación en el servidor,
  borrador que no destaca, imagen ajena, formato—, `notas-lib` —tipo real, ancho, EXIF, WebP sin
  metadatos, cursor, aviso al sitio que nunca lanza—, `notas-vistas`, CSP). E2E en
  `apps/admin/e2e/notas.spec.ts` (acceso, borrador, publicar con validación del servidor, slug fijo,
  despublicar, orden en la Home, fecha futura, imagen por URL firmada, imagen chica, eliminar, auditoría
  y el aviso al sitio con y sin secreto). La comparación de píxeles (1440 y 390 px) de las once
  pantallas dio de 11 a 658 px distintos de más de un millón (0,003 a 0,046 %): solo bordes de
  glifos; las alturas coinciden.

## Vencimiento del aviso Simple editable (VM1-T109, apps/admin › Configuración)

Decisión del fundador (13/12/2026): reemplaza «el Simple no vence por ahora» (F-05, 04/12). El aviso
Simple vence a los **180 días** desde su publicación (valor por defecto) y el SuperAdmin cambia esa cantidad
desde **BackOffice › Configuración**, sin tocar código ni hacer deploy. Destacado y Premium siguen en 30 días y
quedan fuera de esta variable (precios aprobados: $18.000 y $45.000; no cambiaron).

- **Variable reutilizada, no creada.** Es `public.configuracion.simple_duracion_dias` (la tarea la nombraba
  `simple_dias_vigencia`; es la misma). La migración `20261216120000_simple_vigencia_configuracion.sql` le pone
  valor inicial **180**, la hace obligatoria (`not null`) y la limita a **1–365** con la restricción
  `configuracion_simple_duracion_dias_rango`. `tipo_aviso.duracion_config` sigue diciendo qué columna usa cada
  tipo; el trigger de `aviso` ya calculaba `vence_en = publicado_en + días` al publicar o republicar, así que los
  avisos nuevos toman el valor vigente sin cambios de código. La foto del tipo (`tipo_snapshot.duracion_dias`)
  guarda los días con que se publicó.
- **Escritura solo por funciones SQL** (`security definer`, `search_path` vacío, solo `service_role`; anon y
  authenticated no escriben `configuracion`: RLS con política solo de lectura):
  `bo_vigencia_simple(actor)` (valor, rango, último cambio auditado y cuántos Simple siguen la duración),
  `bo_vista_previa_vigencia_simple(actor, días)` (solo lectura) y `bo_cambiar_vigencia_simple(actor, días)`
  (valida, cambia, recalcula y audita en una transacción; mismo valor = no hace nada ni audita). Las tres exigen un
  **SuperAdmin activo** (`privado.exigir_superadmin`, error `config_sin_permiso`/42501) y validan el rango otra
  vez (`config_fuera_de_rango`/22023): el cliente nunca decide.
- **Auditoría** en `public.auditoria` (`accion = 'config_simple_dias'`, `entidad = 'configuracion'`,
  `entidad_id = 'simple_duracion_dias'`): `actor_id`, `actor_rol`, `ocurrido_en`, `antes` y `despues`
  (`{"simple_duracion_dias": n}`) y en `meta` cuántos avisos se recalcularon y cuántos pasaron a vencer. Sin IP ni
  user agent (la tabla no tiene esas columnas).
- **Recálculo de los Simple ya publicados** (lo pide la tarea, 13/12/2026): al cambiar el
  valor, los avisos `activa` o `pausada` cuyo tipo usa `simple_duracion_dias` pasan a vencer `días` después de **su**
  fecha de publicación o, si se renovó, de **su última renovación** (`coalesce(renovado_en, publicado_en)`). Vive en
  UNA sola función, `privado.recalcular_vencimiento_simple(días, aplicar)`, con la fórmula en
  `privado.simple_vence_en(desde, días)`; para cambiar la regla se toca solo ahí. Si la nueva fecha ya pasó,
  el aviso queda `activa` con `vence_en` vencido hasta la próxima corrida de `privado.vencer_avisos()` (pg_cron,
  minuto 7 de cada hora), que lo pasa a `vencida`. Para que `vence_en` se pueda mover, el trigger
  `privado.aviso_antes_de_escribir` acepta el cambio **solo** del sistema dentro de esa función (variable de
  transacción `vm.recalculo_vencimiento`); ni el anunciante ni la moderación pueden tocarlo a mano.
  La migración corre este recálculo una vez con 180 (hasta hoy el Simple no tenía fecha de vencimiento).
  El recálculo y la marca «ya avisamos» los hace el sistema y el trigger del aviso, en ese caso, deja pasar solo esas dos fechas (no vuelve a validar el contenido: un aviso viejo incompleto no frena el cambio de vigencia).
  Los Destacado/Premium, los vencidos y los eliminados no se tocan. Con `p_aplicar = false` solo cuenta: es la
  **vista previa** que la pantalla muestra antes de confirmar («N avisos cambian de fecha, M pasarían a vencido»).
- **Renovar el Simple (gratis).** Decisión del 20/12/2026: en los **7 días previos** al vencimiento, el anunciante
  ve «Renovar» en Mis avisos (texto propio, con el estilo de «Renovar destaque» del diseño) y los días vuelven a
  contar **desde hoy**. El cliente solo «pide» la renovación escribiendo `aviso.renovado_en` (única columna nueva
  con `grant update` a `authenticated`); el trigger decide: si no es el anunciante (RLS: solo el dueño) o
  el aviso no es renovable (activo, Simple, vence dentro de `public.simple_dias_aviso_previo()` = 7 días y todavía
  no venció; la regla va dentro del trigger porque corre con los permisos del anunciante, que no llega al esquema
  `privado`) rechaza con `aviso_renovacion_no_disponible`; si se puede, ignora el valor del cliente
  y pone `renovado_en = now()`, `vence_en = now() + días vigentes` y limpia `vencimiento_avisado_en`. Republicar
  borra `renovado_en` (cuenta la publicación nueva). La server action `renovar` (`app/cuenta/(panel)/avisos/acciones.ts`)
  revisa lo mismo con `renovacionDisponible` (`packages/reglas`, genérica: solo «sin pago»), aplica la ráfaga y
  filtra por id, dueño y estado. El 7 está también en `VIGENCIA_SIMPLE.avisoPrevioDias` (`packages/validacion`)
  solo para mostrar el botón: manda la base.
- **Email antes del vencimiento (D-11: pgmq → Brevo).** La base decide a quién y nunca dos veces; la app solo envía.
  `privado.encolar_simple_por_vencer()` (pg_cron `encolar-emails-por-vencer`, minuto 37 de cada hora, actor
  sistema) toma los Simple activos que vencen dentro de 7 días y sin `vencimiento_avisado_en`, los marca y deja
  en la cola pgmq **`emails`** un mensaje mínimo `{tipo: "simple_por_vencer", aviso_id, vence_en}` (nada
  personal en la cola; sus tablas `pgmq.q_emails`/`a_emails` con RLS y sin acceso desde la API). La ruta
  **`GET /api/v1/emails/enviar`** de `apps/web` (cron de Vercel en `apps/web/vercel.json`, todos los días 11:41
  UTC = 08:41 en Argentina; `Authorization: Bearer CRON_SECRET`, comparado en tiempo constante) lee de a 50 con
  `public.email_cola_leer()` (hasta 250 por corrida: el plan gratis de Brevo da 300 por día), que devuelve el
  email de la cuenta y los datos del aviso **solo si el mensaje sigue correspondiendo** (activo, mismo
  `vence_en`, sin vencer); si se renovó, pausó o venció, `datos` llega nulo y se descarta. Envía con la API de
  Brevo (`lib/emails/brevo.ts`, `BREVO_API_KEY`) la plantilla `lib/emails/simplePorVencer.ts` (estructura de
  `EmailDestaquePorVencer.dc.html`, textos «Propio» `emailSimple*`, todo escapado, enlace
  `/cuenta/avisos?aviso=<id>` con el origen de `NEXT_PUBLIC_SITE_URL`). Enviado → `email_cola_borrar`; error
  definitivo (4xx) o 5 intentos → `email_cola_archivar` (queda en `pgmq.a_emails`); transitorio (429, 5xx, red,
  401/403) → queda en la cola y la corrida se corta. Los logs solo llevan cantidades. Sin `BREVO_API_KEY` la
  ruta no lee la cola (503). **Staging**: es un Preview de Vercel y ahí los cron de Vercel no corren; el envío
  se prueba llamando la ruta a mano con el secreto (`docs/entornos.md`). Las tres funciones `email_cola_*` son
  `security definer` y solo las ejecuta `service_role`.
- **Textos del Simple en el sitio.** Ninguna pantalla dice «no vence»: Publicar, Tipo, Revisar, Publicado y Mis
  avisos muestran los días con `diasDelSimple(catálogo)` (`lib/avisos/catalogo.ts`, lee `configuracion` con el
  catálogo); Preguntas frecuentes y Cómo funciona con `leerDiasSimple()` (`lib/avisos/vigencia.ts`,
  `unstable_cache` 1 h con la etiqueta `configuracion-publica`). Al guardar un cambio, el BackOffice llama a
  `/api/v1/revalidar` (`REVALIDAR_SECRETO`), que ahora también invalida esa etiqueta.
- **Pantalla** `/bo/configuracion` (`app/bo/(panel)/configuracion`, `app/_vistas/configuracion`). La página y las dos
  server actions (`app/_acciones/configuracion.ts`: `vistaPreviaVigencia`, `guardarVigencia`) empiezan con
  `exigirBackoffice()` y vuelven a validar con `validarVigenciaSimple` (`packages/validacion`, mismo rango que la
  base). «Guardar cambios» abre un **panel lateral** (480 px, sin modales; Escape y el scrim lo cierran y devuelven el
  foco al botón) que pide la vista previa al servidor y recién ahí deja «Confirmar cambio». Estados: cargando
  (`loading.tsx`), error de carga (`error.tsx`), validación por campo con `aria-invalid`/`aria-describedby`,
  error de servidor con «Reintentar» y éxito con `role="status"`. Menú: «Sistema › Configuración».
  Del diseño de BOConfiguracion se construye solo la tarjeta **«Duración de los avisos»** con el Simple (obligatorio, ya
  no «opcional»); Destacado, Premium, Moderación, Publicidad y Precios no tienen datos en la base todavía y quedan
  fuera (no se construyen fases futuras). Los textos que el diseño no trae están marcados «Propio» en
  `packages/validacion/src/mensajes.ts` (claves `config*`).
- **Pruebas.** pgTAP `supabase/tests/database/14_simple_vigencia.test.sql` (RLS y permisos, mínimo y máximo, quién puede,
  recálculo desde publicación o renovación, vista previa, auditoría, trigger, renovación y sus rechazos, y la cola
  pgmq del email: qué se encola, sin datos personales, oculto mientras se envía, descarte si se renovó, archivo);
  `08_avisos.test.sql` se adaptó al 180 inicial. Unitarias: `packages/reglas` (vencimiento y `renovacionDisponible`),
  `packages/validacion` (rango, `msgCon`, ningún texto del Simple dice «no vence»), `apps/admin/pruebas/configuracion-*`
  (acciones con mocks, vista y aviso al sitio), `apps/web/pruebas/emails.test.ts` (plantilla, cliente de Brevo y
  ruta de envío), `vigencia-simple.test.ts` (pantallas con los días configurados y «Renovar») y
  `publicar-empleos.test.ts` (acción `renovar`). E2E `apps/admin/e2e/configuracion.spec.ts` (SuperAdmin cambia el
  valor y queda auditado; sin sesión, sin rol y moderador no acceden) y `apps/web/e2e/publicar-empleos.spec.ts`
  (los días en Revisar y Publicado, «Renovar» a 3 días de vencer y la base rechazando una segunda renovación).
- **Tipos.** `packages/db/src/types.generated.ts`: se reordenaron las funciones `bo_*` como las genera Supabase (el
  pendiente del PR #24) y se agregó **a mano** el delta de esta migración (columnas `vencimiento_avisado_en` y
  `renovado_en`, `simple_duracion_dias` no nulo y las funciones `bo_*` y `email_cola_*`) porque la migración
  todavía no está aplicada en staging. Al aplicarla, regenerar con `pnpm db:types`: tiene que dar el mismo archivo.

## Consultas y postulaciones (VM1-T61 y VM1-T62, apps/web)

Que cada consulta y cada postulación llegue al anunciante **sin exponer su correo ni su teléfono**, y que quien
contacta reciba confirmación. Una postulación cuenta como contacto (DA-24). La bandeja **Interesados** y la descarga
del CV son de T63 (sección «Interesados y descarga de CV» más abajo). **Fuera de estos PR**: las notificaciones en el
sitio y el recordatorio de 48 h; el botón de WhatsApp, el límite de contactos por tipo de aviso y la medición (T64);
el borrado y la exportación (T65).

**Base** (`supabase/migrations/20261217120000_contactos_y_postulaciones.sql`, pruebas
`supabase/tests/database/15_contactos_y_postulaciones.test.sql`):

- `public.contacto`: `id`, `aviso_id`, `anunciante_id` (dueño del aviso al momento del contacto: lo copia la
  función; sirve para la RLS y para la bandeja sin unir con `aviso`), `medio` (`formulario` | `postulacion`),
  `nombre`, `email` (siempre en minúsculas), `telefono`, `mensaje`, `huella_mensaje`, `estado`
  (`nuevo`/`respondido`/`archivado`; lo cambia T63), `cv_ruta`/`cv_nombre`/`cv_bytes` y **`creado_en`**, el campo
  de retención de DA-14 (24 meses; el borrado es T65, no está implementado). Índices: único
  `(aviso_id, email)` para las postulaciones («una persona = un correo por aviso»), único
  `(aviso_id, email, huella_mensaje)` para las consultas (no se guarda dos veces el mismo envío, D-12),
  `(anunciante_id, creado_en desc, id desc)` para la bandeja con paginación por cursor, `(aviso_id)` y `(creado_en)`.
  Pensada para particionar por `creado_en` cuando haga falta: ninguna otra tabla la referencia con clave foránea
  salvo `contacto_respuesta`, que se mueve con ella.
- `public.contacto_respuesta`: una fila por pregunta del anunciante (`contacto_id`, `orden`, `pregunta_id`,
  `pregunta` —el texto, por si después cambia— y `respuesta` **booleana**).
- **RLS en las dos.** `anon` no lee nada. `authenticated` solo `select` de los contactos de **sus** avisos
  (`anunciante_id = auth.uid()`), con permiso por columna que **excluye `cv_ruta` y `huella_mensaje`**. Nadie
  escribe por la API: el alta es `public.contacto_crear(...)`, `SECURITY DEFINER`, `search_path` vacío, solo
  `service_role`. El cliente no decide estados: la función exige que el aviso esté `activa` y vigente, que el medio
  corresponda a la sección (Empleos = `postulacion`, el resto = `formulario`), que el aviso no redirija a la web de la
  empresa, que haya CV si y solo si el aviso lo pide, que la ruta del CV sea de ese aviso y que las respuestas sean
  **exactamente** las preguntas del aviso (ninguna de más, repetida o de otro aviso). Resultados: `ok`, `duplicado`,
  `aviso_no_activo`, `medio_invalido`, `redireccion`, `cv_requerido`, `cv_no_pedido`, `respuestas`, `datos`. Además
  devuelve `confirmacion` (boolean): si le sale a la persona el email de confirmación (ver «Topes diarios»).
- `public.contacto_cv_ruta(contacto)`: devuelve la ruta del CV **solo si el contacto es de un aviso de quien tiene la
  sesión** (la usa 5B para la descarga). Anon no puede ejecutarla.
- **Bucket `cv`** (Storage): **privado**, 5 MiB, solo PDF/DOC/DOCX, **sin ninguna política** en `storage.objects`: ni
  anon ni authenticated leen, listan ni escriben; solo el servidor (service role).
- Los emails se encolan en la misma transacción en la cola pgmq `emails` con el mensaje mínimo
  `{tipo, contacto_id}`: **sin datos personales**. `email_cola_leer` arma el destinatario y los datos al leer. El del
  anunciante (`contacto_nuevo`) siempre se encola; el de confirmación (`contacto_confirmacion`) solo si el día no llegó
  al tope, y `email_cola_leer` **no entrega el nombre** de quien contactó en ese tipo (solo correo, título, código,
  medio y datos de la ficha).

**Flujo de una consulta o postulación** (`apps/web/app/(sitio)/_contactos/acciones.ts`, `"use server"`):

1. `enviarAlAnunciante(estado, formData)` es **una sola acción**: lee el aviso con el cliente anónimo
   (`aviso_publico`, sin contacto; sin caché) y **la sección del aviso, un dato, decide el medio**
   (`medioDeSeccion`, `packages/validacion/src/contactos.ts`; no hay `if (seccion === …)` repartidos).
2. Valida con los **mismos esquemas que el cliente** (`esquemaConsulta` / `esquemaPostulacion`, `validarRespuestas`).
3. **reCAPTCHA v3** verificado en el servidor (`lib/contactos/recaptcha.ts`): éxito, acción esperada y puntaje ≥ 0,5; no
   se manda la IP a Google. Falla cerrado.
4. **Límites** con el limitador existente (clave HMAC, falla cerrado; ver `lib/cuenta/limitador.ts`):
   `contacto_enviar_ip` (10/h), `contacto_enviar_email` (5/h), los **topes diarios** (abajo), `cv_subida_ip` (10/h),
   `cv_subida_email` (5/h) y `cv_token_uso` (1 por permiso de subida). **No se registra IP ni user agent** en ningún
   lado (ni logs ni tablas).
5. CV (si el aviso lo pide) → `contacto_crear` → si algo falla después de mover el CV, se borra el CV.
6. Con el contacto guardado, `after()` vacía la cola con `procesarCola` (`lib/emails/cola.ts`) **sin esperar al cron
   diario** de Hobby: si Brevo falla, el mensaje queda en la cola y lo manda el cron. Lo mismo hace
   `GET /api/v1/emails/enviar`, que ahora solo autentica (`lib/cron.ts`) y llama a `procesarCola`.

**Topes diarios** (seguridad, PR 5A). Además de los límites por hora, ventana de 24 h con el mismo limitador (clave
HMAC de la IP o del correo: nada en claro). **Los números viven en un solo lugar**: `TOPES_DIARIOS_CONTACTO` en
`apps/web/lib/contactos/topes.ts` (`ventana` 24 h, `porIp` 20, `porEmail` 10, `confirmaciones` 100).
- **20 envíos por día por IP** (`contacto_enviar_ip_dia`) y **10 por día por correo** de quien contacta
  (`contacto_enviar_email_dia`): al pasarse, el envío se rechaza («Hiciste muchos intentos…») y no se guarda nada.
- **100 confirmaciones por día en total**. Lo decide la base, de forma atómica: la acción le pasa el tope y la ventana
  a `contacto_crear` (`p_tope_confirmaciones`, `p_ventana_confirmaciones`), que dentro de la misma transacción del alta
  consume el contador global `contacto_confirmacion_dia` (clave fija `contacto-confirmacion-global`, sin datos de
  nadie). Con el tope alcanzado **el contacto se guarda y el anunciante recibe su email igual**: solo se omite la
  confirmación. Sin tope definido (`null` o menor que 1) no sale ninguna confirmación (falla cerrado). Un repetido no
  gasta lugar del tope.
- **La pantalla no promete un email que no sale**: la acción devuelve `confirmacion` y, en la postulación, con
  `confirmacion: false` el éxito muestra `postularEnviadaTextoSinEmail` en vez de `postularEnviadaTexto` (que dice «te
  mandamos una confirmación por email»). El éxito de la consulta nunca prometió el email.

**Un repetido responde igual que un éxito** (seguridad, PR 5A). Una postulación o consulta que ya existe devuelve
`{estado: "enviado"}` —**la misma pantalla y el mismo texto** que un envío nuevo—, sin guardar ni mandar nada, para que
nadie pueda averiguar si un correo ya contactó un aviso. El estado `duplicado` ya no existe en la acción ni en la
interfaz. Para que tampoco lo delate: el flag `confirmacion` del repetido es el que habría tenido un alta en ese
momento (se lee sin consumir el tope) y el CV recién movido se borra con `after()`, después de responder. «Ya te
postulaste a este empleo.» ahora lo dice **solo el propio navegador**, que recuerda en `localStorage` que ya envió
(sin datos personales); lo que responde el servidor nunca lo dice.

**Emails** (`lib/emails/contactos.ts`): al anunciante, «Nuevo interesado» con la estructura de
`EmailNuevoInteresado` (Aviso, Publicación, Medio, CV «Adjunto en tu panel», «Preguntas de filtro», «Mensaje de
{nombre}»); **Reply-To = correo de quien contactó** (`replyTo` de Brevo, sin saltos de línea). Todo lo que viene de
una persona va escapado. A quien contactó, «Tu mensaje fue enviado» con el título y, en Empleos, un enlace a la ficha. **Esa confirmación no
lleva el nombre que escribió la persona**: ni en el HTML, ni en el texto plano, ni como nombre del destinatario en
Brevo (`DatosConfirmacion` ni siquiera tiene el campo; `armarEmail` ignora `nombre` aunque llegara). Usa siempre el
saludo sin nombre (`emailConfirmacionCuerpo`). El email al anunciante no cambia.
- **Botón «Ver interesado» (T63).** Era «Responder» (un `mailto:`) hasta que existió la bandeja. Ahora vuelve al texto
  del diseño y lleva a `/cuenta/interesados?ver=<contactoId>`, que abre el detalle de ese contacto. Es **un solo punto
  de cambio**: `ACCION_PRINCIPAL_INTERESADO` en `lib/emails/contactos.ts`. El `mailto:` con asunto «Re: {título}» sigue
  existiendo (`mailtoResponder`), pero ahora lo usa el panel de detalle («Responder por email»). Sin id válido el
  botón lleva a la bandeja sin parámetros. El texto del botón sale de `mensajes.ts` (`emailInteresadoBoton`, fuente
  «Diseño EmailNuevoInteresado»).
- Se agregaron al email las filas **Email y Teléfono** del interesado porque PRD §13.2 (prioridad sobre el diseño) dice
  que el aviso al anunciante lleva nombre, correo, teléfono, mensaje, respuestas y CV.
- El «CV: Adjunto en tu panel» se abre desde el detalle del interesado (T63).

**CV** (`lib/contactos/cv.ts`). Vercel limita el cuerpo de una request a 4,5 MB y el CV puede pesar 5 MB, así que el
archivo **no pasa por una server action**: lo sube el navegador, directo al Storage, con un permiso del servidor.
1. `pedirSubidaCv` (server action) entrega la URL de subida **solo después de reCAPTCHA y límites**, y solo si el nombre
   y el peso declarados son admisibles (PDF/DOC/DOCX, ≤ 5 MB). La URL apunta a `pendientes/<uuid>.<ext>` del bucket
   privado y va con un **token firmado** (HMAC, 15 minutos) con aviso, ruta, tipo y peso declarados.
2. El navegador hace `PUT` del archivo a esa URL. (La URL firmada de Supabase dura 2 horas y no se puede acortar: el
   vencimiento real lo pone el token de 15 minutos.)
3. Al enviar, `reclamarCv`: el token es **de un solo uso** (limitador `cv_token_uso`); baja el objeto, controla el
   **peso real** (igual al declarado y ≤ 5 MB) y el **tipo real por la firma del archivo** (PDF `%PDF-`; DOCX = ZIP con
   `[Content_Types].xml` y `word/document.xml`; DOC = OLE2 con `WordDocument`; no alcanza la extensión ni el MIME), lo
   guarda en `<aviso>/<32 hex al azar>.<tipo real>` y **borra siempre el pendiente**. Nunca se ejecuta ni se renderiza
   el contenido; el nombre visible se sanea. Si no pasa, se muestra el error y **no hay contacto**.
4. **Limpieza**: `GET /api/v1/cv/limpiar` (cron de Vercel diario, `17 6 * * *`, `CRON_SECRET`) borra lo de
   `pendientes/` con más de 24 horas que nadie reclamó (pestaña cerrada, abandono).
5. **Descarga** (la usa 5B): `contacto_cv_ruta` + `urlDescargaCv`, **URL firmada de 60 segundos**, solo del dueño del aviso.

**Formulario** (`app/(sitio)/_contactos/`): `FormularioAviso` es **un único componente** para la consulta (chips y
textos por sección en `CONSULTA_POR_SECCION`) y la postulación (preguntas y CV según los datos del aviso). Está cableado
en la **ficha de Empleos**; Inmuebles, Vehículos y Servicios no tienen ficha todavía: cuando existan, solo montan
`FormularioAviso` con su sección. Sin modales: en Empleos «Postularme» (cabecera, tarjeta lateral y barra del celular)
es un enlace a `#postular` y el formulario se abre en una sección de la columna principal (también al cargar la página
con `#postular`). La tarjeta lateral dice «Completá el formulario de postulación.» y, cuando la postulación se envió
en este navegador, «Ya te postulaste a este empleo.» (el navegador recuerda solo que ese aviso ya se postuló, sin
ningún dato personal). Si el aviso redirige a la web de la empresa, queda como antes. «Guardar» sigue
deshabilitado. Estados: inicial, cargando («Subiendo tu CV…»/«Enviando…», `aria-busy`), error de validación por campo
(`aria-invalid`, `aria-describedby`, foco al primer error, resumen en región `aria-live`), error del servidor, éxito
(`role="status"`, foco al título) y aviso no activo.
- `ficha-aviso` ahora se cachea como `ficha-aviso-v2` (suma `pedir_cv` y el id de cada pregunta).
- **CSP**: `politicaContenido` acepta `recaptcha` (script, marco, imágenes y conexión de `google.com`/`gstatic.com`); el
  script sigue exigiendo nonce. Los tokens de reCAPTCHA se piden por acción (`enviar_contacto`, `cv_subida`).
- **reCAPTCHA y claves de prueba.** `RECAPTCHA_SITE_KEY` / `RECAPTCHA_SECRET_KEY`. En local y Preview, sin variables, se
  usan las claves de prueba públicas de Google; como esas claves son de v2 y aprueban todo, el navegador no carga el
  script y manda un token fijo que el servidor acepta **solo fuera de producción**. En producción (`VERCEL_ENV=production`)
  sin claves reales —o con las de prueba— no se atiende ningún envío (falla cerrado).

**Preguntas del anunciante: Sí/No (decisión del fundador).** PRD §5.4.1 dice «texto por pregunta»; el diseño de
Publicar empleo ya publica preguntas que se contestan **Sí o No**. Se sigue el diseño: cada pregunta (`aviso_pregunta`,
hasta 5) es obligatoria con dos opciones, se guarda como **booleano** atado a la pregunta (`contacto_respuesta`) y el
texto libre queda solo en «Mensaje». El servidor valida que estén todas las preguntas del aviso, sin extras ni
repetidas. El PRD no se editó: ésta es la diferencia a tener en cuenta hasta que el fundador lo ajuste.

**Tipos.** `packages/db/src/types.generated.ts`: se agregaron **a mano** `contacto`, `contacto_respuesta` y las funciones
`contacto_crear` (con `p_tope_confirmaciones`, `p_ventana_confirmaciones` y la columna `confirmacion` del resultado) y
`contacto_cv_ruta`, porque la migración todavía no está aplicada en staging. Al aplicarla, regenerar
con `pnpm db:types`: tiene que dar el mismo archivo (salvo el orden que fije el generador).

**Pruebas.** pgTAP `15_contactos_y_postulaciones.test.sql` (RLS e IDOR entre anunciantes, unicidad de la postulación,
bucket privado y CV invisible sin URL firmada, aviso no activo, cola sin datos personales; confirmación sin nombre y
tope diario de confirmaciones: se guarda igual, no se encola la confirmación, el repetido no gasta lugar y la
ventana vencida reabre el cupo). Unitarias:
`packages/validacion` (`cv.test.ts`, `contactos.test.ts`, textos) y `apps/web/pruebas/contactos-*.test.ts` (acción,
reCAPTCHA, flujo del CV con extensión falsa, más de 5 MB, token reutilizado o vencido, limpieza, emails y cola, CSP;
`contactos-topes.test.ts` para los topes diarios; confirmación sin nombre en HTML, texto y Brevo; repetido idéntico al
éxito).
E2E `apps/web/e2e/postulacion-empleos.spec.ts` (escritorio y celular: postulación con CV y respuestas, repetido con la
misma pantalla y el mismo texto que el éxito y sin segundo contacto, email ni CV guardado,
errores, CV falso o pesado, aviso pausado, y que ni el HTML ni la API pública traigan el correo o el teléfono del
anunciante).

## Interesados y descarga de CV (VM1-T63, apps/web)

La bandeja `/cuenta/interesados` (PRD §7.7, `Interesados.dc.html`): los contactos de los avisos de quien tiene la
sesión, con filtros, búsqueda, paginación por cursor, detalle, estados y descarga del CV. **APP** (la landing no se toca).
**Fuera de este PR**: notificaciones en el sitio, recordatorio de 48 h, WhatsApp/medición (T64) y borrado/exportación (T65).

**Base** (`supabase/migrations/20261218120000_interesados.sql`, pruebas `supabase/tests/database/16_interesados.test.sql`).
**La migración no se aplica desde el PR**: se aplica primero en staging y después en producción, y se corre `pnpm db:types`.
- Vista `public.interesado` (`security_invoker = true`): une `contacto` con `aviso` y expone lo que la bandeja necesita
  (`tiene_cv`, `cv_nombre`, `aviso_codigo`, `aviso_titulo`, `seccion_id`…) **sin** `cv_ruta`, `huella_mensaje` ni
  `anunciante_id`. Oculta los contactos de avisos eliminados. Solo `select` a `authenticated`; la RLS de `contacto`
  (`contacto_select_dueno`) decide qué filas ve cada persona.
- `interesados_buscar(...)` (SECURITY INVOKER, `search_path ''`): filtra por sección, aviso, estado y texto (nombre o
  mensaje, sin tildes ni mayúsculas, `%` y `_` literales), orden `creado_en desc, id desc` y cursor `(creado_en, id)`.
  Tope de 51 filas por llamada. `interesados_contar(...)` cuenta con los mismos filtros.
- `contacto_cambiar_estado(id, estado)` (SECURITY DEFINER, `search_path ''`): **valida en la base** que el contacto sea
  del anunciante (`anunciante_id = auth.uid()`) y que el aviso no esté eliminado; devuelve el estado nuevo o `null`
  (inválido, ajeno o inexistente: el mismo `null`, sin distinguir). `authenticated` **no tiene UPDATE** sobre `contacto`.
- Índice parcial `contacto_nuevo_idx` para el contador del menú.
- Descarga del CV: `contacto_cv_ruta` (5A) solo devuelve la ruta al dueño; la ruta no sale al navegador.

**App.**
- `lib/contactos/interesados-filtros.ts` (puro: filtros desde la URL, cursor codificado en base64url con el
  `creado_en` tal cual lo da la base —conserva microsegundos— y validado, enlaces, iniciales, fechas en hora argentina).
  `lib/contactos/interesados.ts` (lecturas con la sesión de la persona, nunca con la clave de servicio) y
  `interesados-vista.ts` (lo que viaja al navegador: ni ruta del CV ni nada que no se muestre).
- `/cuenta/interesados` (`(panel)/interesados/page.tsx`): HTML en servidor con esqueleto (`Suspense` por filtros).
  Filtros en la URL (`categoria`, `aviso`, `estado`, `q`); `?ver=<id>` abre el detalle (lo usa el email). «Ver más»
  pide la página siguiente por server action (`masInteresados`) con el cursor. Los estados cambian con la acción
  `cambiarEstadoInteresado` → `contacto_cambiar_estado`, con aviso y «Deshacer».
- Panel de detalle en la capa `superpuesto` de `EstructuraPanel` (no dentro de `<main>`, porque `.vm` tiene
  `container-type` y fijaría el `position: fixed`): 480 px, ancho completo en celular, `role="dialog"`, foco y Escape.
- CV: `GET /cuenta/interesados/<id>/cv` exige sesión, comprueba con la vista (RLS) que el contacto es suyo y tiene CV,
  pide la ruta con `contacto_cv_ruta` y responde **302 a una URL firmada de 60 s** (`urlDescargaCv`), `no-store`. Cualquier
  falla es 404 igual, sin dato de la ruta.
- Menú «Interesados» con contador de **nuevos** (`contextoPanel` → `barra.interesados`), y en el Panel la tarjeta
  «Interesados nuevos» y «Últimos interesados» (4).
- Email al anunciante: «Responder» vuelve a «Ver interesado» (ver arriba).

**Decisiones respecto del diseño** (el PRD §7.7 manda sobre el diseño; para el fundador):
- Filtros: **Categoría, Aviso, Estado y búsqueda** (PRD), en lugar de «Medio» y «Solo sin leer» del diseño. Estados
  Nuevo / Respondido / Archivado (PRD), no «Marcar como leído».
- Textos del vacío y de «sin resultados» según el PRD, partidos en título y cuerpo; el cuerpo de «sin resultados» y los
  avisos de «hecho»/«Deshacer» son **Propio** (`mensajes.ts`).
- **No se construyó** la «Respuesta rápida» con plantillas (la plataforma enviaría email; no está en el PRD §7.7), ni
  «Responder por WhatsApp» (T64), ni la campana de notificaciones. La respuesta es «Responder por email» (`mailto:`).

**Tipos.** `packages/db/src/types.generated.ts`: se agregaron **a mano** la vista `interesado` y las funciones
`contacto_cambiar_estado`, `interesados_buscar` e `interesados_contar`. Al aplicar la migración, correr `pnpm db:types`.

**Pruebas.** pgTAP `16_interesados.test.sql` (56 aserciones: privilegios, IDOR entre anunciantes, orden y desempate del
cursor, filtros, búsqueda sin tildes y comodines literales, cambio de estado solo del dueño, aviso eliminado).
Unitarias en `apps/web/pruebas/interesados-filtros.test.ts` e `interesados-acciones.test.ts` (acciones, lecturas, ruta
del CV) y `contactos-emails.test.ts` (botón «Ver interesado»). E2E `apps/web/e2e/interesados.spec.ts` (bandeja,
«Ver más», filtros, detalle, CV firmado, estados con «Deshacer», `?ver=`, aislamiento y celular). Los pgTAP y los E2E
los corre la CI (job «Migraciones y pruebas pgTAP» y E2E), no se corrieron en local.

## Moderación mínima y «Denunciar» (VM1-T76 y VM1-T82, apps/web y apps/admin)

Quien visita el sitio denuncia un aviso desde el pie de la ficha y el SuperAdmin lo pausa, lo elimina o descarta el
reporte desde el BackOffice. **APP** (la landing no se toca).

**Base** (`supabase/migrations/20261219120000_moderacion_y_denuncias.sql`, pruebas `17_moderacion_y_denuncias.test.sql`).
**La migración no se aplica desde el PR, y va antes que el código**: Mis avisos y el BackOffice leen lo nuevo. Primero
staging, después producción, y después `pnpm db:types` (los tipos se agregaron **a mano**).
- `reporte_aviso`: número `R-0001`, motivo, descripción, email opcional y estado (`abierto`, `pausado`, `resuelto`,
  `descartado`, `repetido`). RLS activa sin políticas y sin permisos para ningún rol de la API, ni `service_role`: se
  escribe y se lee solo por funciones. **Sin IP ni user agent.**
- `reporte_aviso_crear` (solo `service_role`): exige el aviso activo. Un repetido (mismo aviso, con el mismo email o el
  mismo texto, y el anterior todavía abierto) responde `ok` con un número nuevo; queda una fila mínima `repetido`, sin
  texto ni email, que apunta al original. Buscar ese número en Reportes muestra el original.
- `aviso.moderacion_motivo`: lo lee el dueño; `anon`, no. El trigger lo limpia al reactivar.
- Funciones `bo_listar_avisos`, `bo_moderar_aviso`, `bo_listar_reportes`, `bo_descartar_reporte` y
  `bo_contar_reportes_abiertos`. **Se llaman con la sesión de la persona, no con la clave de servicio** (a diferencia de
  Notas y Configuración): cada una exige `mi_rol_bo() = 'superadmin'`, que solo responde con aal2. El actor de
  `auditoria` sale del token. Acciones: `aviso_pausar`, `aviso_reactivar`, `aviso_eliminar`, `reporte_descartar`.
- Pausar o eliminar cierra todos los reportes abiertos del aviso. El motivo es obligatorio (5 a 500 caracteres) en las
  tres acciones y la base rechaza el que incluya el correo de quien denunció.
- **Un aviso pausado por moderación no lo reactiva el anunciante**, tampoco si después vence (ese hueco se cerró en el
  trigger y en `packages/reglas`). El BackOffice no reactiva lo que pausó el propio anunciante.

**Sitio.**
- `app/(sitio)/_denuncias/Denunciar.tsx`: `ProveedorDenuncia`, `PieAviso` y `EnlaceDenunciar`. **No saben nada de la
  sección**: una ficha nueva se envuelve en el proveedor con `{ id, codigo, titulo }`. El panel se monta en `#vm-capa`.
- `_denuncias/acciones.ts`: esquema compartido (`packages/validacion/src/denuncias.ts`) → reCAPTCHA v3 (acción
  `denunciar`) → límites por IP (5 por hora, 15 por día) y por email (5 por hora, 10 por día) → base. Los límites
  fallan cerrados.
- `/denunciar` redirige con **307** a `/preguntas-frecuentes#reportar`. Los enlaces a esa ruta son `<a>` y no `<Link>`:
  la navegación de Next pierde el ancla de una redirección.
- Mis avisos y el Panel muestran que la moderación pausó o eliminó el aviso, con el motivo y sin datos de quien denunció.

**BackOffice.** `/bo/publicaciones` y `/bo/reportes` comparten `app/_vistas/moderacion/ListadoModeracion.tsx` (filtros y
cursor por id en la URL, detalle en panel lateral, confirmación en línea con el motivo). Después de cada cambio,
`revalidarSitio()` invalida `avisos-publicos`; si el sitio no responde, el cambio vale igual y la pantalla avisa que
puede tardar unos minutos. Usa las variables que ya existían (`WEB_URL`, `REVALIDAR_SECRETO`). El menú muestra cuántos
reportes esperan una decisión.

**Decisiones del fundador (30/12/2026).**
- **No hay pausa automática por cantidad de reportes**, así que el sitio no la promete. Los textos del diseño que la
  nombran (formulario, confirmación y Preguntas frecuentes) dicen «Revisamos cada denuncia y, si corresponde, pausamos o
  eliminamos la publicación», y el BackOffice no muestra «2 de 3» ni «Llegó al límite». **Cuando exista la pausa
  automática, estos textos vuelven a los del diseño.**
- El email de quien denuncia es opcional: «Solo lo usamos si necesitamos más datos sobre la denuncia».
- `/denunciar` es temporal: puede tener página propia más adelante.

**Diferencias con el diseño.** Reactivar también pide confirmación (por el motivo). Se suman el estado «Vencida», quién
pausó el aviso, su descripción en el detalle, «Eliminar aviso» en Reportes y los enlaces «Ver aviso» y «Ver en el sitio».
Los motivos de Reportes son los del formulario. No se construyeron «Exportar CSV», los filtros de categoría, tipo y
reportes, «Reabrir», ni el resto del menú.

**Pendiente.** Emails a quien denunció y al anunciante; pausa automática; cuánto tiempo se guardan los reportes (T65).

**Pruebas.** pgTAP `17_moderacion_y_denuncias.test.sql`. Unitarias: `denuncias.test.ts` (validación y web),
`moderacion-acciones.test.ts` y `moderacion-vistas.test.ts` (admin). E2E en escritorio y celular:
`apps/web/e2e/denunciar.spec.ts` y `apps/admin/e2e/moderacion.spec.ts` (que también comprueba que el aviso desaparece
del sitio). Los pgTAP y los E2E los corre la CI.

## Contacto del sitio (VM1-T104, apps/web)

Cada consulta del formulario de `/contacto` se guarda con un número y le llega por email al equipo. **APP** (la landing no
se toca).

**Base** (`supabase/migrations/20261220120000_consultas_sitio.sql`, pruebas `18_consultas_sitio.test.sql`). **La
migración no se aplica desde el PR, y va antes que el código**: sin ella el formulario muestra un error. Primero staging,
después producción, y después `pnpm db:types` (los tipos se agregaron **a mano**).
- `consulta_sitio`: número `C-00001`, nombre, email, motivo (las opciones del selector), código de aviso opcional y
  mensaje. RLS activa sin políticas y sin permisos para ningún rol de la API, ni `service_role`. **Sin IP ni user agent.**
- `consulta_sitio_crear` (solo `service_role`): guarda y, en la misma transacción, deja `{tipo: "consulta_sitio",
  consulta_id}` en la cola `emails` (sin datos personales). `email_cola_leer` arma los datos al enviar.

**Envío** (`app/(sitio)/contacto/acciones.ts`): validación → reCAPTCHA v3 (acción `contacto_sitio`) → límites
`contacto_ip` (5 por hora) y `contacto_email` (3 por hora), que fallan cerrados → base → `after()` vacía la cola.
- Con la consulta guardada la persona ve «enviado» y su número, aunque Brevo falle: el mensaje queda en la cola, lo
  reintenta el cron diario y a los 5 intentos se archiva en `pgmq.a_emails` (la consulta sigue en la tabla).
- El email (`lib/emails/consultaSitio.ts`) va a `EMAIL_CONTACTO` (`lib/contacto/destino.ts`, la misma casilla que muestra
  la página), con **Reply-To de quien consultó**. Todo lo que escribió la persona va escapado.

**Decisiones del fundador.** La casilla es `contacto@vacamuerta.co` y la página no muestra horario ni tiempo de respuesta
(el diseño y el PRD dicen `soporte@` y traen esos datos).

**Pendiente.** Bandeja de consultas en el BackOffice; email de confirmación a quien consulta; cuánto tiempo se guardan las
consultas (T65). Hoy se leen por la casilla (o desde Supabase).

**Pruebas.** pgTAP `18_consultas_sitio.test.sql`; unitarias `contacto.test.ts` y `contacto-email.test.ts`; E2E
`apps/web/e2e/contacto.spec.ts` (escritorio y celular). Los pgTAP y los E2E los corre la CI.

## Repositorio, revisión y CI

Es un monorepo (pnpm + Turborepo): `apps/web`, `apps/admin`, `packages/*`, `supabase/` y `docs/`. Se
mantiene así porque las dos apps comparten validaciones, tipos de base y diseño, y un cambio suele
cruzar varias partes (migración + tipos + pantallas). Cada app es un proyecto de Vercel aparte.

- **`.github/pull_request_template.md`:** recuerda LANDING/APP, migraciones (nunca aplicadas por el PR),
  variables nuevas sin valores, seguridad, diseño, textos «Propio» y `pnpm verificar`.
- **CI (`ci.yml`):** el job `cambios` mira qué archivos cambiaron contra `main`. «Lint, tipos, pruebas y
  build» corre siempre. «Migraciones y pruebas pgTAP» corre si cambió `supabase/`, `packages/db/` o la CI;
  el E2E, si cambió algo de `apps/`, `packages/`, `supabase/`, las dependencias o la CI. En `main` corre
  todo. Un job salteado cuenta como aprobado, así que puede usarse como verificación obligatoria.
- **Una sola persona y todo el código lo escribe Claude Code:** no hay `CODEOWNERS` ni revisiones
  obligatorias (GitHub no deja aprobar el propio PR, así que bloquearían todo). La barrera es la CI
  obligatoria en `main`, no una persona.
- **Pendiente de GitHub (no versionable):** proteger `main` (PR obligatorio, verificaciones requeridas,
  sin force-push, sin exigir aprobaciones) y, en cada proyecto de Vercel, un *Ignored Build Step* para no redesplegar una app
  cuando solo cambió la otra.
