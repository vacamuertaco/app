# PRD · vacamuerta.co

**Producto:** vacamuerta.co, hub de oportunidades de Vaca Muerta (empleo, vivienda y hospedaje, vehículos, proveedores y servicios)
**Versión del documento:** 1.0 (borrador para desarrollo)
**Fecha:** 17 de noviembre de 2026
**Titular legal:** Dibrand LLC · «powered by dibrand.co»
**Audiencia:** equipo de backend, frontend, QA y diseño
**Idioma de la plataforma:** español (Argentina) y, en el sitio público, inglés bajo `/en/`

---

## Índice

- 0. Cómo leer este documento
- 1. Resumen ejecutivo
- 2. Actores, roles y permisos
- 3. Inventario de pantallas
- 4. Navegación e información del sitio
- 5. Sitio público
- 6. Publicar un aviso
- 7. Cuenta del anunciante
- 8. BackOffice (panel de administración)
- 9. Reglas de negocio transversales y máquinas de estado
- 10. Modelo de datos
- 11. API (contratos)
- 12. Validaciones consolidadas
- 13. Notificaciones, correos y contenido editorial
- 14. Requisitos no funcionales
- 15. Integraciones
- 16. Analítica y métricas
- 17. Alcance, fases y fuera de alcance
- 18. Preguntas abiertas (para el equipo)
- Anexo A. Glosario
- Anexo B. Correspondencia con el diseño

---

## 0. Cómo leer este documento

### 0.1 Fuentes usadas
El PRD se construyó leyendo lo diseñado, no una especificación previa. Fuentes:

| Fuente | Qué aporta |
|---|---|
| Lienzo de diseño «Vaca Muerta · Design» (65 pantallas) | Landing, home, listados, fichas, publicación, cuenta del anunciante, BackOffice |
| Design system «vacamuerta.co» | Tokens, componentes, voz de marca |
| Prototipo navegable «Vacamuerta.co» (versión anterior) | Primer modelo de datos, filtros y ficha |
| Documento «Navegación y arquitectura SEO» | Mapa de 68 páginas, URLs, fases, reglas de indexación y de inglés |
| Guía del mapa isométrico y planilla de relevamiento | Fuente de negocios por localidad |
| Product Vision Board y decisiones guardadas del proyecto | Usuarios, monetización, tipos de aviso, prioridades |

### 0.2 Convenciones
- **[DISEÑO]** lo que está explícito en las pantallas o en su lógica de prototipo. Es requisito.
- **[PROPUESTA]** lo que el diseño no define y este PRD propone para poder construir. Requiere confirmación.
- **[BRECHA]** algo que se ve en las pantallas pero no tiene contraparte (por ejemplo, un botón sin pantalla de administración).
- Los textos entre «comillas» son textos de interfaz y se deben usar tal cual.
- Los identificadores `en_codigo` son nombres sugeridos para campos y endpoints.
- Fechas `dd/mm/aaaa`, moneda `$ 1.800.000` (ARS) y `U$S 52.000` (USD), huso `America/Argentina/Buenos_Aires`.

### 0.3 Alcance de lectura
Leí en detalle la lógica de: BackOffice (todas las pantallas comparten la misma base), cuenta del anunciante, acceso, home, listado y ficha de Empleos, y el asistente de publicación de Empleo. Las pantallas de Vivienda, Vehículos y Proveedores (listado, ficha y publicación) las reconstruí a partir del formulario de edición del BackOffice, que replica «todos los campos del formulario del anunciante», y de las listas de Configuración. Donde eso es una inferencia, está marcado **[PROPUESTA]**.

---

## 1. Resumen ejecutivo

### 1.1 Visión
> «El lugar donde trabajadores, profesionales y empresas pueden desarrollar sus actividades a través del empleo, vivienda y servicios en Vaca Muerta.»

### 1.2 Problema
Quien trabaja, se muda o vende servicios en la cuenca neuquina encuentra la oferta dispersa: bolsas de empleo, grupos de WhatsApp, inmobiliarias, plataformas de compras. No hay un lugar único, confiable y con foco en la zona de Añelo y alrededores.

### 1.3 Usuarios
| Usuario | Rol en el negocio | Qué necesita |
|---|---|---|
| Trabajadores y profesionales | Lado principal de la demanda, no pagan | Encontrar empleo, vivienda y servicios; postularse rápido |
| Empresas, oferentes y proveedores | Lado que paga | Publicar, recibir contactos, destacarse, generar confianza |
| Equipo vacamuerta.co | Operación | Moderar, verificar, cobrar, configurar catálogos |

### 1.4 Modelo de negocio
- Publicar es **gratis** (Aviso Simple).
- Se cobra por **Aviso Destacado** y **Aviso Premium** (pago único por aviso, 30 días).
- Hay espacios de **publicidad** rotulados «Publicidad» (300 × 250) en la home y listados.
- Confianza: **vencimiento automático** de avisos + sello **«Empresa verificada»**.

### 1.5 Objetivos del producto
1. Lanzar la landing de prelanzamiento (noviembre 2026) y captar suscriptores.
2. Abrir primero **Empleo**, luego **Vivienda y hospedaje**, luego **Proveedores y servicios** (orden decidido por el negocio). Vehículos está diseñado y se ubica en la fase que se defina (ver pregunta Q-02).
3. Alcance geográfico inicial: **zona de Añelo**; catálogo completo: Vaca Muerta (Neuquén, Río Negro, Mendoza, La Pampa).
4. Prioridad de negocio: **tracción**, con metas a 3 y 6 meses. **[BRECHA]** Las cifras no están definidas (ver Q-01).

### 1.6 Métricas de éxito (a confirmar los valores)
| Métrica | Definición | Meta 3 m | Meta 6 m |
|---|---|---|---|
| Suscriptores de la landing | Emails confirmados | pendiente | pendiente |
| Avisos activos | Avisos en estado Activa | pendiente | pendiente |
| Anunciantes registrados | Cuentas con ≥1 aviso enviado | pendiente | pendiente |
| Contactos generados | Postulaciones y consultas | pendiente | pendiente |
| Tasa de conversión a pago | Avisos Destacado o Premium sobre total | pendiente | pendiente |
| Tiempo de moderación | Enviado → publicado | pendiente | pendiente |

### 1.7 Fuera de alcance de esta versión
- Categoría **Compra venta** (existe en el prototipo anterior, hoy **oculta**; el catálogo debe poder activarla sin desarrollo).
- Cuenta para el postulante o comprador (ver Q-05).
- App móvil nativa.
- Chat interno entre usuarios.
- Facturación electrónica (ver Q-08).

---

## 2. Actores, roles y permisos

### 2.1 Actores del sitio público y la cuenta
| Actor | Autenticación | Puede |
|---|---|---|
| Visitante / interesado | No | Buscar, filtrar, ver fichas, postularse o consultar (formulario), suscribirse a la landing |
| Anunciante (Empresa o Particular) | Sí | Todo lo del visitante + publicar, gestionar avisos, ver interesados y pagos, editar su empresa, ajustes |

Un anunciante tiene `tipo` = **Empresa** o **Particular**. Solo las empresas tienen la pantalla «Mi empresa» completa y pueden pedir verificación [PROPUESTA: hoy se muestra a todos; ver Q-06].

### 2.2 Roles del BackOffice
**[DISEÑO]** Cinco roles, con la descripción que muestra la pantalla «Usuarios del BackOffice»:

| Rol | Descripción en pantalla |
|---|---|
| SuperAdmin | Acceso total: configuración del sitio, usuarios del BackOffice y todo lo demás |
| Administrador | Publicaciones, anunciantes y pagos. No toca la configuración ni los usuarios |
| Moderador | Revisa, aprueba, pausa y rechaza publicaciones |
| Finanzas | Ve y concilia los pagos recibidos y los reembolsos |
| Soporte | Atiende anunciantes: verificación y suspensión de cuentas |

### 2.3 Matriz de permisos [PROPUESTA]
El prototipo **no aplica** permisos (cualquier usuario logueado ve todo). Se propone esta matriz; ● = permitido, ○ = solo lectura, – = sin acceso.

| Módulo / acción | SuperAdmin | Administrador | Moderador | Finanzas | Soporte |
|---|---|---|---|---|---|
| Panel (KPIs) | ● | ● | ● | ○ pagos | ○ |
| Publicaciones: ver | ● | ● | ● | – | ○ |
| Publicaciones: aprobar / rechazar / pausar / reactivar | ● | ● | ● | – | – |
| Publicaciones: editar contenido | ● | ● | – | – | – |
| Publicaciones: eliminar | ● | ● | – | – | – |
| Publicaciones: renovar | ● | ● | – | – | – |
| Contactos: ver y exportar CSV | ● | ● | ○ | – | ○ |
| Anunciantes: ver | ● | ● | ○ | ○ | ● |
| Anunciantes: verificar / quitar verificación | ● | ● | – | – | ● |
| Anunciantes: suspender / reactivar | ● | ● | – | – | ● |
| Pagos: ver y exportar | ● | ● | – | ● | – |
| Pagos: acreditar / reembolsar | ● | – | – | ● | – |
| Configuración del sitio | ● | – | – | – | – |
| Usuarios del BackOffice | ● | – | – | – | – |

Reglas:
- El usuario con `lock = true` (SuperAdmin inicial) **no se puede desactivar, eliminar ni cambiar de rol**.
- Toda acción de moderación, cobro y configuración queda en un **registro de auditoría** (quién, qué, cuándo, valor anterior y nuevo). **[BRECHA]** no hay pantalla de auditoría; se pide solo la persistencia.

---

## 3. Inventario de pantallas

Lienzo organizado en 5 páginas. Rutas **[PROPUESTA]** alineadas con el documento de arquitectura SEO (el prototipo usa nombres de archivo como `Empleos.dc.html`).

### 3.1 Landing de lanzamiento (página «01»)
| Pantalla | Ruta propuesta |
|---|---|
| Landing ES (1440×900 y celular 390×844) | `/` |
| Landing EN | `/en/` |

### 3.2 Home y categorías (página «02»)
| Pantalla | Ruta propuesta |
|---|---|
| Home | `/` (tras el lanzamiento) |
| Empleos (listado) | `/empleo/ofertas/` |
| Vivienda (listado, título «Inmuebles») | `/vivienda/` |
| Vehículos (listado) | `/vehiculos/` |
| Proveedores y servicios (listado) | `/proveedores/directorio/` |
| Ficha de empleo · Premium | `/empleo/ofertas/{slug}-{id}/` |
| Ficha de empleo · Destacado (empresa confidencial) | ídem |
| Ficha de empleo · Simple | ídem |
| Ficha de aviso · Consulta (Vivienda, Proveedores, Vehículos) | `/{seccion}/{slug}-{id}/` |

### 3.3 Publicar avisos (página «03»)
| Pantalla | Ruta propuesta |
|---|---|
| Elegir categoría | `/publicar/` |
| Publicar empleo | `/publicar/empleo/` |
| Publicar vivienda y hospedaje | `/publicar/vivienda/` |
| Publicar vehículo | `/publicar/vehiculo/` |
| Publicar proveedor o servicio | `/publicar/proveedor/` |

### 3.4 Cuenta del anunciante (página «04»)
| Pantalla | Ruta propuesta |
|---|---|
| Acceso: ingresar | `/cuenta/ingresar/` |
| Acceso: crear cuenta | `/cuenta/registro/` |
| Acceso: ingresar con Gmail | `/cuenta/ingresar/gmail/` |
| Panel de control | `/cuenta/` |
| Panel de una cuenta nueva (vacío) | `/cuenta/` (estado vacío) |
| Publicar aviso (elegir categoría) | `/cuenta/publicar/` |
| Mis avisos por categoría | `/cuenta/avisos/` |
| Menú de acciones (3 puntos) y Republicar | componente de `/cuenta/avisos/` |
| Ver detalle del aviso | panel lateral de `/cuenta/avisos/` |
| Importar avisos por categoría | `/cuenta/avisos/importar/` |
| Interesados | `/cuenta/interesados/` |
| Pagos | `/cuenta/pagos/` |
| Mi empresa | `/cuenta/empresa/` |
| Ayuda y consultas | `/cuenta/ayuda/` |
| Ajustes | `/cuenta/ajustes/` |
| Notificaciones (campana) | `/cuenta/notificaciones/` |

### 3.5 BackOffice (página «05»), 30 pantallas
| N.º | Pantalla | Ruta propuesta |
|---|---|---|
| BO-01 | Login SuperAdmin | `/admin/ingresar` |
| BO-02, 19, 25 | Panel, menú de acciones, período personalizado | `/admin` |
| BO-03, 13 | Publicaciones, menú de acciones | `/admin/publicaciones` |
| BO-04 | Publicación: detalle | `/admin/publicaciones/{id}` |
| BO-14, 21, 22, 23 | Editar aviso: Empleos, Vivienda, Vehículos, Proveedores | `/admin/publicaciones/{id}/editar` |
| BO-20 | Publicación: ver contactos | `/admin/publicaciones/{id}/contactos` |
| BO-24, 26, 27, 28, 29 | Contactos (todos), menú, detalle, CV, preguntas | `/admin/contactos` |
| BO-05, 15 | Anunciantes, menú de acciones | `/admin/anunciantes` |
| BO-06, 16 | Pagos recibidos, menú de acciones | `/admin/pagos` |
| BO-07 a 11, 18, 30 | Configuración: Todas, Empleos, Vivienda, Vehículos, Proveedores, menú, Tipos de aviso | `/admin/configuracion` |
| BO-12, 17 | Usuarios del BackOffice, menú de acciones | `/admin/usuarios` |

Las pantallas «Menú de acciones» y «Detalle / CV / Preguntas» son **estados** de pantallas base (menú desplegable, panel lateral), no rutas separadas.

---

## 4. Navegación e información del sitio

### 4.1 Arquitectura de contenido (documento SEO)
**[DISEÑO]** El sitio tiene dos capas:
1. **Capa de contenido** (editorial, estática, indexable): 7 secciones **Industria, Negocios, Empleo, Vivienda, Proveedores, Comercios, Esparcimiento**, 68 páginas en 3 fases (fase 1: meses 0 a 3, 24 páginas; fase 2: meses 3 a 6, 32; fase 3: desde el mes 6, 12), más utilidades `/newsletter/`, `/acerca/`, `/contacto/`, `/aviso-legal/`, `/publicar/` y `/en/`.
2. **Capa transaccional** (avisos): las pantallas diseñadas en este lienzo. Se cuelgan de las mismas secciones (por ejemplo `/empleo/ofertas/`, `/vivienda/…`, `/proveedores/directorio/`, `/empleo/publicar/`).

Este PRD cubre la capa transaccional completa y, de la capa de contenido, solo lo que impacta al backend: rutas, reglas de indexación, i18n y datos estructurados. **[BRECHA]** No hay pantallas diseñadas para las páginas editoriales ni un CMS para cargarlas (ver §13).

### 4.2 Reglas de URL y SEO **[DISEÑO]**
- Máximo **3 niveles**: `/seccion/subseccion/pagina/`, en español, cortas, sin fechas ni parámetros.
- HTML renderizado en servidor: menú, texto y enlaces visibles sin JavaScript.
- Migas de pan en todas las páginas, con datos estructurados.
- Páginas generadas (rubros, roles, zonas): se **indexan solo si tienen un mínimo de fichas o avisos (por defecto 5)**; antes llevan `noindex`.
- Cada cifra publicada lleva **fuente y fecha de actualización**.
- Pie con el aviso: «Sitio independiente, no oficial. No es asesoramiento de inversión, legal ni contable.»
- Datos estructurados: `JobPosting` para empleos, `LocalBusiness` (name, address, geo, telephone, url) para negocios y proveedores, `BreadcrumbList` en todas.

### 4.3 Inglés **[DISEÑO]**
- Versión en inglés bajo `/en/`, **no es un espejo**: solo 10 páginas traducidas (industria, negocios, proveedores, vivienda corporativa, trabajar siendo extranjero).
- Listados locales (empleos, avisos de vivienda, directorio de proveedores, comercios, glosario, esparcimiento) **no se traducen** ni llevan `hreflang`.
- `hreflang` cruzado solo entre pares existentes. Donde no hay par, **el selector de idioma no aparece**.
- Una traducción **no se indexa** hasta pasar una revisión (hecha por un agente de Claude con glosario fijo). Requiere un estado de publicación por idioma: `borrador`, `revisada`, `publicada`.
- La landing es la excepción: dos páginas propias (`/` y `/en/`) con el mismo diseño y el selector de idioma como enlace a la otra URL.

### 4.4 Cabecera, pie y navegación común (sitio con avisos)
- **Cabecera** (`SiteHeader`): wordmark «vacamuerta.co», enlaces a las secciones activas (**Empleos, Vivienda y hospedaje, Vehículos, Proveedores y servicios**), y un enlace de acceso con **dos estados**:
  - Sin sesión: «Ingresar como anunciante» → `/cuenta/ingresar/`.
  - Con sesión: «Mi panel» → `/cuenta/`.
  - Botón principal «Publicar aviso» → `/cuenta/publicar/` si hay sesión, o `/cuenta/ingresar/#publicar` si no (tras ingresar, vuelve a elegir categoría).
- **Pie** (`SiteFooter`): «Cómo funciona», «Publicar un aviso», «Verificar mi empresa», «Publicidad», «Contacto», aviso legal, «© 2026 Dibrand LLC», «powered by dibrand.co».
- **Espacios publicitarios**: `AdSlot` 300 × 250, siempre rotulado «Publicidad».
- Las secciones desactivadas desde Configuración **no aparecen** en navegación, buscador, formulario de publicar ni filtros.

### 4.5 Estado de sesión compartido
El prototipo guarda la sesión en `localStorage` (`vm_anunciante`). En producción: cookie de sesión `HttpOnly`, `Secure`, `SameSite=Lax`. La cabecera pública debe resolver el estado de sesión sin parpadeo (render en servidor).

---

## 5. Sitio público

### 5.1 Home
**[DISEÑO]** Contenido de la home:
- Cabecera común (§4.4) y buscador (`SearchBar`) con un campo de texto y un selector de localidad.
- Lista de **categorías** con la cantidad de avisos activos de cada una (`CategoryList`). Solo categorías activas.
- Chips de búsquedas frecuentes que llevan al listado con el filtro aplicado.
- Mapa de Vaca Muerta con las localidades (fuente: relevamiento, ver §14.4).
- Bloque de noticias y bloque de eventos [BRECHA: no hay origen de datos definido; ver §13 y Q-12].
- `AdSlot` 300 × 250.
- Pie común.

**Reglas**
- El conteo por categoría es el de avisos en estado **Activa** y no vencidos, con caché de hasta 5 minutos [PROPUESTA].
- Un aviso Activa pasa a Vencida solo cuando `vence < ahora`; el job de vencimiento corre cada hora [PROPUESTA].

### 5.2 Buscador (componente común)
| Campo | Tipo | Regla |
|---|---|---|
| `q` | texto libre | Se busca sobre título, empresa y sector (en Empleos), `lower()` y sin acentos [PROPUESTA] |
| `localidad` | selector | Lista de localidades del catálogo con la sigla de provincia: «Añelo (NQ)», «Cipolletti (RN)», «Malargüe (MZ)», «Santa Rosa (LP)». Valor vacío = todas |

Siglas de provincia: **NQ** Neuquén, **RN** Río Negro, **LP** La Pampa, **MZ** Mendoza. «Vaca Muerta» como región se muestra como «Vaca Muerta (indistinto)».
Al enviar, aplica `q` y la localidad como filtro (reinicia la paginación a 10).

### 5.3 Listado de Empleos
Es la pantalla más completa y fija el patrón de los otros tres listados.

**Estructura**: columna de filtros a la izquierda (en celular, panel desplegable), resultados a la derecha, cabecera con conteo. Al abrir un aviso se muestra un **panel lateral (drawer)** con el resumen y el botón «Postularme», que lleva a la ficha con `#postular`.

**Orden:** más recientes primero (`publicado_en` descendente). Los avisos Premium van **arriba** del resto [PROPUESTA: el diseño muestra los dos Premium de ejemplo arriba; se confirma si se fija el orden Premium > Destacado > Simple o si hay rotación; ver Q-09].

**Paginación:** 10 resultados iniciales y botón «Mostrar más avisos», que suma 10 cada vez (carga incremental, sin números de página). Para SEO se exponen además `?pagina=n` con enlaces rastreables [PROPUESTA].

**Texto de conteo:** `{n} aviso(s) en Empleos` + si hay más que los mostrados: «, mostrando los {k} más recientes» + fuente y fecha de referencia.

#### 5.3.1 Filtros
Todos son de selección múltiple excepto Fecha. Dentro de un filtro se combinan con **O**; entre filtros con **Y**.

| Filtro | Opciones | Comportamiento |
|---|---|---|
| Localidad | Localidades presentes en el catálogo, con sigla de provincia; «No informada» siempre al final | Muestra 6 y «Ver más (n)» despliega el resto; las seleccionadas siempre quedan visibles |
| Sector | 18 sectores (ver §5.3.2) | Muestra 7 y «Ver más (n)» |
| Carga laboral | Full time, Part time, Pasantía, Contrato temporario, No definido | — |
| Fecha de publicación | Cualquier fecha, Hoy, Ayer, Última semana (≤7 días), Últimos 15 días, Últimos 30 días | Selección única |
| Presencialidad | Presencial, Híbrido, Remoto | «No definido» no se ofrece como filtro |

**Conteos vivos:** cada opción muestra entre paréntesis cuántos avisos devolvería **dado el resto de los filtros activos** (se ignora el propio filtro de la faceta al contar). Una opción con 0 resultados y no seleccionada se muestra **deshabilitada** (`is-off`). Esto requiere un endpoint de **facetas** (§11).

Acciones: «Limpiar todo» (visible si hay algún filtro o búsqueda; reinicia a vacío y 10 resultados). Un indicador muestra la cantidad de filtros activos (búsqueda cuenta como uno).
Estado vacío: cuando no hay resultados se muestra un mensaje y «Limpiar todo».

#### 5.3.2 Sectores y categorías de empleo
La **categoría** agrupa **sectores** (catálogo editable en BackOffice → Configuración → Empleos):

| Categoría | Sectores |
|---|---|
| Operaciones de petróleo y gas | Perforación y terminación de pozos; Producción y operaciones de campo; Reservorios, subsuelo y recursos hídricos |
| Ingeniería y mantenimiento | Mantenimiento y electromecánica; Ingeniería y proyectos |
| Tecnología | IT y digital |
| Administrativo y Comercial | Administración, finanzas y gestión corporativa; Comercial, ventas y atención al cliente; Recursos Humanos; Legal y contratos |
| Seguridad y ambiente | HSE, calidad y ambiente; Relaciones comunitarias y asuntos públicos |
| Logística | Logística y abastecimiento |
| Comercios & Servicios | Comercio minorista; Gastronomía y alimentación; Salud; Educación |
| Pasantías y formación | Pasantías y trainees (sin área definida) |

Cada categoría puede tener además el sector **«Otro»**, que se muestra siempre al final de su lista.

#### 5.3.3 Fila de resultado (`ListingRow` / `ListingCard`)
| Elemento | Origen | Regla |
|---|---|---|
| Fondo, borde y etiqueta | Tipo de aviso (Simple, Destacado, Premium) | Configurables por tipo y categoría (§8.11) |
| Título | `titulo` | — |
| Empresa | `empresa` | Si `ocultar_empresa`: «Empresa confidencial» |
| Antigüedad | `publicado_en` | «hoy», «ayer», «hace N días» (≤30), «hace N mes/meses», «hace N año/años» |
| Nivel de experiencia | `nivel` | Si no hay: «No informado» (estilo atenuado) |
| Carga laboral | `carga` | «No informado» si «No definido» |
| Presencialidad y ubicación | `presencialidad` + `localidad` | «Remoto» si Remoto; «{Localidad (sigla)}» si Presencial; «Híbrido, {Localidad}» si Híbrido |
| Salario | `salario` | «No informado» si «A definir» |
| Sello «Empresa verificada» | `anunciante.verificado` | Solo se muestra en avisos de empresas verificadas |
| Etiqueta «Nuevo» | `publicado_en` ≤ 48 h [PROPUESTA] | — |
| «Vence en N días» | `vence` | Se muestra si faltan ≤ 3 días [PROPUESTA; el diseño lo muestra en un ejemplo con «Vence en 3 días»] |

Nota de datos: los listados del diseño se alimentaron con una planilla de empleos relevados («Jobs - Vacamuerta») que **no trae** nivel de experiencia ni salario; en ese caso el nivel se **deduce del título** (palabras «junior/jr», «semi senior/ssr», «senior/sr», «trainee/pasante/sin experiencia») y solo si hay una única coincidencia; si no, «No informado». En producción el nivel es un campo obligatorio del aviso, por lo que esa deducción solo aplica a la **importación** de datos externos [PROPUESTA].

#### 5.3.4 Panel lateral (drawer) del aviso
Muestra título, empresa, hechos (Nivel de experiencia, Carga laboral, Presencialidad, Ubicación, Salario, Categoría, Sector), descripción, «Qué vas a hacer», «Qué buscamos», «Beneficios» y botón «Postularme» (o «Postularme en el sitio de la empresa» si el aviso redirige). Se cierra con un botón y con `Esc`; el foco se atrapa dentro mientras está abierto.

### 5.4 Ficha de Empleo
Existen tres variantes visuales según el tipo de aviso (**Premium, Destacado, Simple**) sobre **la misma plantilla de datos**. Lo que cambia entre tipos:

| Aspecto | Simple | Destacado | Premium |
|---|---|---|---|
| Fondo / borde / etiqueta | Según configuración de tipos (por defecto blanco, sin borde) | Gris, borde normal, etiqueta «Destacado» | Menta, borde destacado, etiqueta «Premium» |
| Postulación por WhatsApp | No | Sí | Sí |
| Contactos incluidos | 10 | 30 | Ilimitado |
| Duración | 15 días | 30 días | 30 días |

**Bloques de la ficha**
1. Migas de pan: Inicio › Empleos › {título}.
2. Encabezado: etiquetas (tipo, «Nuevo», «Empresa verificada»), título, empresa, «Publicado: {Hoy|dd mmm}», «Aviso N.º {id}», «Vence en N días» o texto de finalizado.
3. Hechos con ícono: Ubicación, Categoría, Sector, Nivel de experiencia, Carga laboral, Presencialidad, Salario (con el tipo entre paréntesis: «(rango)», «(valor fijo)»; «A definir» sin paréntesis).
4. Cuerpo: párrafos de presentación, «Qué vas a hacer», «Qué buscamos» y, si hay, «Beneficios».
5. «Otros empleos que pueden interesarte»: 4 avisos de la misma categoría o sector, excluyendo el actual; enlace «Ver todos los empleos».
6. Columna lateral (pegajosa): tarjeta de salario y postulación, tarjeta «Empresa», aviso de pie «Los avisos vencen solos. Si algo no te cierra, reportá este aviso.»

**Tarjeta de postulación (lateral), estados**
| Estado | Qué se ve |
|---|---|
| Activa, postula por formulario, sin enviar | Botón «Postularme» |
| Formulario abierto | Texto «Completá el formulario de postulación.» y el formulario en el cuerpo (ver 5.4.1) |
| Ya enviada | «Ya te postulaste a este empleo.» |
| Activa, redirige a web del anunciante | Botón «Postularme en el sitio de la empresa» (abre en pestaña nueva, `rel=noopener`) con el texto «Te llevamos a la página del anunciante para completar la postulación.» |
| No activa (Vencida, Pausada, etc.) | Solo «Ver empleos parecidos» (sin botones de postulación, guardar ni compartir) |
Con aviso activo se ofrecen además «Guardar aviso» / «Guardado» (alterna, `aria-pressed`) y «Compartir».

**Tarjeta «Empresa»**: nombre (o «Empresa confidencial»), nota descriptiva, y el enlace «Ver otros avisos de esta empresa» **solo si la empresa no está oculta** (`companyVisible`).

**Aviso inactivo:** la ficha sigue accesible (para no romper enlaces y SEO) con el texto de finalizado; se marca `noindex` cuando está vencida hace más de 30 días [PROPUESTA].

#### 5.4.1 Formulario de postulación
Se abre en la misma ficha, hace scroll al título del formulario (`#form-title`) y se abre solo si la URL trae `#postular`.

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| Nombre y apellido | texto | Sí | — |
| Email | email | Sí | Formato válido |
| Teléfono | texto | Sí | ≥ 8 dígitos [PROPUESTA] |
| Mensaje | texto largo | No | — |
| CV | archivo | Si el aviso lo pide (`pide_cv`) | PDF, DOC, DOCX; máx. 5 MB [PROPUESTA] |
| Preguntas del anunciante | texto por pregunta (hasta 5) | Sí cuando el aviso las define [PROPUESTA] | Las etiquetas son las preguntas |

Texto de recepción según canales: «Tu postulación le llega al anunciante por mail y por WhatsApp.» o solo por mail.
Resultado: crea un **contacto** (§8.7) con medio «Formulario», notifica al anunciante, y la ficha muestra «Ya te postulaste a este empleo.» Una misma persona (email) no puede postularse dos veces al mismo aviso [PROPUESTA].

### 5.5 Listados y fichas de las otras categorías
**[DISEÑO]** Los tres listados repiten el patrón de Empleos (§5.3): columna de filtros con conteos vivos, filtro de **Fecha de publicación** idéntico, orden por antigüedad, 10 resultados + «Mostrar más avisos», aviso Premium arriba, panel lateral (drawer) y botón «Consultar» (o «Contactar» en Proveedores) que abre la ficha con el formulario de contacto abierto. Cambia el conjunto de filtros y los datos de cada fila.

**Regla de filtros común a los tres:** cada filtro tiene un modo **«todas»** o **«alguna»**. Los filtros de selección simple del dato (por ejemplo Tipo, Modalidad) funcionan como «alguna» (O dentro del filtro). Los filtros de **múltiples valores del aviso** marcados `all` (Servicios incluidos, Características, Certificaciones) funcionan como **«todas»**: el aviso debe tener **todas** las opciones seleccionadas (Y). Entre filtros siempre Y. Algunos filtros muestran solo las primeras N opciones y «Ver más (n)» (Características: 4).

**Orden de las opciones del filtro:** Tipo de alojamiento y Localidad, por **cantidad de avisos** (mayor a menor); Capacidad y Servicios incluidos, **alfabético**; el resto, en el orden del catálogo.

#### 5.5.1 Vivienda y hospedaje (título de página «Inmuebles»)
| Filtro | Opciones |
|---|---|
| Tipo de alojamiento | Casa, Departamento, Habitación, Hotel u hostería, Cabaña |
| Localidad | Localidades del catálogo con sigla de provincia |
| Modalidad | Venta, Alquiler, Alquiler temporal, Por noche |
| Capacidad | 1 o 2 personas, 3 a 5 personas, 6 o más personas |
| Servicios incluidos (todas) | Amoblado, Cochera, Wi-Fi, Desayuno, Ropa blanca y limpieza, Calefacción, Aire acondicionado, Heladera, Cocina |
| Fecha de publicación | (común) |

**Fila (tarjeta):** fotos (cantidad), título, antigüedad, y cinco datos con ícono: Modalidad, Tipo, Capacidad, Localidad, Tarifa. Tarifa puede ser un importe (`$ 1.800.000`), «Consultar» o «A convenir».
**Capacidad en la fila:** el aviso guarda `capacidad` como 1, 2, 3, 4 o «5 o más» y el listado la agrupa en los tres rangos del filtro.
**Panel lateral y ficha:** Modalidad, Tipo, Capacidad, Dormitorios, Camas, Localidad, Tarifa; «Servicios incluidos» (lista); galería de fotos; mapa (§5.5.5).

#### 5.5.2 Vehículos
| Filtro | Opciones |
|---|---|
| Tipo | Camionetas, Camiones, Autos, SUV, Motos |
| Modalidad | Venta, Alquiler |
| Localidad | Catálogo |
| Condición | Nuevo 0km, Usado |
| Año | 2022 o más reciente, 2018 a 2021, 2017 o anterior |
| Kilometraje | Hasta 50.000 kms, 50.000 a 150.000 kms, Más de 150.000 kms |
| Tipo de motor | Diesel, Nafta, Híbrido, Eléctrico, GNC |
| Características (todas, «Ver más» tras 4) | Papeles al día, Único dueño, Service oficial, Garantía del fabricante, Sin deudas, VTV al día, Versión Full |
| Fecha de publicación | (común) |

**Rangos de Año:** el aviso guarda el año exacto (`anio`); el listado lo agrupa (≥ 2022; 2018 a 2021; ≤ 2017). **Rangos de kilometraje:** `km ≤ 50.000`; `50.000 < km ≤ 150.000`; `km > 150.000`. Estos rangos se calculan en el servidor al indexar, no se guardan.
**Fila:** ícono según el tipo (camioneta, camión, auto, SUV, moto) + Kilometraje, Tipo de motor, Localidad, Precio. Precio en `U$S 38.500` o `$ 95.000 / día` (alquiler, se agrega «/ día») o «Consultar».
**Ficha:** Tipo, Marca y modelo (marca + modelo + versión), Año, Kilometraje («45.000 kms»), Tipo de motor, Localidad, Precio; bloque «Características» como etiquetas (tags).

#### 5.5.3 Proveedores y servicios
| Filtro | Opciones |
|---|---|
| Rubro | Alquiler de equipos, Gastronomía y catering, Limpieza, Mantenimiento industrial, Seguridad, Talleres, Transporte de cargas, Transporte de personal |
| Localidad de la base | Catálogo |
| Cobertura | Localidad y alrededores, Toda Vaca Muerta |
| Certificaciones (todas) | ISO 9001, ISO 45001, Habilitada por operadoras, ART y seguros al día |
| Disponibilidad | Guardias 24 h, Lunes a viernes, Por turnos |
| Características (todas, «Ver más» tras 4) | Presupuesto sin cargo, Factura A, Atención de urgencias, Equipos propios, Personal capacitado, Garantía del trabajo, Movilidad propia |
| Fecha de publicación | (común) |

**Fila:** Rubro, Cobertura, Localidad, Disponibilidad y sello «Empresa verificada» cuando corresponde. Botón del drawer: «Ver proveedor».
**Ficha:** Rubro, Cobertura, Localidad de la base, Disponibilidad; lista «Certificaciones» y bloque «Características». **No tiene fotos, precio ni mapa.** En el listado el precio puede decir «Consultar» o «A convenir».

#### 5.5.4 Ficha de aviso en modo «Consulta» (Vivienda, Vehículos, Proveedores)
Una única plantilla para las tres categorías (`Ficha-Aviso`), con tres variaciones de texto:

| Categoría | Botón | Título del formulario | Envío | Confirmación |
|---|---|---|---|---|
| Vivienda y hospedaje | Consultar | Consultar por este aviso | Enviar consulta | Consulta enviada |
| Vehículos | Consultar | Consultar por este vehículo | Enviar consulta | Consulta enviada |
| Proveedores y servicios | Contactar | Contactar a este proveedor | Enviar mensaje | Mensaje enviado |

**Estructura:** migas (Inicio › Categoría › título), encabezado con ícono de categoría, título, «{Empresa} · {Localidad}» y «Publicado: {Hoy|Ayer|fecha}»; formulario (abierto al llegar desde el listado); galería (solo Vivienda y Vehículos); «Resumen del aviso» (lista de datos con ícono); «Descripción del aviso»; lista propia («Servicios incluidos» o «Certificaciones»); «Características» (etiquetas, en Vehículos y Proveedores); «Ubicación» con mapa (solo Vivienda). Columna lateral: etiqueta del dato clave (Tarifa, Precio o Disponibilidad) con su valor, botón de contacto y la nota «Los avisos vencen solos. Si algo no te cierra, reportá este aviso.»

**Formulario de contacto (todos los modos de Consulta):**
| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| Nombre | texto | Sí | — |
| Apellido | texto | Sí | — |
| Mail | email | Sí | Formato válido |
| Teléfono (WhatsApp) | teléfono | Sí | Ayuda: «Con código de área, sin 0 ni 15. Solo lo ve el anunciante.» |
| Mensaje | texto largo (4 filas) | No | — |
Texto bajo el título: «Tu mensaje le llega al anunciante por mail y por WhatsApp.» (según los canales del aviso).
Estados de la tarjeta lateral: botón de contacto → «Completá el formulario de contacto.» (mientras está abierto) → «Ya enviaste tu consulta por este aviso.» Tras enviar se muestra una tarjeta «Consulta enviada»/«Mensaje enviado» con «Le avisamos al anunciante. Si corresponde, te responde por los datos que cargaste.» y el botón «Seguir buscando en {categoría}».

#### 5.5.5 Mapa y fotos
- **Fotos:** hasta **20** por aviso en los formularios de Vivienda y Vehículos (las pantallas reservan el espacio; la carga real de archivos no está diseñada). Galería con foto principal, flechas anterior/siguiente, contador «n / total» y miniaturas numeradas. Proveedores no lleva fotos. **[Discrepancia]** El editor del BackOffice limita a **10 fotos de 5 MB** (JPG/PNG/WebP): se propone unificar en 10 (Q-10).
- **Mapa (solo Vivienda):** se muestra si el interruptor «mapa» está activo **y** la dirección no está vacía. Texto «{dirección}, {localidad}, {provincia} · Abrir en Google Maps» (`https://www.google.com/maps/search/?api=1&query=…`). El diseño usa un espacio reservado «Espacio del mapa de Google Maps»: la integración real con la API es parte del alcance (§15).

### 5.6 Favoritos y alertas
Del prototipo anterior y de «Guardar aviso» en la ficha:
- **Guardar aviso**: persiste por sesión de visitante (`localStorage` + sincronización si hay cuenta) [PROPUESTA].
- **Alerta por email** de nuevos avisos con el filtro aplicado: formulario con email, confirmación por doble opt-in y baja en cada mensaje [PROPUESTA; el diseño actual no incluye la pantalla, solo el prototipo anterior].
- **Reportar este aviso**: formulario con motivo (Estafa, Contenido inapropiado, Datos incorrectos, Ya no está disponible, Otro) y comentario; crea una incidencia visible para Moderador [PROPUESTA; hoy el enlace no tiene destino].

---

## 6. Publicar un aviso

### 6.1 Entrada y requisitos
1. Cualquiera puede hacer clic en «Publicar aviso». Sin sesión, se redirige a `/cuenta/ingresar/#publicar` y, tras ingresar, se continúa en la elección de categoría.
2. **Elegir categoría** (`Publicar-Categorias`): tarjetas de las categorías activas (Empleos, Vivienda y hospedaje, Vehículos, Proveedores y servicios), cada una con el aviso de precio «Desde gratis».
3. Cada categoría abre su asistente: `Publicar-Empleo`, `-Vivienda`, `-Vehiculo`, `-Proveedor`.

### 6.2 Asistente de publicación (patrón común)
Un solo formulario con **4 pasos** y una pantalla final. Los pasos son anclas dentro de la misma página (la persona puede desplazarse); se muestra un indicador de pasos arriba y una vista previa lateral del aviso (§6.5).

| Paso | Contenido en Empleo |
|---|---|
| 1. Puesto | Título, modo de redacción, descripción, categoría, sector, nivel, carga, presencialidad, ubicación |
| 2. Beneficios y salario | Beneficios, tipo de salario, moneda, importes |
| 3. Empresa y postulación | Empresa, confidencial, mail, teléfono, redirección a web, canales, CV, preguntas |
| 4. Publicar | Elegir tipo de aviso (Simple, Destacado, Premium), resumen, aceptar condiciones y botón «Publicar aviso» |
| 5. Final | Confirmación «Aviso N.º {id} · {tipo}. Ya aparece en Empleos y dura {días}. Te avisamos por mail y WhatsApp cuando lleguen postulaciones.» |

**Reglas generales**
- Botón principal «Continuar» en los pasos 1 a 3 y «Publicar aviso» en el 4.
- «Continuar» valida **solo el paso actual**; si hay errores, marca los campos (`is-invalid`), muestra un resumen «Revisá {n} campo(s)» y no avanza. En el paso 4 valida **todos los pasos**.
- Los errores solo aparecen después del primer intento de avanzar en ese paso (`tried`). El texto de error está debajo de cada campo (`aria-invalid`).
- **Borrador**: botón «Guardar borrador» y mensaje «Se guarda como borrador mientras completás» → «Borrador guardado». Guardado automático cada 30 s y al cambiar de paso [PROPUESTA]. Un borrador no es público ni consume cupo.
- Lista de verificación lateral con ✓ por paso: Puesto, Beneficios y salario, Empresa y postulación.
- La página puede cerrarse y retomarse desde «Mis avisos › Borradores».

### 6.3 Publicar empleo: todos los campos

#### Paso 1. Puesto
| Campo | `campo` | Tipo | Obligatorio | Reglas y mensaje |
|---|---|---|---|---|
| Título del puesto | `titulo` | texto | Sí | ≥ 5 caracteres. «Escribí el título del puesto (mínimo 5 caracteres).» Máx. 120 [PROPUESTA] |
| Cómo armar el aviso | `modo` | opción: «Escribir el aviso ahora» / «Hacerlo con IA» | Sí, aparece con título válido | «Elegí cómo querés armar el aviso.» Cambia dónde se muestra el campo descripción |
| Descripción | `descripcion` | texto enriquecido | Sí (≥ 40 caracteres) | «Contá un poco más: la descripción necesita al menos 40 caracteres.» En modo IA el error es «Generá el aviso con IA o escribilo…» y se valida en el paso 2 |
| Categoría | `categoria` | selector | Sí | «Elegí una categoría.» Orden alfabético (es). Lista del catálogo |
| Sector | `sector` | selector | Sí | «Elegí un sector.» Se habilita al elegir categoría; «Otro» siempre al final; cambia al cambiar la categoría (se vacía) |
| Nivel de experiencia | `seniority` | grupo de opciones | Sí | Senior (5 o más años), Semi Senior (3 a 4 años), Junior (1 a 2 años), Sin experiencia (sin experiencia previa). Muestra la ayuda de la opción elegida |
| Carga laboral | `carga` | grupo | Sí | Full time (jornada completa), Part time (jornada reducida), Pasantía (práctica formativa con plazo), Contrato temporario (plazo o proyecto definido), No definido (se acuerda con quien se postula) |
| Presencialidad | `pres` | grupo | Sí | Presencial (todos los días en el lugar), Híbrido (parte presencial, parte a distancia), Remoto (a distancia, sin lugar fijo) |
| Provincia o región | `provincia` | selector | Sí **salvo Remoto** | «Elegí una provincia o región.» Incluye la región «Vaca Muerta» (fija, bloqueada en catálogo) |
| Localidad | `localidad` | selector | Sí **salvo Remoto** | «Elegí una localidad.» Depende de la provincia. Con provincia «Vaca Muerta», la localidad se completa sola con «Indistinto». Existe la opción «Otra» (en la vista previa solo se muestra la provincia) |

Reglas:
- Si `pres = Remoto`, **se ocultan** provincia y localidad, no se validan y el aviso se muestra como «Remoto».
- Al cambiar el título o los datos después de generar la descripción con IA, el texto no se regenera solo; se debe volver a tocar «Mejorar con IA».

#### Editor de descripción (texto enriquecido)
- Barra con: Normal / Título (`h3`), negrita, cursiva, subrayado, tachado, lista con viñetas, lista numerada, emojis (24 sugeridos), quitar formato.
- Solo se permite HTML mínimo: `p`, `h3`, `b`, `i`, `u`, `s`, `ul`, `ol`, `li`, `br`. **Los enlaces se eliminan** al guardar (se desenvuelve el contenido) y el pegado es **solo texto plano** (sin imágenes ni estilos). Arrastrar y soltar está bloqueado.
- El servidor debe **sanear** el HTML con lista blanca y guardar además la versión de texto plano (`descripcion_texto`) para búsqueda, validación de longitud y SEO.
- Contador: «{n} caracteres · mínimo 40». Máximo recomendado 5.000 [PROPUESTA].

#### «Mejorar con IA» (redacción asistida)
- Botón «Mejorar con IA» (se muestra «Escribiendo…» mientras trabaja). Deshabilitado si no hay título ni descripción.
- El backend recibe: título, empresa (o «confidencial»), categoría y sector, nivel, carga, presencialidad, lugar, salario, beneficios y el texto actual. Devuelve un aviso con la estructura: presentación (inicia con «Buscamos incorporar a una persona para el puesto de …»), **Principales responsabilidades**, **Requisitos y características del perfil** (con «Indispensable» y «Deseable»), **Condiciones y régimen de trabajo**, **Qué ofrecemos** (siempre con la línea «Salario: …» o «Salario: (a definir)») y cierre invitando a postularse.
- Reglas del prompt a respetar en el servicio: texto plano sin markdown ni emojis; voseo rioplatense; sin barras de género («un/a»); no inventar beneficios, salarios ni condiciones; no usar marcadores tipo `[Completá: …]`; los **datos cargados prevalecen** sobre el texto previo (si el título cambió de puesto, se reescribe todo); si el título indica un régimen (por ejemplo `14x14`), reflejarlo.
- El texto se muestra con efecto de escritura progresiva y se puede **detener** (queda lo generado). Después aparece «Deshacer» que restaura el texto anterior. Si el usuario edita, se descarta el estado «aplicado».
- **Respaldo local**: si el servicio de IA falla o no está disponible, se arma el aviso con reglas internas (plantillas por tipo de puesto: panadero, albañil, plomero/gasista, vigilador, docente, cajero, HSE, soldador, electricista, mecánico, operador, chofer, ingeniero, técnico, contable, RR. HH., administrativo, logística, cocina, limpieza, ventas, programación/IT, supervisión, pasantía, salud). El backend debe ofrecer el mismo comportamiento para no depender solo del modelo [PROPUESTA: definir si el respaldo vive en backend o en frontend].
- Requiere límites: tasa por usuario (por ejemplo 20 usos/día), tiempo máximo (30 s), registro de uso y costo [PROPUESTA].

#### Paso 2. Beneficios y salario
| Campo | `campo` | Tipo | Obligatorio | Reglas |
|---|---|---|---|---|
| Beneficios | `beneficios` | multilínea + chips | No | Una línea por beneficio. Los chips (catálogo `BEN`: por ejemplo Alojamiento, Seguro médico, Viáticos, Capacitación, Bono por objetivos) agregan o quitan la línea. Coincidencia sin distinguir mayúsculas |
| Tipo de salario | `salTipo` | grupo | Sí | **A definir** (por defecto), **Valor fijo**, **Rango** |
| Moneda | `moneda` | grupo | Si hay importe | ARS (`$`), USD (`U$S`) |
| Importe / Importe desde | `desde` | número | Si salTipo ≠ A definir | «Escribí el importe.» / «Escribí el importe desde.» Solo dígitos |
| Importe hasta | `hasta` | número | Si salTipo = Rango | «Escribí el importe hasta.» y «El importe hasta no puede ser menor al desde.» |

Formato de salida: `$ 1.800.000` o `U$S 2.800 a 3.400` (separador de miles con punto). Si es «A definir» se muestra «(a definir)» en la vista previa y «No informado» en el listado; si es valor fijo o rango sin importe válido, «A convenir».

#### Paso 3. Empresa y postulación
| Campo | `campo` | Tipo | Obligatorio | Reglas |
|---|---|---|---|---|
| Empresa | `empresa` | texto | Sí | «Escribí el nombre de la empresa.» Se completa con la empresa de la cuenta |
| Ocultar el nombre de la empresa | `ocultar` | interruptor | No | Si está activo, el aviso muestra «Empresa confidencial» y en la ficha no se ofrece «Ver otros avisos de esta empresa». El anunciante y el BackOffice siempre ven el nombre real |
| Mail de contacto | `mail` | email | Sí | `^\S+@\S+\.\S+$`. «Escribí un mail válido, por ejemplo nombre@empresa.com.» Se completa con el de la cuenta |
| Teléfono | `tel` | texto | Sí | ≥ 8 dígitos. «Escribí un teléfono con código de área.» |
| Redirigir a la web del anunciante | `redirect` | interruptor | No | Si se activa, **se desactivan** CV y preguntas y no se validan canales |
| Dirección web | `url` | url | Si `redirect` | `^https?://\S+\.\S+`. «Escribí la dirección completa, que empiece con https://.» |
| Cómo recibir postulaciones | `recMail`, `recWa` | casillas | Al menos una (salvo redirect) | «Elegí al menos una forma de recibir postulaciones.» Con tipo **Simple** WhatsApp **no está disponible** y el mensaje es «Con Aviso Simple las postulaciones llegan solo por mail: dejá marcado Mail.» |
| Pedir CV | `cv` | interruptor | No | Deshabilitado si `redirect` |
| Preguntas para quienes se postulan | `preguntas` + lista `qs` | interruptor + hasta 5 textos | Si está activo: al menos 1 no vacía | «Escribí al menos una pregunta o apagá esta opción.» Se pueden agregar (hasta 5) y quitar; deshabilitado si `redirect` |

Nota informativa: «Los interesados se postulan a tu mail o por WhatsApp, según lo que marques.»

#### Paso 4. Publicar
- **Elegir tipo de aviso** (tarjetas con nombre, precio y descripción, tomados de **Configuración › Tipos de aviso**, categoría Empleos): Simple, Destacado, Premium. Texto auxiliar generado: «Aviso Simple es gratis. Aviso Destacado y Aviso Premium son pagos y suman visibilidad.»
- **Resumen** de revisión (etiqueta/valor): Puesto, Descripción (primeros 90 caracteres), Categoría › Sector, Nivel de experiencia, Carga laboral, Presencialidad, Ubicación («Remoto (sin ubicación)» si remoto), Salario, Empresa, Postulación («En la web del anunciante» o «Mail, WhatsApp, con CV, con preguntas»). Cada bloque tiene enlace «Editar» que hace scroll al paso.
- **Condiciones**: casilla obligatoria `terms`. «Aceptá las condiciones para publicar.» (enlaza a `/aviso-legal/`).
- Botón «Publicar aviso».

**Comportamiento al publicar** (el diseño muestra la pantalla final; el pago no está dibujado, ver §7):
- Si el tipo es **gratis** (precio 0): el aviso se crea en **Pendiente** (moderación) y se confirma «Tu aviso está en revisión» [PROPUESTA; ver Q-03: el diseño dice «Ya aparece en Empleos», lo que sugiere publicación inmediata o aprobación automática].
- Si el tipo es **pago**: se crea el aviso en **Borrador de pago** y se inicia el cobro (§7). Recién con el pago acreditado pasa a Pendiente o Activa.

### 6.4 Publicar Vivienda, Vehículo y Proveedor
**[DISEÑO]** Mismo patrón de 4 pasos, borrador, vista previa, resumen, tipo de aviso, canales y condiciones que Empleo. Reglas comunes a las tres:
- Pasos 3 y 4 idénticos a los de Empleo, **sin** redirección a web, CV ni preguntas: solo `empresa` («Escribí tu nombre o el de tu empresa.»), `mail`, `tel`, canales («Elegí al menos una forma de recibir consultas.») y `terms`.
- La etiqueta de contacto cambia a «consultas» (en lugar de «postulaciones»): «Los interesados te escriben a tu mail o por WhatsApp, según lo que marques.»
- Valores por defecto: `provincia = Neuquén`, `recMail = true`, `recWa = true`, `tipo = Simple`, `mapa = true`, `precioTipo = Consultar`.
- Pantalla final: «Aviso N.º {id} · {tipo}. Ya aparece en {categoría} y dura {días}. Te avisamos por mail y WhatsApp cuando lleguen consultas.» y enlace «Ver mi aviso» a la ficha.
- Provincias y localidades: Neuquén (Añelo, Centenario, Cutral Co, Neuquén, Piedra del Águila, Plottier, Rincón de los Sauces, San Patricio del Chañar, Otra), Río Negro (Allen, Catriel, Cinco Saltos, Cipolletti, Contralmirante Cordero, Otra), Mendoza (Malargüe, Mendoza, Otra), La Pampa (Colonia 25 de Mayo, Santa Rosa, Otra). Al cambiar la provincia se vacía la localidad. Con «Otra» la vista previa muestra solo la provincia. (En estos formularios **no** está la región «Vaca Muerta» ni la opción Remoto.)
- **Las listas de opciones se leen de Configuración del BackOffice** (§8.10). Si una opción está desactivada ahí, no se ofrece; los formularios usan una copia por defecto si no pueden leer la configuración. En Proveedores, «Rubro» se muestra ordenado alfabéticamente.

#### 6.4.1 Vivienda y hospedaje
Pasos: **1 Alojamiento · 2 Servicios y precio · 3 Contacto · 4 Publicar**.

| Paso | Campo (`campo`) | Tipo | Obligatorio | Valores / regla / mensaje de error |
|---|---|---|---|---|
| 1 | Título (`titulo`) | texto | Sí | ≥ 5. «Escribí el título del aviso (mínimo 5 caracteres).» |
| 1 | Modalidad (`modalidad`) | opciones | Sí | Venta, Alquiler, Alquiler temporal, Por noche. «Elegí la modalidad.» (lista `c_hmod`) |
| 1 | Tipo de alojamiento (`tipoAloj`) | selector | Sí | Casa, Departamento, Habitación, Hotel u hostería, Cabaña. «Elegí el tipo de alojamiento.» |
| 1 | Capacidad (`capacidad`) | opciones | Sí | 1, 2, 3, 4, 5 o más. «Elegí la capacidad de personas.» (`c_hcap`) |
| 1 | Dormitorios (`dormitorios`) | opciones | Sí | 1, 2, 3, 4, 5 o más. «Elegí la cantidad de dormitorios.» (`c_hdorm`) |
| 1 | Camas (`camas`) | opciones | Sí | 1, 2, 3, 4, 5 o más. «Elegí la cantidad de camas.» (`c_hcama`) |
| 2 | Servicios incluidos (`serv`) | chips múltiples | No | Amoblado, Cochera, Wi-Fi, Desayuno, Ropa blanca y limpieza, Calefacción, Aire acondicionado, Heladera, Cocina (`c_hserv`) |
| 2 | Provincia (`provincia`) | selector | Sí | «Elegí la provincia.» |
| 2 | Localidad (`localidad`) | selector | Sí | «Elegí la localidad.» |
| 2 | Dirección (`direccion`) | texto | Sí | ≥ 4 caracteres. «Escribí la dirección: calle y número.» |
| 2 | Mostrar mapa (`mapa`) | interruptor | No | Por defecto activo. El mapa solo se ve si hay dirección |
| 2 | Tarifa (`precioTipo`) | opciones | Sí | **Consultar** (defecto) o **Valor fijo** |
| 2 | Moneda (`moneda`) | opciones | Si Valor fijo | ARS (defecto), USD |
| 2 | Importe (`precio`) | número | Si Valor fijo | Solo dígitos. «Escribí el importe o elegí «Consultar».» |
| 2 | Fotos (`fotos`) | carga | No | Hasta 20; «Agregar foto» / «Agregar otra foto» / «Llegaste al máximo de 20 fotos»; cada foto se quita con «Quitar foto n» |
| 2 | Descripción (`descripcion`) | texto largo | Sí | ≥ 40. «Contá un poco más: la descripción necesita al menos 40 caracteres.» Contador «n caracteres · mínimo 40» |

**Salida de tarifa:** sufijo según modalidad: Alquiler « / mes», Alquiler temporal « / día», Por noche « / noche»; Venta sin sufijo. «Consultar» si no hay importe.

#### 6.4.2 Vehículos
Pasos: **1 Vehículo · 2 Detalle y precio · 3 Contacto · 4 Publicar**.

| Paso | Campo | Tipo | Obligatorio | Valores / regla / mensaje de error |
|---|---|---|---|---|
| 1 | Título (`titulo`) | texto | Sí | ≥ 5. «Escribí el título del aviso (mínimo 5 caracteres).» |
| 1 | Tipo de vehículo (`tipoVeh`) | opciones | Sí | Camionetas, Camiones, Autos, SUV, Motos. «Elegí el tipo de vehículo.» |
| 1 | Modalidad (`modalidad`) | opciones | Sí | Venta, Alquiler. «Elegí la modalidad.» |
| 1 | Condición (`condicion`) | opciones | Sí | Nuevo 0km, Usado. «Elegí la condición.» |
| 1 | Marca (`marca`) | texto | Sí | «Escribí la marca.» |
| 1 | Modelo (`modelo`) | texto | Sí | «Escribí el modelo.» |
| 1 | Versión (`version`) | texto | No | — |
| 1 | Año (`anio`) | texto numérico (4 dígitos) | Sí | `^\d{4}$` y entre **1980 y el año actual**. «Escribí un año entre 1980 y {año}.» |
| 1 | Kilometraje (`km`) | número | Sí | Entero **0 a 500.000** (0 es válido para 0km). «Escribí un kilometraje entre 0 y 500000.» |
| 1 | Tipo de motor (`motor`) | opciones | Sí | Diesel, Nafta, Híbrido, Eléctrico, GNC. «Elegí el tipo de motor.» |
| 2 | Características (`car`) | chips múltiples | No | Papeles al día, Único dueño, Service oficial, Garantía del fabricante, Sin deudas, VTV al día, Versión Full (`c_vcar`) |
| 2 | Provincia / Localidad | selectores | Sí | Mismos mensajes que Vivienda |
| 2 | Precio (`precioTipo`) | opciones | Sí | Consultar (defecto) o Valor fijo |
| 2 | Moneda (`moneda`) | opciones | Si Valor fijo | **USD por defecto** en este formulario; ARS |
| 2 | Importe (`precio`) | número | Si Valor fijo | «Escribí el importe o elegí «Consultar».» En Alquiler se muestra « / día» |
| 2 | Fotos | carga | No | Hasta 20 |
| 2 | Descripción | texto largo | Sí | ≥ 40 |
| 2 | Mostrar mapa (`mapa`) | interruptor | No | Existe en el estado del formulario pero **no se usa** (vehículos no tienen dirección ni mapa) |

#### 6.4.3 Proveedores y servicios
Pasos: **1 Servicio · 2 Cobertura y características · 3 Contacto · 4 Publicar**. Sin precio ni fotos. Botón de contacto del listado: «Contactar».

| Paso | Campo | Tipo | Obligatorio | Valores / regla / mensaje de error |
|---|---|---|---|---|
| 1 | Título (`titulo`) | texto | Sí | ≥ 5 |
| 1 | Rubro (`rubro`) | selector | Sí | Catálogo «Servicios» (por defecto: Alquiler de equipos, Gastronomía y catering, Limpieza, Mantenimiento industrial, Seguridad, Talleres, Transporte de cargas, Transporte de personal). «Elegí el rubro.» |
| 1 | Descripción (`descripcion`) | texto largo | Sí | ≥ 40 |
| 2 | Cobertura (`cobertura`) | opciones | Sí | Localidad y alrededores, Toda Vaca Muerta. «Elegí la cobertura.» (`c_pcob`) |
| 2 | Provincia | selector | Sí | — |
| 2 | Localidad de la base | selector | Sí | «Elegí la localidad de la base.» |
| 2 | Disponibilidad (`disp`) | opciones | Sí | Guardias 24 h, Lunes a viernes, Por turnos. «Elegí la disponibilidad.» (`c_pdisp`) |
| 2 | Certificaciones (`cert`) | chips múltiples | No | ISO 9001, ISO 45001, Habilitada por operadoras, ART y seguros al día (`c_pcert`) |
| 2 | Características (`car`) | chips múltiples | No | Presupuesto sin cargo, Factura A, Atención de urgencias, Equipos propios, Personal capacitado, Garantía del trabajo, Movilidad propia (`c_pcar`) |

#### 6.4.4 Elegir categoría
Pantalla `Publicar-Categorias`: título «Publicar un aviso», subtítulo «Elegí la categoría donde querés publicar. Los avisos Simple son gratis.», pregunta «¿Qué querés publicar?» y cuatro tarjetas:

| Categoría | Descripción | Etiquetas |
|---|---|---|
| Empleos | Buscá personal para tu operación, obra o negocio. | Petróleo y gas · Construcción · Transporte y logística · Administración |
| Vivienda y hospedaje | Ofrecé casas, departamentos, habitaciones, hoteles o cabañas. | Alquiler de casas · Habitaciones · Hoteles y hosterías · Cabañas |
| Vehículos | Publicá camionetas, camiones, autos, SUV y motos. | Camionetas · Camiones · Autos · SUV · Motos |
| Proveedores y servicios | Mostrá tus servicios a las empresas de la zona. | Mantenimiento industrial · Transporte de personal · Catering · Talleres |

Una tarjeta de categoría desactivada en Configuración no se muestra (o se muestra con estado «Próximamente», estilo punteado que existe en el diseño: clase `is-soon`).

### 6.5 Vista previa del aviso
Panel lateral que se actualiza en vivo con los datos cargados. Según el tipo elegido se muestra como **fila** (Simple) o como **tarjeta** (Destacado y Premium), con fondo, borde y etiqueta del tipo, título, empresa, ubicación, salario y los cuatro metadatos del listado. Campos vacíos muestran «Sin elegir» o marcadores («Título del puesto», «Tu empresa»).

### 6.6 Pantalla final
«Aviso N.º {id}» + tipo + duración + canal de notificación. Acciones: «Ver mi aviso», «Publicar otro aviso», «Ir a mi panel». `newId` lo asigna el backend (correlativo por categoría o global; ver §10).

---

## 7. Cuenta del anunciante

### 7.1 Acceso (ingresar, crear cuenta, Gmail)
Tres pantallas con la misma estructura (`Cuenta-Acceso`, `-Registro`, `-Gmail`): tarjeta central con pestañas «Ingresar» y «Crear cuenta», botón «Continuar con Gmail» y enlace de vuelta al sitio.

| Flujo | Campos | Validaciones |
|---|---|---|
| Ingresar con clave | Email, Contraseña | Email con formato válido; contraseña **≥ 6** caracteres (prototipo). **[PROPUESTA]** En producción exigir ≥ 8 con letras y números, como pide «Ajustes» (§7.11) |
| Crear cuenta | Nombre y apellido, Email, Contraseña, Aceptar condiciones | Nombre obligatorio; email válido y **único**; contraseña ≥ 6 (ver arriba); casilla de condiciones obligatoria |
| Ingresar con Gmail | Cuenta de Google | Solo se aceptan direcciones `@gmail.com` en el prototipo. **[PROPUESTA]** En producción usar OAuth de Google (Google Identity) y aceptar cualquier cuenta de Google verificada [Q-04] |

Reglas:
- **Redirección con contexto:** si la URL trae `#publicar` (desde «Publicar aviso» sin sesión), tras ingresar se envía a `/cuenta/publicar/`; si no, a `/cuenta/`.
- Una cuenta recién creada se marca `nuevo = true` y ve el **panel vacío** (§7.2) hasta publicar su primer aviso.
- La sesión guarda: `nombre`, `email`, `empresa`, `via` («clave» | «google») y `nuevo`.
- **[PROPUESTA]** Verificación de email por enlace, bloqueo tras 5 intentos fallidos (15 min), recuperación de contraseña por mail (el panel ya tiene «Cambiar contraseña» que envía un mail), cierre de sesión con «Salir».
- El menú de cabecera muestra «Mi panel» cuando hay sesión (§4.4).

### 7.2 Estructura de la cuenta
Pantalla con **barra lateral** (en celular, menú desplegable) y área principal. Cabecera con título y descripción de la sección, avatar con las iniciales, campana de notificaciones con insignia de no leídas y «Salir».

| Sección | Ruta | Contador en el menú |
|---|---|---|
| Panel | `/cuenta/` | — |
| Publicar aviso | `/cuenta/publicar/` | — |
| Mis avisos | `/cuenta/avisos/` | total de avisos |
| Interesados | `/cuenta/interesados/` | interesados con estado «Nuevo» |
| Pagos | `/cuenta/pagos/` | pagos no acreditados (Pendiente o Rechazado) |
| Mi empresa | `/cuenta/empresa/` | — |
| Ayuda y consultas | `/cuenta/ayuda/` | — |
| Ajustes | `/cuenta/ajustes/` | — |
| Notificaciones | `/cuenta/notificaciones/` | no leídas (en la campana) |

Títulos y subtítulos: Panel «Hola, {nombre}» (cuenta nueva: «Tu cuenta está lista. Publicá tu primer aviso para empezar a recibir interesados.»); Publicar «Elegí la categoría y seguí con el formulario. Los avisos Simple son gratis.»; Mis avisos «Gestioná tus avisos por categoría: estado, vencimiento y acciones.»; Interesados «Todos los contactos que recibiste en tus avisos.»; Pagos «Los pagos de tus avisos Destacado y Premium.»; Mi empresa «Los datos que mostramos en tus avisos y tu verificación.»; Ayuda «Respuestas rápidas y contacto con el equipo de vacamuerta.co.»; Ajustes «Datos de acceso, contraseña, notificaciones y baja de la cuenta.»; Notificaciones «Mensajes que te enviamos desde la plataforma y el servicio de atención al cliente.»

**Código de aviso visible:** `VM-{n}` (por ejemplo `VM-2045`). **Código de pago:** `P-{n}` (por ejemplo `P-1044`). Ambos son correlativos globales y no se reutilizan [PROPUESTA].

### 7.3 Panel
- **Indicadores (KPIs)**, cada uno enlaza a su sección con filtro:
  | KPI | Cálculo | Destino |
  |---|---|---|
  | Avisos activos | cantidad de avisos en estado **Activa** | Mis avisos filtrado por Activa |
  | Interesados nuevos | contactos en estado **Nuevo** | Interesados filtrado por Nuevo |
  | Vistas de tus avisos | suma de `vistas` de todos los avisos | Mis avisos |
  | Pagos pendientes | suma de importes de pagos **no acreditados** (Pendiente + Rechazado) | Pagos |
- **Tarjetas por categoría:** nombre, «{n} avisos · {k} activos, {k} en revisión, {k} pausados, {k} vencidos, {k} rechazados, {k} borradores» o «Sin avisos todavía». Al hacer clic filtra Mis avisos por esa categoría (otro clic quita el filtro).
- **«Para hacer»** (lista de tareas pendientes generada, un renglón por ítem):
  - «Aviso rechazado» + título → botón «Corregir» (Mis avisos filtrado por Rechazada)
  - «Aviso vencido» + título → «Renovar»
  - «Borrador sin enviar» + título → «Completar»
  - «Pago pendiente de {importe}» + «{n} operaciones sin completar» → «Ver pagos»
  - «{n} interesados nuevos» + «Respondé rápido para no perder la oportunidad» → «Ver»
  - Vacío: mensaje de estado vacío.
- **Últimos interesados:** los 4 más recientes con nombre, código y título del aviso, fecha y estado (Nuevo, Respondido, Archivado).

### 7.4 Publicar aviso (dentro de la cuenta)
Tarjetas de categoría (solo las **activas** según «Categorías de mi empresa» §7.11) con nombre, descripción, etiquetas, leyenda «Tenés {n} avisos acá» / «Todavía no publicaste acá». Al elegir una se muestran los **precios y duración de cada tipo** de esa categoría (Simple, Destacado, Premium; lee la configuración del BackOffice §8.11) y el botón «Continuar con {categoría}» que abre el asistente (§6). Sin categoría elegida: «Elegí una categoría para continuar», deshabilitado.

### 7.5 Mis avisos
**Filtros:** Categoría (tarjetas del panel o selector), Estado (Activa, Pendiente de revisión, Pausada, Vencida, Rechazada, Borrador), búsqueda por texto sobre título y código. «Limpiar filtros». Contador «Mostrando {k} de {n} avisos».

**Fila de aviso**
| Dato | Detalle |
|---|---|
| Título y código | `VM-xxxx` |
| Categoría y tipo | Etiqueta Simple / Destacado / Premium (estilos distintos) |
| Estado | Chip con color: Activa (ok), Pendiente de revisión, Pausada, Vencida, Rechazada, Borrador |
| Características (hasta 5) | Texto «Etiqueta: valor» propio de cada categoría (ver abajo) |
| Fechas | Según estado (tabla siguiente) |
| Vistas e interesados | contador de vistas y cantidad de contactos |
| Motivo de rechazo | Solo en Rechazada: «Motivo del rechazo: …» |

**Características mostradas por categoría:** Empleos: Nivel de experiencia, Carga laboral, Presencialidad y ubicación, Salario. Vivienda: Modalidad, Tipo, Capacidad, Localidad, Tarifa. Vehículos: Kilometraje, Tipo de motor, Localidad, Precio. Proveedores: Rubro, Cobertura, Localidad, Disponibilidad.

**Fechas según estado**
| Estado | Texto 1 | Texto 2 |
|---|---|---|
| Activa | Publicado: {pub} | Vence: {ven} |
| Pausada | Publicado: {pub} | Vence: {ven} (pausado) |
| Vencida | Publicado: {pub} | Venció: {ven} |
| Pendiente | Enviado: {env} | Se publica al aprobarse |
| Rechazada | Enviado: {env} | Sin publicar |
| Borrador | Creado: {creado} | Sin enviar |

**Menú de acciones (tres puntos) por aviso**
| Acción | Aparece en estado | Efecto |
|---|---|---|
| Ver detalle | siempre | Panel lateral con todos los datos |
| Ver aviso publicado | Activa, Pausada | Abre la ficha pública |
| Editar | siempre | Abre el formulario de la categoría con los datos |
| Ver interesados ({n}) | siempre | Va a Interesados filtrado por ese aviso |
| Pausar aviso | Activa | Estado → Pausada (sale del listado; no corre el reloj de vencimiento, ver Q-07) |
| Reactivar aviso | Pausada | Estado → Activa |
| Republicar | Vencida | Estado → **Pendiente** (vuelve a revisión); si el tipo no es Simple, **genera un pago Pendiente** `P-n` por el precio vigente del tipo |
| Enviar a revisión | Borrador | Estado → Pendiente, `env = hoy` |
| Reenviar a revisión | Rechazada | Estado → Pendiente, `env = hoy`. **No se vuelve a cobrar** (FAQ) |
| Eliminar aviso | siempre | Pide confirmación en un segundo clic («Confirmar eliminación»). Elimina de la cuenta (borrado lógico) y también sus interesados |
El menú se cierra con `Esc` o clic afuera.

**Detalle del aviso (panel lateral):** título, código, categoría, tipo, estado, vistas, interesados, fechas (según estado), «Creado», características y el motivo de rechazo si existe; acciones «Editar», «Ver aviso publicado», «Ver interesados».

### 7.6 Importar avisos por categoría
Botón «Importar avisos» (o «Importar avisos a {categoría}» si hay una filtrada). Se abre un panel.

1. **Elegir categoría** (selector). Obligatorio.
2. **Descargar plantilla** CSV (UTF-8 con BOM, cabecera y 2 filas de ejemplo).
3. **Subir archivo**: solo `.csv` o `.txt`, **máx. 1 MB**, **máx. 200 filas** por importación (el resto se ignora y se informa). Se detecta separador coma o punto y coma, comillas dobles, saltos de línea dentro de campos. Los encabezados se normalizan (minúsculas, sin acentos, no alfanuméricos → `_`) y admiten alias: `tipo_de_aviso`→`tipo_aviso`, `km`/`kilometros`→`kilometraje`, `motor`→`tipo_motor`, `nivel`→`nivel_experiencia`, `carga`→`carga_laboral`, `ubicacion`/`presencialidad_y_ubicacion`→`presencialidad`.
4. **Vista previa** de las primeras 8 filas con «Listo para importar» o «Falta corregir: …». Resumen: «{n} filas listas para importar y {k} filas con errores».
5. **Importar** crea los avisos válidos como **Borrador** (no se publican ni cobran); el usuario debe revisarlos y enviarlos a revisión uno por uno. Mensaje: «Se importaron {n} avisos en {categoría} como borrador. Revisalos y enviá cada uno a revisión.»

| Categoría | Columnas | Obligatorias |
|---|---|---|
| Empleos | titulo, descripcion, nivel_experiencia, carga_laboral, presencialidad, salario, tipo_aviso | titulo, presencialidad |
| Vivienda | titulo, descripcion, modalidad, tipo, capacidad, localidad, tarifa, tipo_aviso | titulo, modalidad, tipo, localidad |
| Vehículos | titulo, descripcion, kilometraje, tipo_motor, localidad, precio, tipo_aviso | titulo, localidad |
| Proveedores | titulo, descripcion, rubro, cobertura, localidad, disponibilidad, tipo_aviso | titulo, rubro, localidad |

Reglas: `tipo_aviso` ∈ {Simple, Destacado, Premium} (sin distinguir mayúsculas ni acentos); vacío → Simple; otro valor → error «tipo de aviso no válido». Si faltan columnas obligatorias en el archivo: «Al archivo le faltan estas columnas: …» y no se procesa. Archivo vacío: «El archivo está vacío.» Extensión inválida: «Por ahora se importan archivos CSV. En Excel: Archivo > Guardar como > CSV.» Más de 1 MB: «El archivo pesa más de 1 MB.»
**[PROPUESTA]** El backend revalida **todo** (no confiar en la vista previa del cliente), aplica además las reglas del formulario completo (por ejemplo ≥ 5 caracteres de título) y devuelve un informe por fila. Los avisos importados que lleven tipo pago generan el cobro al **enviarse a revisión**, no al importarse.

### 7.7 Interesados
Lista de todos los contactos recibidos, más recientes primero. Las eliminaciones de aviso ocultan sus contactos.

**Filtros:** Categoría, Aviso, Estado (Nuevo, Respondido, Archivado), búsqueda en nombre y mensaje. Contador «Mostrando {k} de {n} interesados».
**Fila:** nombre, código y título del aviso, categoría, fecha, medio («WhatsApp» o «mail»), mensaje, estado.
**Acciones (menú):**
| Acción | Efecto |
|---|---|
| Responder por mail | Abre `mailto:{mail}?subject=Re: {título del aviso}` |
| Escribir por WhatsApp | Solo si hay teléfono: `https://wa.me/{teléfono}` (formato internacional sin `+`, por ejemplo `5492990000001`) |
| Marcar como respondido | Estado → Respondido (oculto si ya lo está) |
| Archivar / Desarchivar | Archivado ↔ Nuevo |
| Ver aviso | Va a Mis avisos buscando por el código del aviso |
Estado vacío: «Todavía no recibiste interesados. Cuando alguien contacte un aviso tuyo, lo vas a ver acá.» / «No hay interesados con esos filtros.»

### 7.8 Pagos
- **Resumen:** «Pagado» (suma de acreditados), «Pendiente» (suma de no acreditados), «n» operaciones.
- **Fila:** `P-n`, fecha, medio de pago, importe (`$ 45.000`), concepto «Aviso {tipo} · VM-xxxx · {título}», estado.
- **Estados del anunciante:** **Pagado** (acreditado), **Pendiente** (generado, sin completar; medio «Pendiente de elegir»), **Rechazado** (el medio lo rechazó).
- **Acciones:** «Pagar ahora» (Pendiente) o «Reintentar pago» (Rechazado) → lleva al checkout; «Comprobante» (solo Pagado) → descarga PDF.
- **Medios de pago:** Mercado Pago, Transferencia bancaria, Tarjeta de crédito o débito.
- Al pagar, el aviso pasa a revisión (el diseño: «El aviso pasa a revisión»).
- **[BRECHA]** No hay pantallas de checkout ni de carga del comprobante de transferencia; ver §9.4, Q-03 y Q-15.

### 7.9 Mi empresa o negocio
Formulario de datos de la empresa y bloque de verificación.

| Campo | `campo` | Tipo | Obligatorio | Regla / mensaje |
|---|---|---|---|---|
| Nombre comercial | `nombre` | texto | Sí | «Escribí el nombre comercial.» |
| Razón social | `razon` | texto | Sí | «Escribí la razón social.» |
| CUIT | `cuit` | texto | Sí | 11 dígitos (acepta guiones). «El CUIT tiene que tener 11 números.» **[PROPUESTA]** validar dígito verificador |
| Rubro o actividad | `rubro` | texto | Sí | «Escribí el rubro o la actividad.» |
| Descripción | `desc` | texto largo | No | Máx. **600** caracteres, contador «n de 600 caracteres» |
| Logo | `logo` | imagen | No | PNG, JPG, SVG o WebP, **≤ 2 MB**. Errores: «El logo tiene que ser una imagen PNG, JPG, SVG o WebP.» / «El logo pesa más de 2 MB. Probá con una imagen más liviana.» Acciones «Cargar/Cambiar logo» y «Quitar» |
| Provincia | `provincia` | selector | No | 24 provincias argentinas (por defecto Neuquén) |
| Localidad | `localidad` | texto | No | — |
| Dirección | `direccion` | texto | No | Alimenta el mapa |
| Persona de contacto | `contacto` | texto | No | Por defecto el nombre del usuario |
| Email de contacto | `mail` | email | Sí | `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$` «Escribí un email válido.» |
| WhatsApp | `wa` | teléfono | Sí | ≥ 8 dígitos con código de área. «Escribí un WhatsApp válido, con código de área.» |
| Sitio web | `web` | url | No | — |
| Redes: Instagram, LinkedIn, X, YouTube, TikTok | `ig`, `li`, `x`, `yt`, `tk` | texto | No | Usuario o URL |

- **Mapa** embebido de Google con `dirección, localidad, provincia, Argentina`; zoom 16 si hay dirección, 13 si solo localidad, 7 si solo provincia. Enlace «Abrir en Google Maps».
- Guardar: valida todos los obligatorios a la vez; si falla, «Revisá los campos marcados: faltan datos obligatorios.»; si pasa, «Cambios guardados.»
- **Verificación de empresa:**
  | Estado | Texto | Botón |
  |---|---|---|
  | Sin verificar | «Una empresa verificada muestra una insignia en sus avisos y genera más confianza. Completá CUIT y razón social para solicitarla.» | «Solicitar verificación» (exige CUIT válido y razón social; si no: «Completá el CUIT y la razón social para pedir la verificación.») |
  | En revisión | «Recibimos tu solicitud. Revisamos los datos y te avisamos por mail.» | «Solicitud enviada» (deshabilitado) |
  | Verificada | Insignia «Empresa verificada» en avisos y listados | — |
  El BackOffice (§8.8) aprueba o rechaza. **[PROPUESTA]** Documentación a adjuntar: constancia de CUIT y de AFIP/ARCA; ver Q-06.
- Seguridad: bloque con «Cambiar contraseña» (envía un mail) y «Vincular cuenta de Gmail» (simulado en el prototipo).

### 7.10 Ayuda y consultas
- **Preguntas frecuentes** (acordeón, una abierta a la vez): «¿Cuánto tarda en publicarse mi aviso?», «¿Qué diferencia hay entre Simple, Destacado y Premium?», «¿Cómo pauso o renuevo un aviso?», «Mi aviso fue rechazado, ¿qué hago?», «¿Cómo recibo a los interesados?», «¿Cómo pago un aviso Destacado o Premium?». Las respuestas están en la maqueta; deben ser editables [BRECHA: no hay administración de FAQ, ver §13].
- **Enviar una consulta:** Asunto (Mi aviso no se publica, Pagos y comprobantes, Interesados y contactos, Mi cuenta y mis datos, Otra consulta), Aviso relacionado (opcional, lista de sus avisos), Mensaje (**≥ 10 caracteres**, «Contanos tu consulta con un poco más de detalle.»). Éxito: «Consulta enviada. Te respondemos por mail.»
- Nota: «También podés escribirnos a soporte@vacamuerta.co. Respondemos de lunes a viernes, de 9 a 18 h.»
- **Mis consultas:** lista con asunto, fecha, aviso, mensaje y estado (**Abierta**, **Respondida**). Vacío: «Todavía no enviaste consultas.»
- **[BRECHA]** El BackOffice no tiene bandeja de consultas. Las respuestas del «Soporte» llegan como notificaciones con origen «Atención al cliente» (§7.12). Hace falta definir dónde responde el equipo (Q-11).

### 7.11 Ajustes
| Bloque | Campos y reglas |
|---|---|
| Datos de acceso | Nombre y apellido (obligatorio: «Ingresá tu nombre y apellido.»), Email (obligatorio y con formato: «Ingresá tu email.» / «Revisá el email: tiene que tener formato nombre@dominio.com.»). Éxito: «Guardamos los datos de tu cuenta.» |
| Contraseña (solo si accede con clave) | Actual, Nueva, Repetir. Reglas en orden: actual obligatoria («Ingresá tu contraseña actual.»); nueva ≥ 8 con letras y números («La contraseña nueva necesita 8 caracteres o más, con letras y números.»); distinta de la actual; coincide con la repetición («Las contraseñas nuevas no coinciden.»). Éxito: «Cambiaste tu contraseña.» Con Gmail se oculta |
| Categorías de mi empresa | Interruptores por categoría (Empleos, Vivienda y hospedaje, Vehículos, Proveedores y servicios). Las desactivadas **no aparecen al publicar ni al importar**; los avisos ya publicados no cambian. **Debe quedar al menos una activa:** «Tiene que quedar al menos una categoría activa.» |
| Notificaciones por mail | «Nuevo interesado» (activo), «Cambios de estado de tus avisos» (activo), «Pagos y comprobantes» (activo). Se guardan al instante |
| Recordatorios | «Avisos por vencer» (3 días antes, con acceso para republicar), «Pagos pendientes» (si hay un Destacado o Premium sin pagar), «Interesados sin responder» (> 48 h). Por defecto activos |
| Noticias de vacamuerta.co | «Recibir noticias de vacamuerta.co» (por defecto **desactivado**; requiere consentimiento) |
| Eliminar cuenta | «Se eliminan tu cuenta, tus avisos y los datos de tu empresa. Los pagos realizados se conservan por obligaciones fiscales. Esta acción no se puede deshacer.» Se confirma escribiendo **ELIMINAR** (exacto) y botón «Eliminar definitivamente». Cierra la sesión |

### 7.12 Notificaciones (campana)
Bandeja interna con insignia de no leídas en la cabecera.
- **Origen** (filtro): «Plataforma» (automáticas) y «Atención al cliente» (humanas).
- **Filtros:** Todas / Sin leer; por origen. Contador «{n} notificaciones sin leer de {total}.»
- **Acciones:** «Marcar como leída/no leída», «Eliminar», «Marcar todas como leídas» (deshabilitado si no hay sin leer) y un **botón de acción** por mensaje que navega a la sección (Ayuda, Mis avisos con el código, Pagos, Mi empresa).
- **Plantillas de notificación detectadas** (ver también §13.1): consulta respondida, aviso por vencer, pago pendiente, aviso rechazado con motivo, novedad de la plataforma, comprobante acreditado, completar datos de la empresa, bienvenida (cuenta nueva).

---

## 8. BackOffice (panel de administración)

Aplicación aparte (`/admin/`, **[PROPUESTA]** en un subdominio `admin.vacamuerta.co`, no indexable, con `noindex`). Es una sola app con las secciones: Panel, Publicaciones, Contactos, Anunciantes, Pagos recibidos, Configuración del sitio y Usuarios del BackOffice. Las pantallas BO-01…BO-30 del inventario (§3) son estados de esa misma app.

### 8.1 Acceso
| Campo | Regla | Mensaje |
|---|---|---|
| Email | `^[^\s@]+@[^\s@]+\.[^\s@]+$` | «Escribí un email válido, por ejemplo nombre@vacamuerta.co.» |
| Clave | ≥ 8 caracteres | «La clave debe tener 8 o más caracteres.» |

- Botón «Mostrar/Ocultar» para la clave; `Enter` envía el formulario.
- El error marca el campo correspondiente (`is-invalid`).
- Tras ingresar se muestra el Panel; el email queda visible en la cabecera; «Salir» cierra la sesión y limpia estados abiertos.
- **[PROPUESTA]** En el prototipo cualquier credencial válida en formato entra. En producción: autenticación contra la tabla de usuarios BackOffice, hash (argon2/bcrypt), bloqueo tras 5 intentos fallidos, 2FA para SuperAdmin y Administrador, expiración de sesión (8 h inactividad), registro de auditoría (§10.3).
- Usuarios `on = false` no pueden ingresar.

### 8.2 Estructura general
- Cabecera con título y subtítulo por sección, fecha de «hoy» y email del usuario.
- Menú lateral: Panel, Publicaciones (con insignia de **pendientes de revisión**, se oculta si es 0), Contactos, Anunciantes, Pagos, Configuración, Usuarios.
- **Menús de acciones** (tres puntos): se posicionan junto al botón, se cierran con `Esc`; las acciones destructivas piden **segundo clic de confirmación** (el texto cambia a «Confirmar…» y el botón se pinta de alerta).
- Mensajes de confirmación (toast) tras cada acción, 2,6 s.

| Sección | Título | Subtítulo |
|---|---|---|
| Panel | Panel | Un vistazo a la actividad del sitio en el período elegido y a lo que necesita atención hoy. |
| Publicaciones | Publicaciones | Revisá, aprobá, pausá o rechazá los avisos de todas las categorías. |
| Contactos | Contactos | Todos los contactos que recibieron los avisos, en el período elegido. |
| Anunciantes | Anunciantes | Empresas y particulares que publican en el sitio. |
| Pagos | Pagos recibidos | Cobros por avisos Destacados y Premium, con su estado de acreditación. |
| Configuración | Configuración del sitio | Elegí una sección del sitio y editá lo que le corresponde: localidades, categorías, tipos y combos. |
| Usuarios | Usuarios del BackOffice | Quién puede ingresar a este panel y con qué rol. |

### 8.3 Selector de período (Panel y Contactos)
Opciones: **Hoy, Ayer, Últimos 7 días, Últimos 30 días** (por defecto), **Personalizado, Histórico**. Muestra el texto del rango («Últimos 30 días · del dd/mm/aaaa al dd/mm/aaaa»).

- Cálculo con días enteros respecto de «hoy»: Hoy = 0; Ayer = 1; 7 días = 0–6; 30 días = 0–29; Personalizado = entre «Hasta» y «Desde»; Histórico = todo.
- Personalizado: dos campos fecha (`max = hoy`). Errores: «Elegí las dos fechas.», «La fecha “Desde” no puede ser posterior a “Hasta”.», «No se pueden elegir fechas futuras.». Con error no se filtra.
- **[PROPUESTA]** El filtro por período se resuelve en el servidor en zona horaria `America/Argentina/Buenos_Aires` y los límites son inclusivos de día completo.

### 8.4 Panel
**Tarjetas (KPIs)**
| Tarjeta | Valor | Nota | Destino |
|---|---|---|---|
| Contactos generados (destacada) | contactos del período | «{n} avisos contactados · {período} · ver listado» | Contactos |
| Avisos nuevos | avisos con antigüedad dentro del período | «{período} · de {total} avisos en total» | Publicaciones |
| Cobrado | suma de pagos **Acreditado** dentro del período | «{período} · {importe} por acreditar» (suma de Pendiente del período) | Pagos |
| Pendientes de revisión | cantidad de avisos en **Pendiente** (global, no depende del período) | «Ahora · esperan aprobación» / «Ahora · todo al día» | Publicaciones filtrado por Pendiente |
| Avisos activos | avisos en **Activa** (global) | «Ahora · de {total} avisos en total» | Publicaciones filtrado por Activa |
| Anunciantes | total de anunciantes | «{n} nuevos en el período · {k} verificados» | Anunciantes |

**Pendientes de revisión** (hasta 5, los más antiguos primero): título, «Sección · Anunciante», botón «Aprobar» y menú: Aprobar y publicar, Rechazar, Ver detalle, Editar aviso. Si no hay: estado vacío «todo al día».
**Últimos contactos:** los 8 más recientes del período, con enlace «Ver todos» a Contactos.
**Últimos pagos:** los 5 más recientes del período; nota «Los cinco más recientes del período (de {n}).» o «Los movimientos del período.».

### 8.5 Publicaciones
**Listado**
- Filtros: búsqueda (referencia `AV-0001`, título, anunciante, localidad, sección), Categoría (secciones activas e inactivas, estas con «(inactiva)»), Estado (Pendiente, Activa, Pausada, Vencida, Rechazada), Plan (Simple, Destacado, Premium).
- Columnas: referencia, título y «Sección · Localidad · {n} contactos», anunciante, plan (chip), estado (chip), fecha de publicación, menú.
- Contador «{k} publicaciones de {n}».
- **Estados BackOffice:** Pendiente, Activa, Pausada, Vencida, Rechazada. («Borrador» solo existe del lado del anunciante, §7.5.)

**Reglas de cambio de estado (acciones rápidas)**
| Estado actual | Acción 1 | Acción 2 | Efecto sobre `vence` |
|---|---|---|---|
| Pendiente | Aprobar aviso → **Activa** | Rechazar aviso → **Rechazada** | Aprobar: `vence = hoy + 30 días` (el prototipo fija 30; **[PROPUESTA]** usar la duración del tipo contratado, §8.11). Rechazar: `—` |
| Activa | Pausar aviso → **Pausada** | — | sin cambio |
| Pausada | Reactivar aviso → **Activa** | — | Activa recalcula `vence = hoy + 30` según el prototipo (ver Q-07) |
| Vencida | Renovar 30 días → **Activa** | — | `vence = hoy + 30` |
| Rechazada | Restaurar aviso → **Pendiente** (vuelve a revisión) | — | `vence = —` |

Cualquier cambio a Pendiente o Rechazada deja `vence = —`; a Activa fija `vence = hoy + 30`.

**Menú del aviso:** Ver detalle · Ver contactos ({n}) · Ver aviso publicado (solo si está **Activa**; abre `vacamuerta.co/aviso/{AV-xxxx}`; deshabilitado con tooltip «Solo los avisos activos tienen ficha pública (este está {estado})») · Editar aviso · acción de estado 1 · acción de estado 2 (si hay) · Eliminar aviso (doble confirmación: «Confirmar: eliminar para siempre»; no se puede deshacer — **[PROPUESTA]** borrado lógico con motivo y auditoría).

**Detalle (panel lateral):** referencia, título, «Sección · Localidad», anunciante, fecha de publicación, vencimiento, vistas, contactos, email y teléfono del anunciante; selectores de **Estado** y **Plan** (cambian con botón «Guardar cambios», que avisa «Tenés cambios sin guardar.»; si el estado pasa a Activa recalcula `vence`; si pasa a Pendiente/Rechazada lo limpia); lista de los primeros 10 contactos; «Exportar contactos (CSV)»; «Editar»; «Ver todos los contactos»; «Eliminar aviso».
**[PROPUESTA]** Al rechazar, el moderador debe cargar el **motivo** (el panel del anunciante muestra «Motivo del rechazo: …», §7.5) y se envía mail. **[BRECHA]** El diseño del BackOffice no incluye el campo de motivo de rechazo.

### 8.6 Editar aviso (BackOffice)
Pantalla completa con **todos los campos que cargó el anunciante** y los de gestión. Subtítulo «{Sección} · publicado el {fecha} · {estado}». Los campos mostrados dependen de la sección (`emp`, `viv`, `veh`, `prv`, o `cat` genérica para una sección creada en Configuración).

**Campos de gestión (siempre):** Sección, Anunciante (lista), Plan (Simple/Destacado/Premium), Estado (Pendiente/Activa/Pausada/Vencida/Rechazada), Vencimiento (`dd/mm/aaaa` o `—`).

**Campos comunes:** Título (≥ 5), Descripción (≥ 40, contador «{n} caracteres · mínimo 40»), Provincia o región + Localidad (ocultas si el empleo es **Remoto**), Nombre de la empresa o razón social, Mail, Teléfono, Recibir por mail / WhatsApp, Mapa.

**Campos por sección**
| Sección | Campos específicos |
|---|---|
| Empleos («Puesto y beneficios») | Categoría, Sector, Nivel de experiencia, Carga laboral, Presencialidad, Beneficios (texto por línea y chips), Tipo de salario (A definir / Valor fijo / Rango), Moneda, Importe (desde/hasta), Ocultar nombre de empresa, Redirigir a la web de la empresa + URL, Solicitar CV, Preguntas (hasta 5) |
| Vivienda («Datos del inmueble o alojamiento») | Categoría, Subcategoría, Modalidad, Capacidad, Dormitorios, Camas, Servicios (chips), Precio y moneda, Preguntas, Fotos, Mapa |
| Vehículos («Datos del vehículo») | Tipo de vehículo, Modalidad, Condición, Año, Kilometraje, Tipo de motor, Características (chips), Precio y moneda, Fotos |
| Proveedores («Datos del servicio») | Tipo de servicio (rubro), Cobertura, Disponibilidad, Certificaciones y Características (chips), Fotos |

**Validaciones** (se evalúan todas al guardar; si hay errores se muestra «Revisá {n} campos antes de guardar.» y se marcan)
| Campo | Regla | Mensaje |
|---|---|---|
| Título | ≥ 5 caracteres | «Escribí el título del aviso (mínimo 5 caracteres).» |
| Descripción | ≥ 40 | «La descripción necesita al menos 40 caracteres.» |
| Categoría (emp, viv, cat) | obligatoria | «Elegí una categoría.» |
| Sector / Subcategoría | obligatoria si la categoría tiene subs | «Elegí un sector.» / «Elegí una subcategoría.» |
| Tipo de vehículo | obligatorio | «Elegí el tipo de vehículo.» |
| Año (veh) | `^\d{4}$`, 1980 ≤ año ≤ año actual | «Escribí el año del vehículo.» / «Escribí un año entre 1980 y {año}.» |
| Kilometraje (veh) | entero 0–500000 (acepta puntos y espacios) | «Escribí el kilometraje.» / «Escribí un kilometraje entre 0 y 500000.» |
| Tipo de servicio (prv) | obligatorio | «Elegí el tipo de servicio.» |
| Nivel, Carga, Presencialidad (emp) | obligatorios | «Elegí un nivel de experiencia.» / «Elegí la carga laboral.» / «Elegí la presencialidad.» |
| Dirección del mapa | obligatoria salvo «sin mapa» | «Escribí la dirección o una referencia para ubicar el pin.» |
| Provincia / Localidad | obligatorias si se muestra | «Elegí una provincia o región.» / «Elegí una localidad.» |
| Importe desde | > 0 si hay importe | «Escribí el importe.» / «Escribí el importe desde.» / «Escribí el precio.» |
| Importe hasta (Rango) | > 0 y ≥ desde | «Escribí el importe hasta.» / «El importe hasta no puede ser menor al desde.» |
| Nombre | obligatorio | «Escribí el nombre de la empresa.» / «Escribí el nombre.» |
| Mail | `^\S+@\S+\.\S+$` | «Escribí un mail válido, por ejemplo nombre@empresa.com.» |
| Teléfono | ≥ 8 dígitos | «Escribí un teléfono con código de área.» |
| Recepción | al menos mail o WhatsApp (salvo empleo con redirección) | «Elegí al menos una forma de recibir postulaciones.» / «…consultas.» |
| URL de redirección | `^https?://\S+\.\S+` | «Escribí la dirección completa, que empiece con https://.» |
| Preguntas | si están activas, ≥ 1 no vacía; máx. 5 | «Escribí al menos una pregunta o apagá esta opción.» |
| Vencimiento | `dd/mm/aaaa` o `—` | «Escribí la fecha como dd/mm/aaaa, o — si no vence.» |

Reglas adicionales:
- Cambiar la **Sección** reinicia los campos específicos con valores por defecto de esa sección.
- Cambiar Provincia selecciona la primera localidad activa de esa provincia; cambiar Categoría selecciona su primera subcategoría.
- Si el estado es Activa o Pausada y el vencimiento está en `—`, se completa con hoy + 30.
- **Redirigir a la web** (solo empleo): oculta/deshabilita «Solicitar CV» y «Preguntas».
- Las opciones de cada selector salen de las listas de Configuración (§8.10); si el valor guardado ya no está en la lista, se conserva y se muestra igual.
- **Fotos** (viv, veh, prv, y genérica): máx. **10** (`MAXF`), JPG/PNG/WebP, ≤ **5 MB** cada una. Acciones: agregar (múltiple), eliminar, mover a la izquierda/derecha, «Hacer principal». Mensajes: «{n} fotos agregadas · {k} archivos omitidos (solo JPG, PNG o WebP de hasta 5 MB) · máximo 10 fotos. Se aplica al guardar los cambios.», «No se agregó ninguna foto: …», «Llegaste al máximo de 10 fotos: eliminá alguna para agregar otra.». **Discrepancia:** el formulario del anunciante permite hasta 20 fotos (§6.4) — Q-10.
- **Mapa (pin):** alterna «Sin mapa» (empleo lo trae activado). Modos: clic o flechas del teclado sobre el mapa (paso 3 %); pegar **link de Google Maps o coordenadas** (`lat, lng`; reconoce `!3d…!4d…`, `@lat,lng`, `?q=`, `ll`, `center`, `destination`, etc.). Errores: «Pegá el link de Google Maps o las coordenadas.», «Ese es un link corto y no trae las coordenadas. Abrilo en Google Maps y copiá el link largo de la barra de direcciones.», «No encontré coordenadas en ese texto…», «Las coordenadas están fuera de rango (latitud entre -90 y 90, longitud entre -180 y 180).». Aviso «Ojo: queda lejos de {localidad}» si dista > 0,7° del centro de la localidad. «Centrar» restablece. Muestra «Latitud … · Longitud …» y enlace «Abrir en Google Maps». **[PROPUESTA]** Guardar `lat`/`lng` como columnas numéricas y la dirección escrita.
- Botones: «Guardar cambios» y «Cancelar». Éxito: «Cambios guardados en el aviso.»
- **[BRECHA]** El diseño no muestra historial de cambios ni quién editó. Ver §10.3 (auditoría).

### 8.7 Contactos
**Contactos globales (sección Contactos)**
- Período (§8.3). Tarjetas: **Total**, **Avisos con contacto**, **Con mail**, **Con teléfono** (calculados sobre el filtro vigente).
- Filtros: búsqueda libre (nombre, mail, teléfono, mensaje, medio, referencia, aviso), Sección, Medio (distintos medios presentes), «Limpiar filtros».
- Tabla: Fecha, Contacto (nombre), Mail, Teléfono, Medio, Aviso (referencia + título, abre los contactos de ese aviso), menú.
- Paginación «Mostrar 25 más» (inicial 25). Contador «Mostrando {k} de {n} contactos ({m} en el período). El CSV incluye todos los que cumplen los filtros.»
- **Exportar CSV** de todo lo filtrado: archivo `contactos-{rango}.csv` (BOM UTF-8). Cabecera exacta: `Fecha,Ref. aviso,Aviso,Nombre,Email,Teléfono,Medio,Mensaje`; todas las celdas entrecomilladas, `"` duplicadas; los valores `—` salen vacíos. Sin filas: «No hay contactos para exportar.»; éxito: «Exportación lista: {n} contactos.»
- Estados vacíos: «No hubo contactos en este período.» / «No hay contactos con esos filtros.»

**Contactos de un aviso:** encabezado con título, «AV-xxxx · Sección · Localidad», total, vistas, estado y anunciante; búsqueda por texto, filtro por medio, contador, exportar CSV (`contactos-{idAviso}.csv`), botón «Volver a Contactos / Volver al Panel / Cerrar» según desde dónde se abrió. Vacío: «Este aviso todavía no recibió contactos.»

**Menú del contacto:** Ver detalle · Ver CV (deshabilitado salvo postulaciones con CV; tooltip «Solo las postulaciones con CV de los avisos de empleo tienen CV.») · Ver respuestas a las preguntas (deshabilitado si el aviso no hace preguntas; «Este aviso no hace preguntas a quien se contacta.»).
**Cajón de detalle (3 pestañas):** *Detalle* (nombre, mail, teléfono, medio, fecha, aviso, referencia, sección, mensaje y botón «Ver contactos del aviso»), *CV* (archivo, tamaño, visor/descarga; solo empleo con medio «Postulación con CV»), *Respuestas* (pregunta/respuesta, solo si el aviso tiene preguntas).

**Medios de contacto por sección** (para el campo `medio`): Empleos: Postulación con CV, Email, WhatsApp. Vivienda y Vehículos: WhatsApp, Teléfono, Email. Proveedores: Pedido de presupuesto, Email, Teléfono. Un contacto por WhatsApp/Teléfono trae teléfono y no mail; por Email trae mail y no teléfono; «Postulación con CV» y «Pedido de presupuesto» traen ambos.
**[PROPUESTA]** El backend registra un `Contacto` por cada formulario enviado (ficha de empleo, de vivienda, etc.) y por cada clic en «WhatsApp» de los tipos que lo permiten; los CV se guardan en almacenamiento privado con URL firmada de corta duración; solo Administrador, Moderador y Soporte los ven (datos personales, ver §14 Privacidad).

### 8.8 Anunciantes
- Filtros: búsqueda (nombre, email, localidad), Tipo (Empresa, Particular), Estado (Activo, Suspendido).
- Columnas: nombre y «Tipo · Localidad», email, teléfono, cantidad de avisos, **Verificación** (chip «Verificado»/«Sin verificar»), estado (chip), fecha de alta, menú. Contador «{k} anunciantes de {n}».
- **Acciones:** Ver avisos (va a Publicaciones con la búsqueda por el nombre) · Verificar / Quitar verificación · **Suspender** / **Reactivar** (Activo ↔ Suspendido).
- Mensajes: «{nombre} quedó verificado.», «Se quitó la verificación a {nombre}.», «{nombre} quedó suspendido.», «{nombre} volvió a estar activo.»
- **[PROPUESTA]** Suspender impide ingresar y publicar, y pausa sus avisos activos (a definir, Q-14). La verificación se concede tras la solicitud del anunciante (§7.9) y deja constancia del documento revisado.
- Tipo de anunciante: lista configurable «Empresa / Particular» (Configuración → combos «Anunciantes»).

### 8.9 Pagos recibidos
- **Tarjetas:** Cobrado (suma de Acreditado y cantidad), Pendiente de acreditar, Reembolsado, Ticket promedio (promedio de **todos** los pagos mostrados, sobre {n} pagos).
- Filtros: búsqueda (nro. de pago, anunciante, concepto), Estado (Acreditado, Pendiente, Reembolsado), Método (lista «Métodos de pago»).
- Columnas: Nro. (`PG-1051…`), fecha, anunciante, concepto («Aviso Premium · 30 días», «Renovación Destacado · 30 días»), método, monto (`$ 45.000`), estado, acción. Contador «{k} pagos de {n} · {importe} en la vista».
- **Estados BackOffice:** **Pendiente** → *Acreditar* → **Acreditado** → *Reembolsar* → **Reembolsado** (final, sin acción). Mensajes: «Pago {nro} acreditado.» / «Pago {nro} marcado como reembolsado.»
- Menú: Ver avisos del anunciante · Acreditar pago (si Pendiente) · Marcar como reembolsado (si Acreditado).
- **Exportar CSV** (`pagos-recibidos.csv`): `Pago,Fecha,Anunciante,Concepto,Método,Monto (ARS),Estado` con lo filtrado.
- **Relación con el panel del anunciante (§7.8):** Pendiente (BO) ≈ «Pendiente»/«Pagado» pendiente de acreditación; Acreditado ≈ «Pagado»; el estado «Rechazado» del anunciante **no existe en el BackOffice** [BRECHA] → **[PROPUESTA]** agregar el estado **Rechazado/Fallido** al BackOffice.
- **[PROPUESTA]** Acreditar un pago de un aviso Pendiente puede dispararlo a revisión; reembolsar un pago debe pausar o vencer el aviso (definir en Q-03). Los pagos con Mercado Pago se acreditan solos por webhook; la transferencia se acredita manualmente (esta pantalla) contra el comprobante.

### 8.10 Configuración del sitio
Es el **único origen de verdad de listas, combos y tipos de aviso**: lo que se edita acá se refleja en los formularios públicos, los filtros, el formulario de publicar y el panel del anunciante (doc `config/listas`: `lists` y `tipos`).

**Selector de sección** (fichas): *Todas* + las 4 secciones (las inactivas se muestran atenuadas «· inactiva»). Al elegir una sección solo se ven las pestañas que le corresponden.
| Selección | Pestañas |
|---|---|
| Todas | Secciones del sitio · Localidades · Categorías y subcategorías · Tipos de vehículos · Tipos de aviso · Todos los combos |
| Empleos | Localidades · Categorías y sectores · Tipos de aviso · Combos de empleo |
| Vivienda y hospedaje | Localidades · Categorías y subcategorías · Tipos de aviso · Combos de vivienda |
| Vehículos | Localidades · Tipos de vehículos · Tipos de aviso · Combos de vehículos |
| Proveedores y servicios | Localidades · Tipos de servicios · Tipos de aviso · Combos de proveedores |

**Comportamiento común de las listas editables:** cada fila tiene nombre editable en línea (se guarda al salir del campo; vacío → «Sin nombre»), interruptor **Activo/Inactivo** (inactivo = deja de ofrecerse, **no se borra**), **Subir/Bajar** para reordenar, **Eliminar** con doble confirmación, y alta al final con «Nueva …». Errores: «Escribí un nombre antes de agregar.» y ««{texto}» ya existe en esta lista.» (comparación sin acentos ni mayúsculas, dentro de la misma lista/filtro). Los elementos con `lock` (por ejemplo «Otra», «Indistinto», la provincia «Vaca Muerta», el SuperAdmin) o `fixed` (las 4 secciones iniciales) no se pueden eliminar. Los cambios se persisten en el servidor con debounce de ~600 ms y llegan a los formularios públicos.

**Pestañas**
1. **Secciones del sitio** — renombrar, reordenar, activar/desactivar y crear nuevas. Cada fila muestra «{n} avisos». **No se puede eliminar una sección con avisos publicados:** ««{sección}» tiene avisos publicados. Desactivala en lugar de eliminarla.» Al eliminar una sección sin avisos se eliminan sus categorías y subcategorías. Secciones predefinidas: `emp` Empleos, `viv` Vivienda y hospedaje, `veh` Vehículos, `prv` Proveedores y servicios (y las creadas usan el tipo genérico `cat`). Una sección **inactiva** no se ofrece en el sitio ni al publicar; sus avisos y su configuración se conservan.
2. **Localidades** — dos paneles: **Provincias y regiones** (Vaca Muerta [fija], Neuquén, Río Negro, Mendoza, La Pampa) y las **Localidades de la provincia elegida**. «Vaca Muerta» contiene «Indistinto» (fijo); el resto incluye «Otra» (fija) para que el anunciante escriba una localidad. Seed de localidades: Neuquén (Añelo, Centenario, Cutral Co, Neuquén, Piedra del Águila, Plottier, Rincón de los Sauces, San Patricio del Chañar), Río Negro (Allen, Catriel, Cinco Saltos, Cipolletti, Contralmirante Cordero), Mendoza (Malargüe, Mendoza), La Pampa (Colonia 25 de Mayo, Santa Rosa). Eliminar una provincia elimina sus localidades. Cada provincia muestra «{n} localidades».
3. **Categorías y subcategorías** (solo `emp`, `viv`, y creadas) — panel de categorías y, al seleccionar una, sus subcategorías (en Empleos se llaman **Sectores**). En «Todas» no se puede agregar categoría (hay que elegir sección: «Elegí una sección para agregar»). Seed:
   - Empleos: *Operaciones de petróleo y gas* (Perforación y terminación de pozos; Producción y operaciones de campo; Reservorios, subsuelo y recursos hídricos) · *Ingeniería y mantenimiento* (Mantenimiento y electromecánica; Ingeniería y proyectos) · *Tecnología* (IT y digital) · *Administrativo y Comercial* (Administración, finanzas y gestión corporativa; Comercial, ventas y atención al cliente; Recursos Humanos; Legal y contratos) · *Seguridad y ambiente* (HSE, calidad y ambiente; Relaciones comunitarias y asuntos públicos) · *Logística* (Logística y abastecimiento) · *Comercios & Servicios* (Comercio minorista; Gastronomía y alimentación; Salud; Educación) · *Pasantías y formación* (Pasantías y trainees (sin área definida)).
   - Vivienda: *Alojamiento* (Casa, Departamento, Habitación, Hotel u hostería, Cabaña).
4. **Tipos de vehículos** — lista con ícono (`pickup`, `truck`, `car`, `suv`, `motorcycle`): Camionetas, Camiones, Autos, SUV, Motos. Es el filtro «Tipo» y el ícono de cada tarjeta.
5. **Tipos de servicios (rubros)** — Mantenimiento industrial, Transporte de personal, Transporte de cargas, Gastronomía y catering, Seguridad, Limpieza, Talleres, Alquiler de equipos. Filtro «Rubro».
6. **Tipos de aviso** — ver §8.11.
7. **Combos** — selector de combo + lista editable. Los 24 combos y sus valores iniciales:

| Grupo | Combo (`c_{k}`) | Valores |
|---|---|---|
| Empleos | `nivel` Nivel de experiencia | Senior, Semi Senior, Junior, Sin experiencia |
| Empleos | `carga` Carga laboral | Full time, Part time, Pasantía, Contrato temporario, No definido |
| Empleos | `pres` Presencialidad | Presencial, Híbrido, Remoto |
| Empleos | `ben` Beneficios | Alojamiento, Seguro médico, Viáticos, Vehículo, Comidas, Capacitación, Bono por objetivos |
| Empleos | `saltipo` Tipo de salario | A definir, Valor fijo, Rango |
| Empleos | `moneda` Moneda del salario | ARS, USD |
| Vehículos | `vmod` Modalidad | Venta, Alquiler |
| Vehículos | `vcond` Condición | Nuevo 0km, Usado |
| Vehículos | `vanio` Año (rangos del filtro) | 2022 o más reciente, 2018 a 2021, 2017 o anterior |
| Vehículos | `vkm` Kilometraje (rangos del filtro) | Hasta 50.000 kms, 50.000 a 150.000 kms, Más de 150.000 kms |
| Vehículos | `vmotor` Tipo de motor | Diesel, Nafta, Híbrido, Eléctrico, GNC |
| Vehículos | `vcar` Características | Papeles al día, Único dueño, Service oficial, Garantía del fabricante, Sin deudas, VTV al día, Versión Full |
| Vivienda y hospedaje | `hmod` Modalidad | Venta, Alquiler, Alquiler temporal, Por noche |
| Vivienda y hospedaje | `hcap` Capacidad de personas | 1, 2, 3, 4, 5 o más |
| Vivienda y hospedaje | `hdorm` Cantidad de dormitorios | 1, 2, 3, 4, 5 o más |
| Vivienda y hospedaje | `hcama` Cantidad de camas | 1, 2, 3, 4, 5 o más |
| Vivienda y hospedaje | `hserv` Servicios incluidos | Amoblado, Cochera, Wi-Fi, Desayuno, Ropa blanca y limpieza, Calefacción, Aire acondicionado, Heladera, Cocina |
| Proveedores y servicios | `pcob` Cobertura | Localidad y alrededores, Toda Vaca Muerta |
| Proveedores y servicios | `pcert` Certificaciones | ISO 9001, ISO 45001, Habilitada por operadoras, ART y seguros al día |
| Proveedores y servicios | `pdisp` Disponibilidad | Guardias 24 h, Lunes a viernes, Por turnos |
| Proveedores y servicios | `pcar` Características | Presupuesto sin cargo, Factura A, Atención de urgencias, Equipos propios, Personal capacitado, Garantía del trabajo, Movilidad propia |
| Publicación y pagos | `plan` Planes de publicación | Simple, Destacado, Premium |
| Publicación y pagos | `pmet` Métodos de pago | Mercado Pago, Transferencia bancaria, Tarjeta de crédito o débito |
| Anunciantes | `atipo` Tipo de anunciante | Empresa, Particular |

Notas de uso de los combos: los rangos `vanio` y `vkm` se usan solo como **filtros** del listado; en el formulario el año es numérico (1980–actual) y el kilometraje numérico (0–500000). `plan` y `pmet` alimentan los selectores del BackOffice (Plan, Método). **[BRECHA/Q-13]** Los valores de `nivel` y `carga` de Configuración («Senior, Semi Senior, Junior…», «Full time, Part time…») difieren de los que usan el listado y la ficha de Empleos del diseño («Con experiencia / Sin experiencia», «Jornada completa, Turnos 14x14…»). Hay que unificarlos antes de desarrollar.

### 8.11 Tipos de aviso (precios y estilo)
Para **cada sección** se configuran 3 tipos (posición 1 = Simple, 2 = Destacado, 3 = Premium). Estructura `tipos[sec] = [t1, t2, t3]`, cada `t`:
| Campo | Tipo | Regla | Mensaje de error |
|---|---|---|---|
| `name` | texto | no vacío, máx. 40 | «El nombre del tipo de aviso no puede quedar vacío.» |
| `tag` | texto | máx. 20; vacío = sin etiqueta | — |
| `price` | entero (ARS) | 0 – 10.000.000; 0 = gratis | «El precio tiene que ser un número entero en pesos. Con 0 el aviso es gratis.» |
| `days` | entero | 1 – 365 | «La duración va de 1 a 365 días.» |
| `contacts` | entero | 0 – 9999; 0 = sin límite | «La cantidad de contactos va de 0 a 9999. Con 0 no hay límite.» |
| `bg` | enum | blanco, gris, menta, amarillo, celeste, verde, naranja, rosa, lila, arena | — |
| `border` | enum | ninguno, normal, destacado | — |
| `chan` | enum | `mail` (solo mail) / `mailwa` (mail o WhatsApp) | — |

Valores por defecto (en las 4 secciones): **Simple** $0 · 15 días · 10 contactos · solo mail · sin fondo/borde; **Destacado** $18.000 · 30 días · 30 contactos · mail o WhatsApp · con etiqueta, fondo y borde; **Premium** $45.000 · 30 días · sin límite · mail o WhatsApp · borde destacado con sombra y la etiqueta más visible.
Cada tarjeta muestra la **vista previa** del estilo (`tr-bg-{bg} tr-bd-{border}`) y una descripción generada (`trDesc`), por ejemplo: «Fondo menta, etiqueta «Destacado» y borde. Dura 30 días. Recibís hasta 30 contactos. Te contactan por mail o WhatsApp.»
Nota: «Etiqueta vacía = el aviso no lleva etiqueta en el listado. Contactos en 0 = sin límite. Precio en 0 = gratis. Los avisos ya publicados conservan lo que contrataron.» (regla de negocio: **los cambios de precio/duración no afectan avisos ya contratados**).
Los cambios se guardan por campo (al salir), solo si son válidos; el error se muestra en la tarjeta.
**[PROPUESTA]** Guardar un *snapshot* del tipo (precio, duración, límites) en cada aviso/pago en el momento de la contratación; con `contacts` alcanzado, el aviso deja de mostrar formulario de contacto y se notifica al anunciante.

### 8.12 Usuarios del BackOffice
- **Alta:** Nombre y apellido (obligatorio: «Escribí el nombre y apellido.»), Email (formato: «Escribí un email válido.»; único sin distinguir mayúsculas: «Ya hay un usuario con ese email.»), Rol (por defecto Administrador). Éxito: «Usuario agregado: {nombre} ({rol}).»
- **Listado:** nombre, email, rol (editable en línea), estado (Activo/Inactivo), último ingreso («Hoy, 09:14», «Nunca ingresó», fecha), menú: Desactivar/Activar usuario, Eliminar usuario (doble confirmación). Mensajes: «Rol de {nombre}: {rol}.», «{nombre} ya no puede ingresar.», «{nombre} puede volver a ingresar.», «Usuario eliminado: {nombre}.»
- **Usuario protegido (`lock`):** el SuperAdmin inicial no se puede desactivar, eliminar ni cambiar de rol («Usuario protegido: no se puede modificar»).
- **Roles** (descripción de la pantalla; la matriz de permisos exacta está en §2.3 como [PROPUESTA]): **SuperAdmin** acceso total y gestión de usuarios; **Administrador** gestión operativa y configuración; **Moderador** revisa, aprueba y rechaza avisos; **Finanzas** ve y acredita pagos; **Soporte** consulta y atiende a anunciantes.
- Seed: 5 usuarios (Super Admin, Marina Quiroga [Administrador], Tomás Herrera [Moderador], Julieta Paz [Finanzas], Soporte externo [Soporte, inactivo]).
- **[BRECHA]** No se define alta por invitación ni cómo recibe la clave el usuario nuevo → **[PROPUESTA]** invitación por mail con enlace de un solo uso para fijar la contraseña.

---

## 9. Reglas de negocio transversales y máquinas de estado

### 9.1 Estados del aviso
Un único campo `estado` en el backend, con **seis valores**; el panel del anunciante y el BackOffice muestran subconjuntos (el diseño usa «Pendiente de revisión» en la cuenta y «Pendiente» en el BackOffice: es el mismo valor).

| Valor | Visible al público | Quién lo produce | Descripción |
|---|---|---|---|
| `borrador` | No | Anunciante (guardar borrador, importación CSV) | Aviso incompleto o importado, no enviado |
| `pendiente` | No | Anunciante (enviar, reenviar, republicar) · Moderador (restaurar) | En cola de revisión |
| `activa` | **Sí** | Moderador/Administrador (aprobar, reactivar, renovar) · Anunciante (reactivar propio) | Publicado y dentro de su vigencia |
| `pausada` | No | Moderador/Administrador · Anunciante | Oculto temporalmente |
| `vencida` | No | Sistema (job de vencimiento) | Terminó su vigencia |
| `rechazada` | No | Moderador/Administrador | No cumple las reglas; incluye `motivo_rechazo` |

**Transiciones permitidas**

| Desde | Hacia | Acción | Actor | Efectos |
|---|---|---|---|---|
| (nuevo) | `borrador` | «Guardar borrador» / importar CSV | Anunciante | Sin cobro |
| (nuevo) | `pendiente` | «Publicar» en el paso 4 | Anunciante | Si el tipo es pago se crea un `pago` en Pendiente (§9.4); `enviado_en = ahora` |
| `borrador` | `pendiente` | Enviar a revisión | Anunciante | Igual que arriba; si es pago, crea el pago |
| `pendiente` | `activa` | Aprobar | Moderador, Administrador, SuperAdmin | `publicado_en = ahora`; `vence_en = ahora + duración del tipo` [PROPUESTA; el prototipo fija +30 días] |
| `pendiente` | `rechazada` | Rechazar | Moderador, Administrador, SuperAdmin | Guardar `motivo_rechazo` [PROPUESTA: obligatorio]; mail al anunciante |
| `rechazada` | `pendiente` | Reenviar (anunciante, tras editar) o Restaurar (BO) | Anunciante / BO | **No se cobra otra vez**; `vence_en = —` |
| `activa` | `pausada` | Pausar | BO o anunciante | Sale del listado |
| `pausada` | `activa` | Reactivar | BO o anunciante | Vuelve al listado; ver §9.6 sobre el cálculo del vencimiento |
| `activa` / `pausada` | `vencida` | Vencimiento | Sistema (job diario) | Cuando `vence_en < hoy` |
| `vencida` | `activa` | Renovar 30 días | BO | `vence_en = hoy + 30` |
| `vencida` | `pendiente` | Republicar | Anunciante | Si es de pago, **genera pago pendiente nuevo** por el precio vigente; vuelve a revisión |
| cualquiera | (eliminado) | Eliminar | Anunciante (propio), BO | Borrado lógico; se eliminan o anonimizan sus interesados en la cuenta (el diseño oculta los contactos del aviso borrado) |

**Reglas**
1. Solo `activa` aparece en listados, buscador, mapa, sitemap y feeds. Cualquier otro estado devuelve 404 en la ficha pública (la ficha de un aviso `pausada` o `vencida` puede mostrar «Este aviso ya no está disponible» con enlace a similares [PROPUESTA]).
2. Un aviso `vencida` se mantiene en la cuenta del anunciante para poder republicarlo.
3. La edición de un aviso `activa` por el anunciante **[PROPUESTA]** lo devuelve a `pendiente` solo si cambia título, descripción, precio o fotos; los cambios menores (contacto) se aplican sin revisión (Q-03).
4. El cambio de **tipo/plan** (Simple/Destacado/Premium) desde el BackOffice es una corrección administrativa y no genera cobro ni reembolso automático.

### 9.2 Estados del pago
Valores del backend: `pendiente`, `acreditado`, `rechazado`, `reembolsado`.

| Estado BackOffice | Estado en la cuenta del anunciante | Origen |
|---|---|---|
| Pendiente | Pendiente («Pagar ahora») | Pago generado sin completar; o transferencia sin acreditar |
| Acreditado | Pagado («Comprobante») | Webhook del medio de pago o acreditación manual |
| — [BRECHA] | Rechazado («Reintentar pago») | El medio de pago lo rechazó |
| Reembolsado | (no visible; **[PROPUESTA]** mostrar «Reembolsado») | Devolución manual |

Transiciones: `pendiente → acreditado` (webhook o botón «Acreditar»), `pendiente → rechazado` (webhook), `rechazado → pendiente` (reintento, se reutiliza el mismo `P-n` [PROPUESTA]), `acreditado → reembolsado` (manual, rol Finanzas; estado final).
Regla: un pago `reembolsado` o `rechazado` **no** habilita la publicación del aviso de pago (§9.4).

### 9.3 Estados del contacto («Interesado»)
`nuevo` → `respondido` (marcar como respondido) → `archivado` (archivar) → `nuevo` (desarchivar). Un contacto nace `nuevo`. El badge «Interesados nuevos» cuenta los `nuevo` de avisos no eliminados.
Recordatorio «Interesados sin responder»: contacto `nuevo` de más de 48 horas (§13.1).

### 9.4 Cobro y checkout [PROPUESTA — no diseñado]
El diseño define cuánto cuesta cada tipo, que existe un pago pendiente tras enviar el aviso y que se puede pagar con Mercado Pago, tarjeta o transferencia, pero **no incluye pantallas de checkout ni de transferencia** [BRECHA, Q-15]. Flujo propuesto para cerrar la brecha:

1. Paso 4 «Publicar»: si `precio_del_tipo > 0`, el aviso se crea en `pendiente` y se crea un `pago` en `pendiente` con medio «Pendiente de elegir», importe = precio vigente del tipo (snapshot) y concepto «Aviso {tipo} · {VM-xxxx}».
2. Pantalla final: además de «Aviso N.º…», muestra «Falta pagar {importe}» con botón «Pagar ahora» (lleva a Pagos → checkout).
3. Checkout: elegir medio (Mercado Pago · Tarjeta de crédito o débito · Transferencia bancaria).
   - **Mercado Pago / tarjeta:** redirección o *Checkout Pro* de Mercado Pago; al volver, el estado lo fija el **webhook** (no el navegador). Éxito → `acreditado`; rechazo → `rechazado`.
   - **Transferencia bancaria:** se muestran CBU/alias y el importe con referencia `P-n`; el anunciante puede subir el comprobante; Finanzas acredita manualmente (BO → Pagos → «Acreditar»).
4. Cuando el pago queda `acreditado` el aviso sigue en `pendiente` para moderación y se notifica «Verificamos tu comprobante» / «Pago acreditado». **El moderador no debe poder aprobar** un aviso de pago con pago `pendiente`/`rechazado` (el BackOffice muestra una advertencia «Pago sin acreditar») [PROPUESTA, Q-03].
5. Comprobante: PDF descargable desde Pagos con número `P-n`, fecha, concepto, importe, medio y datos fiscales del anunciante [BRECHA: facturación electrónica fuera de alcance, Q-08].
6. Republicar y renovar siguen el mismo flujo.

**Moneda:** pesos argentinos (ARS) sin decimales (`$ 45.000`); precios de vehículos pueden mostrarse en USD (`U$S 52.000`). El cobro de los avisos es siempre en ARS.

### 9.5 Verificación de empresa
`sin_verificar` → (solicitud del anunciante, con CUIT y razón social completos) `en_revision` → (BackOffice: «Verificar») `verificada` / (rechazo) `sin_verificar`. «Quitar verificación» en BackOffice la revierte. La insignia «Empresa verificada» aparece en fichas y filas de los avisos de esa empresa [PROPUESTA: ubicación exacta]. Ver §7.9 y §8.8. Una cuenta **Particular** no solicita verificación [PROPUESTA, Q-06].

### 9.6 Vencimientos y recordatorios
- `vence_en` se fija al **aprobar**: `publicado_en + duración_del_tipo` (Simple 15 días; Destacado y Premium 30 días por defecto; editable por categoría en §8.11).
- Job diario (00:05 hora de Argentina): pasa a `vencida` los avisos `activa`/`pausada` con `vence_en` < hoy; programa los recordatorios.
- **Pausa:** el prototipo no define si el reloj corre durante la pausa; la maqueta muestra «Vence: {fecha} (pausado)» (la fecha se mantiene). **[PROPUESTA]** El reloj **sigue corriendo** durante la pausa (la fecha no cambia) y «Reactivar» no recalcula; solo «Renovar» extiende (Q-07). El BackOffice del prototipo recalcula `+30` al reactivar: unificar.
- Recordatorio «Aviso por vencer»: 3 días antes de `vence_en` (§13.1).

### 9.7 Moderación
- Cola = avisos `pendiente`, ordenados del más antiguo al más nuevo (Panel y Publicaciones). El Panel muestra los 5 más antiguos.
- Criterios de revisión [PROPUESTA]: título/descripción sin datos de contacto en el texto, categoría correcta, fotos reales, precios coherentes, cumplimiento de términos; empleos sin cobro al postulante.
- SLA a definir (la FAQ dice «todos los avisos pasan por una revisión antes de publicarse»); objetivo [PROPUESTA] ≤ 24 h hábiles.
- Rechazar exige **motivo** (texto libre ≤ 500 caracteres + motivos tipificados: «Falta información», «Contenido no permitido», «Fotos inadecuadas», «Datos de contacto en el texto», «Otro») [PROPUESTA].
- El anunciante ve el motivo en «Mis avisos» (§7.5) y en una notificación.
- Aviso **Simple** (gratis): pasa por revisión igual que los pagos (decisión provisoria; el texto de la pantalla final dice «ya aparece», ver Q-03).

### 9.8 Límite de contactos
Cada tipo define `contacts` (Simple 10, Destacado 30, Premium ilimitado=0). **[PROPUESTA]** Al alcanzar el límite el aviso sigue visible pero el formulario de contacto se reemplaza por «Este aviso alcanzó el máximo de contactos» y se notifica al anunciante; el contador se reinicia al renovar. Los contactos de un aviso se **cuentan** (no se descartan) aunque se archiven.

### 9.9 Ordenamiento en listados
Más recientes primero por `publicado_en`. Los Premium y Destacados tienen mayor visibilidad (fondo, borde, etiqueta); orden preferente Premium > Destacado > Simple dentro de la misma página de resultados [PROPUESTA, Q-09]. El orden **no** cambia con los filtros.

### 9.10 Importación masiva
Ver §7.6. Reglas de negocio: crea siempre `borrador`; el tipo indicado en el CSV se respeta pero el cobro se genera al enviar; límite 200 filas, 1 MB; solo categorías activas del anunciante (§7.11).

### 9.11 Eliminación de cuenta
Escribir `ELIMINAR`. Se anonimiza al anunciante y se eliminan sus avisos (borrado lógico + retiro del índice); **se conservan los pagos** por obligaciones fiscales (texto de la pantalla); los contactos recibidos se eliminan [PROPUESTA: conservar 30 días para recuperación]. Cierra la sesión.

---

## 10. Modelo de datos

Modelo relacional sugerido (PostgreSQL). Los nombres son propuestos; los campos salen del diseño. **PK** = clave primaria, **FK** = clave foránea, `*` = obligatorio.

### 10.1 Entidades principales

**`anunciante`** (usuario del sitio)
| Campo | Tipo | Notas |
|---|---|---|
| `id` PK | uuid | |
| `nombre`* | texto | Nombre y apellido |
| `email`* | texto único | minúsculas; para Gmail debe ser @gmail.com (prototipo) |
| `pass_hash` | texto null | null si ingresa con Google |
| `via`* | enum | `clave` \| `google` |
| `tipo` | enum | `empresa` \| `particular` (combo «Tipo de anunciante») |
| `estado`* | enum | `activo` \| `suspendido` |
| `verificado` | bool | |
| `verif_estado` | enum | `sin_verificar` \| `en_revision` \| `verificada` |
| `alta_en` | timestamptz | «fecha de alta» del BackOffice |
| `categorias_activas` | text[] | `emp,viv,veh,prv`; mínimo 1 (§7.11) |
| `prefs_notif` | jsonb | `interesado, estado, pagos, vence, pagoPend, sinResp, novedades` (bool) |
| `eliminado_en` | timestamptz null | borrado lógico |

**`empresa`** (1:1 con anunciante)
`nombre`*, `razon`*, `cuit`* (11 dígitos), `rubro`*, `desc` (≤ 600), `logo_url` (PNG/JPG/SVG/WebP ≤ 2 MB), `provincia`, `localidad`, `direccion`, `contacto`, `mail`*, `wa`* (≥ 8 dígitos), `web`, `ig`, `li`, `x`, `yt`, `tk`.

**`usuario_bo`**
`id`, `nombre`*, `email`* único, `rol`* (`SuperAdmin|Administrador|Moderador|Finanzas|Soporte`), `activo` (bool), `bloqueado` (bool, SuperAdmin inicial), `ultimo_ingreso`, `pass_hash`.

**`seccion`** (categoría raíz del sitio; configurable)
`id` (`emp|viv|veh|prv|…`), `nombre`, `activa`, `orden`, `fija` (bool). Una sección creada en Configuración es «genérica» (usa campos comunes).

**`provincia`** `id, nombre, activa, orden, bloqueada` · **`localidad`** `id, provincia_id, nombre, activa, orden, bloqueada («Otra», «Indistinto»)`.
**`categoria`** `id, seccion_id, nombre, activa, orden` · **`subcategoria`** (en Empleos «sector») `id, categoria_id, nombre, activa, orden`.
**`lista_item`** (combos y tipos de vehículo / servicio) `id, lista` (`veh`, `srv`, `c_nivel`, `c_carga`, …), `etiqueta`, `activo`, `orden`, `icono` (solo `veh`), `bloqueado`.

**`tipo_aviso`** (3 por sección)
`seccion_id`, `posicion` (1,2,3), `nombre` (≤ 40), `etiqueta` (≤ 20), `precio` (int ARS 0–10.000.000), `dias` (1–365), `contactos` (0–9999; 0 = sin límite), `fondo` (enum), `borde` (enum), `canal` (`mail`|`mailwa`).

**`aviso`**
| Campo | Tipo | Notas |
|---|---|---|
| `id` PK | uuid | |
| `codigo` | texto único | visible `VM-2045` (cuenta) y `AV-0001` (BackOffice; unificar, Q-16) |
| `anunciante_id` FK* | | |
| `seccion_id` FK* | | |
| `categoria_id`, `subcategoria_id` FK | | Empleos y Vivienda (obligatorias si existen) |
| `titulo`* | texto ≥ 5 | |
| `descripcion`* | texto ≥ 40 | HTML saneado en Empleos (editor enriquecido) |
| `tipo_posicion`* | int 1–3 | snapshot en `tipo_snapshot` jsonb (precio, días, límites, estilo) |
| `estado`* | enum | §9.1 |
| `provincia_id`, `localidad_id` | FK | `localidad_otra` texto si eligió «Otra» |
| `direccion`, `lat`, `lng`, `mostrar_mapa` | | mapa solo en Vivienda y genérica |
| `creado_en`, `enviado_en`, `publicado_en`, `vence_en` | timestamptz | |
| `vistas` | int | contador (ver §16) |
| `motivo_rechazo` | texto | |
| `contacto_mail`*, `contacto_tel`* | | `recibir_mail`, `recibir_wa` (≥ 1 verdadero) |
| `nombre_anunciante`*, `ocultar_nombre` | | «Nombre de la empresa» / ocultar (empleo) |
| `redirect_url` | url null | empleo, `^https?://` |
| `pide_cv` | bool | empleo |
| `atributos` | jsonb | campos específicos de la sección (ver 10.2) |
| `eliminado_en` | | |

**`aviso_foto`** `id, aviso_id, orden, url, nombre, tamano_bytes`; la de orden 1 es la principal. Límite: 10 en BackOffice y 20 en el diseño del anunciante (Q-10).
**`aviso_pregunta`** `id, aviso_id, orden, texto` (máx. 5; empleo y vivienda).
**`contacto`** (interesado / postulación)
`id, aviso_id, nombre*, apellido, mail, tel, medio` (`Formulario`, `Postulación con CV`, `Email`, `WhatsApp`, `Teléfono`, `Pedido de presupuesto`), `mensaje`, `estado` (`nuevo|respondido|archivado`), `creado_en`, `cv_url`, `cv_nombre`, `cv_tamano`.
**`contacto_respuesta`** `contacto_id, pregunta_id, respuesta`.
**`pago`** `id, codigo` (`P-1044` / `PG-1051`, Q-16), `anunciante_id, aviso_id, concepto, tipo_posicion, medio` (`Mercado Pago|Transferencia bancaria|Tarjeta de crédito o débito`), `importe` (int ARS), `estado`, `creado_en`, `acreditado_en`, `ref_externa`, `comprobante_url`.
**`consulta`** (Ayuda) `id, anunciante_id, asunto, aviso_id null, mensaje, estado` (`abierta|respondida`), `creado_en`, `respuesta`.
**`notificacion`** `id, anunciante_id, origen` (`Plataforma|Atención al cliente`), `titulo, cuerpo, creado_en, leida, cta_texto, cta_destino, cta_param`.
**`borrador`** (opcional, si no se usa `aviso.estado = borrador`).
**`favorito`**, **`alerta`**, **`reporte_aviso`** (reportar aviso) [PROPUESTA: ver §5.6].
**`importacion`** `id, anunciante_id, seccion, archivo, filas_ok, filas_error, creado_en`.

### 10.2 Atributos específicos por sección (`aviso.atributos`)
Los campos, rangos y opciones están detallados en los formularios (§6.3, §6.4) y en el editor del BackOffice (§8.6). Resumen de claves:
- **Empleo:** `nivel`, `carga`, `pres` (presencialidad), `beneficios[]`, `salario_tipo`, `moneda`, `monto_desde`, `monto_hasta`, `vivienda_provista` (campo «Vivienda» de la ficha), `pide_cv`, `redirect_url`.
- **Vivienda:** `modalidad`, `tipo_alojamiento` (subcategoría), `capacidad`, `dormitorios`, `camas`, `servicios[]`, `precio`, `moneda`, `precio_tipo` (Consultar o importe).
- **Vehículo:** `tipo_vehiculo`, `modalidad`, `condicion`, `marca`, `modelo`, `version`, `anio` (1980–año actual), `km` (0–500000), `motor`, `caracteristicas[]`, `precio`, `moneda` (por defecto USD).
- **Proveedor:** `rubro`, `cobertura`, `localidad_base`, `disponibilidad`, `certificaciones[]`, `caracteristicas[]` (sin precio ni mapa).
- **Derivados para filtros de listado:** rangos de año (`2022 o más reciente`, `2018 a 2021`, `2017 o anterior`), kilometraje (`Hasta 50.000`, `50.000 a 150.000`, `Más de 150.000`), capacidad (3 rangos). Calcularlos al guardar (columna indexada), no en cada consulta.

### 10.3 Auditoría [PROPUESTA]
`auditoria` `id, actor_tipo` (`bo|anunciante|sistema`), `actor_id, accion, entidad, entidad_id, antes jsonb, despues jsonb, ip, creado_en`. Obligatoria para: cambios de estado de aviso (con motivo), edición de aviso en BackOffice, acreditación/reembolso de pagos, cambios de configuración (listas, tipos de aviso), alta/baja/rol de usuarios BackOffice, verificación de empresas, suspensión de anunciantes, exportaciones de contactos y vistas de CV.

### 10.4 Índices y búsqueda
- Listados: índice compuesto `(seccion_id, estado, publicado_en DESC)` y por faceta (`localidad_id`, `categoria_id`, `subcategoria_id`, atributos).
- Búsqueda de texto: *full-text* (título, descripción, empresa, localidad), con sinónimos y tolerancia a acentos; **facetas con conteos** en una sola consulta (se sugiere un motor de búsqueda dedicado, p. ej. Meilisearch/Elasticsearch/OpenSearch, o `tsvector` + consultas agregadas).
- El conteo de cada opción de faceta **ignora el propio filtro** de esa faceta (§5.3).

---

## 11. API (contratos)

REST/JSON bajo `/api/v1`. Autenticación del anunciante con sesión por cookie `HttpOnly; Secure; SameSite=Lax` (el prototipo usa `localStorage`, no apto para producción). BackOffice con sesión separada. Los errores de validación devuelven `422` con `{ campo: mensaje }` y **los mensajes textuales de este PRD**.

### 11.1 Público
| Método y ruta | Descripción |
|---|---|
| `GET /config/listas` | Listas y combos activos (provincias, localidades, categorías, tipos, combos), sin autenticación. Cacheable (`ETag`) |
| `GET /config/tipos` | Los tres tipos de aviso por sección (precio, días, límites, estilo) |
| `GET /avisos?seccion=emp&q=&fecha=&page=&pageSize=10&{filtros}` | Listado con paginación «Mostrar más avisos» (+10) y filtros multiselección (`localidad=a,b`) |
| `GET /avisos/facets?seccion=emp&{filtros}` | Conteos por opción de cada faceta (ignora el propio filtro) |
| `GET /avisos/{codigo}` | Ficha pública (solo `activa`); incluye avisos similares |
| `POST /avisos/{codigo}/contactos` | Crea contacto. Empleo: `multipart/form-data` con `nombre, apellido, mail, tel, cv (.pdf/.doc/.docx ≤ 5 MB), respuestas[]`; resto: JSON `nombre, apellido, mail, tel, mensaje`. Respuesta `201`. Antispam (captcha invisible, límite por IP y por mail) |
| `POST /avisos/{codigo}/vistas` | Incrementa vistas (con deduplicación, §16) |
| `POST /avisos/{codigo}/reportes` | Reportar aviso [PROPUESTA] |
| `GET /buscar?q=` | Buscador global (§5.2) |
| `GET /sitemap.xml`, `/robots.txt`, `/en/…` | Ver §14.1 |

### 11.2 Cuenta del anunciante
| Método y ruta | Descripción |
|---|---|
| `POST /auth/registro` | `nombre, email, password, acepta_terminos` |
| `POST /auth/login` | `email, password` |
| `GET /auth/google` · `GET /auth/google/callback` | OAuth con Google |
| `POST /auth/logout` · `POST /auth/recuperar` | Salir; mail de recuperación |
| `GET /me` · `PATCH /me` | Datos de acceso (nombre, email) |
| `POST /me/password` | `actual, nueva, repetir` (reglas §7.11) |
| `DELETE /me` | Exige `confirmacion=ELIMINAR` |
| `GET /me/panel` | KPIs, «para hacer», últimos interesados, resumen por categoría |
| `GET/PUT /me/empresa` · `POST /me/empresa/logo` · `POST /me/empresa/verificacion` | §7.9 |
| `GET /me/avisos?categoria=&estado=&q=` | Listado propio |
| `POST /me/avisos` · `GET/PATCH /me/avisos/{id}` | Crear (`borrador` o `enviar`) y editar |
| `POST /me/avisos/{id}/{enviar|pausar|reactivar|republicar}` | Acciones de §7.5 |
| `DELETE /me/avisos/{id}` | Eliminar |
| `POST /me/avisos/importacion/validar` · `POST /me/avisos/importacion` | CSV (`categoria`, archivo) → informe por fila / creación de borradores |
| `GET /me/plantillas/{categoria}.csv` | Plantilla CSV |
| `POST /me/ia/mejorar-descripcion` | Streaming (SSE) del texto mejorado (§15) |
| `GET /me/interesados?categoria=&aviso=&estado=&q=` · `PATCH /me/interesados/{id}` | Estado: `respondido`, `archivado`, `nuevo` |
| `GET /me/pagos` · `GET /me/pagos/{id}/comprobante.pdf` | Pagos |
| `POST /me/pagos/{id}/checkout` | Crea la preferencia/intención de pago [PROPUESTA] |
| `POST /pagos/webhooks/mercadopago` | Webhook firmado |
| `GET/POST /me/consultas` | Ayuda y consultas |
| `GET /me/notificaciones` · `PATCH …/{id}` · `POST …/marcar-todas` · `DELETE …/{id}` | Bandeja |
| `GET/PUT /me/preferencias` | Notificaciones, recordatorios, noticias, categorías activas |

### 11.3 BackOffice (`/bo`)
| Método y ruta | Descripción |
|---|---|
| `POST /bo/auth/login` · `POST /bo/auth/logout` | |
| `GET /bo/panel?rango=` | KPIs del período, pendientes, últimos contactos y pagos |
| `GET /bo/avisos?q=&seccion=&estado=&plan=` · `GET/PATCH /bo/avisos/{id}` · `DELETE …` | Listado, detalle y edición completa (§8.6) |
| `POST /bo/avisos/{id}/{aprobar|rechazar|pausar|reactivar|renovar|restaurar}` | Acciones de §8.5; `rechazar` recibe `motivo` |
| `GET /bo/contactos?rango=&q=&seccion=&medio=&page=` · `GET /bo/contactos.csv?…` | Listado y exportación (cabecera de §8.7) |
| `GET /bo/avisos/{id}/contactos` · `GET /bo/contactos/{id}/cv` | Contactos de un aviso; CV por URL firmada |
| `GET /bo/anunciantes` · `PATCH /bo/anunciantes/{id}` (`verificado`, `estado`) | §8.8 |
| `GET /bo/pagos?q=&estado=&metodo=` · `POST /bo/pagos/{id}/{acreditar|reembolsar}` · `GET /bo/pagos.csv` | §8.9 |
| `GET/PATCH /bo/config/{listas|tipos}` | CRUD de listas, combos y tipos (§8.10, §8.11) con validación |
| `GET/POST /bo/usuarios` · `PATCH/DELETE /bo/usuarios/{id}` | §8.12 |

Todas las rutas `/bo` aplican la matriz de permisos (§2.3) y escriben en `auditoria` (§10.3).

---

## 12. Validaciones consolidadas

Mismas reglas en **cliente y servidor** (el servidor es la fuente de verdad). Los errores en formularios del sitio **solo se muestran después del primer intento de envío** (`tried`) y cada campo con error se marca como inválido con el mensaje debajo.

| Dato | Regla | Dónde |
|---|---|---|
| Email | `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$` (BackOffice: `\.[^\s@]+`) | Registro, empresa, ajustes, BO |
| Contraseña anunciante | prototipo: ≥ 6 al ingresar/registrar; ≥ 8 con letra y número al cambiarla. **Producción:** ≥ 8 con letra y número en todos | §7.1, §7.11 |
| Clave BackOffice | ≥ 8 | §8.1 |
| Teléfono / WhatsApp | ≥ 8 dígitos (código de área); `wa.me` en formato internacional sin `+` | §6, §7.9, §8.6 |
| CUIT | 11 dígitos; [PROPUESTA] dígito verificador | §7.9 |
| URL | `^https?://\S+\.\S+` (redirección empleo), empresa web libre | §6.3, §8.6 |
| Título | ≥ 5 caracteres | Publicar, BO |
| Descripción | ≥ 40 caracteres (empleo: editor enriquecido, HTML saneado) | Publicar, BO |
| Descripción de empresa | ≤ 600 | §7.9 |
| Año del vehículo | `^\d{4}$` entre 1980 y el año actual | §6.4, §8.6 |
| Kilometraje | entero 0–500000 | §6.4, §8.6 |
| Fotos | JPG/PNG/WebP, ≤ 5 MB c/u, máx. 10 (BO) / 20 (cuenta) | §6.4, §8.6 |
| Logo | PNG/JPG/SVG/WebP ≤ 2 MB | §7.9 |
| CV del postulante | `.pdf`, `.doc`, `.docx` ≤ 5 MB | §5.4 |
| Preguntas del aviso | máx. 5; si activadas, ≥ 1 | §6.3, §8.6 |
| Importes | enteros ≥ 0; «hasta» ≥ «desde» | §6, §8.6 |
| Fecha de vencimiento | `dd/mm/aaaa` o `—` | §8.6 |
| Importación CSV | ≤ 1 MB, ≤ 200 filas, columnas y obligatorias por categoría | §7.6 |
| Período personalizado | ambas fechas, «desde» ≤ «hasta», sin futuras | §8.3 |
| Tipos de aviso | nombre ≤ 40 no vacío; etiqueta ≤ 20; precio 0–10.000.000; días 1–365; contactos 0–9999 | §8.11 |
| Consulta de ayuda | mensaje ≥ 10 caracteres | §7.10 |
| Eliminar cuenta | texto exacto `ELIMINAR` | §7.11 |
| Unicidad | email de anunciante, email de usuario BO, nombre dentro de cada lista | varios |

**Sanitización:** el HTML del editor se limpia con una lista blanca de etiquetas (negrita, cursiva, listas, párrafos, saltos de línea, enlaces con `rel="nofollow ugc"`); sin scripts, estilos ni atributos de evento. El texto de usuario se escapa al renderizar. Los campos del CSV se interpretan como **texto** (se neutralizan prefijos `=`, `+`, `-`, `@` al exportar a CSV para evitar inyección de fórmulas).

---

## 13. Notificaciones, correos y contenido editorial

### 13.1 Notificaciones al anunciante
Todas se guardan en la bandeja interna (campana, §7.12) y, si el interruptor correspondiente de «Ajustes» (§7.11) está activo, también se envían por mail a `anunciante.email`. Los textos de ejemplo son los del diseño.

| Evento / disparador | Origen | Título (ejemplo del diseño) | Preferencia | Destino del botón |
|---|---|---|---|---|
| Alguien contacta un aviso | Plataforma | «Nuevo interesado en {título}» [PROPUESTA] | Nuevo interesado | Interesados filtrado por el aviso |
| Aviso aprobado / rechazado / pausado | Plataforma | «Revisamos tu aviso y necesita cambios» (rechazo, con el motivo) | Cambios de estado | Mis avisos con el código |
| Pago acreditado / comprobante | Atención al cliente | «Verificamos tu comprobante» | Pagos y comprobantes | Pagos |
| Pago pendiente (recordatorio) | Plataforma | «Tenés un pago pendiente» | Pagos pendientes | Pagos |
| Aviso por vencer (3 días antes) | Plataforma | «Tu aviso vence pronto» | Avisos por vencer | Mis avisos con el código |
| Interesado sin responder > 48 h | Plataforma | «Tenés interesados sin responder» [PROPUESTA] | Interesados sin responder | Interesados filtrado por Nuevo |
| Respuesta a una consulta | Atención al cliente | «Respondimos tu consulta» | (siempre) | Ayuda y consultas |
| Completar datos de empresa | Atención al cliente | «Completá los datos de tu empresa» | (siempre) | Mi empresa |
| Novedades del sitio | Plataforma | «Importá avisos por categoría» | Noticias (desactivada por defecto) | Mis avisos |
| Bienvenida | Plataforma | «Te damos la bienvenida a vacamuerta.co» | (siempre) | Mi empresa |
| Verificación de empresa aprobada / rechazada | Atención al cliente | [PROPUESTA] | (siempre) | Mi empresa |

Formato: mensaje con título, texto corto, fecha y hora (`dd/mm/aaaa · hh:mm h`), badge «Nuevo» si no está leída y botón de acción. Filtros Todas/Sin leer y por origen; se puede marcar leída/no leída, eliminar y marcar todas.

### 13.2 Correos transaccionales
| Correo | Destinatario | Contenido mínimo |
|---|---|---|
| Verificar email / bienvenida | Anunciante | enlace de verificación, enlace al panel |
| Recuperar contraseña / «Cambiar contraseña» | Anunciante | enlace de un solo uso (expira en 1 h) |
| Nuevo contacto | Anunciante | nombre, mail, teléfono, mensaje, respuestas a preguntas, CV adjunto (enlace); botón «Responder» (`mailto:` con asunto `Re: {título}`) |
| Confirmación al postulante / consultante | Persona que contacta | «Tu mensaje fue enviado», datos del aviso |
| Estado del aviso (aprobado, rechazado con motivo, pausado, vence pronto, vencido) | Anunciante | título, código, fechas, enlace |
| Pago (creado, acreditado, rechazado, reembolsado) + comprobante | Anunciante | `P-n`, concepto, importe, medio |
| Consulta respondida | Anunciante | enlace a Ayuda y consultas |
| Invitación a BackOffice / recuperación | Usuario BO | enlace de un solo uso |
| Alerta interna: aviso pendiente, pago pendiente de acreditar | Moderadores / Finanzas | resumen y enlace al BackOffice [PROPUESTA] |

Remitente `no-reply@vacamuerta.co`; consultas a `soporte@vacamuerta.co` (L–V de 9 a 18 h). Idioma: español (voseo rioplatense).

### 13.3 WhatsApp
- **Enlaces `wa.me`:** en listados, fichas y en «Interesados» (§7.7). Se arman con el teléfono en formato internacional sin `+` (ejemplo `5492990000001`). Solo se ofrecen si el tipo de aviso lo permite (`chan = mailwa`) y el anunciante tiene `recibir_wa`.
- **Mensaje del formulario al anunciante por WhatsApp:** las fichas dicen «Tu mensaje le llega al anunciante por mail y por WhatsApp». Para enviar ese WhatsApp el sistema necesita **WhatsApp Business Cloud API** con plantillas aprobadas, o limitarse al botón `wa.me` en la ficha [BRECHA, Q-17].

### 13.4 Noticias y eventos del Home [BRECHA]
El Home muestra bloques de noticias y eventos (§5.1) pero no existe CMS ni fuente de datos definida (Q-12). **[PROPUESTA]** Tablas `noticia` (`titulo, bajada, cuerpo, imagen, fuente, url_fuente, publicada_en, estado`) y `evento` (`titulo, fecha, localidad, url, estado`) administrables desde el BackOffice (nueva sección «Contenido») o importadas desde un feed RSS/fuentes validadas; no hay pantallas diseñadas.

### 13.5 FAQ editables [BRECHA]
Las 6 preguntas frecuentes de Ayuda están escritas en el diseño; **[PROPUESTA]** guardarlas en una tabla `faq` (`pregunta, respuesta, orden, activa`) editable desde Configuración.

---

## 14. Requisitos no funcionales

### 14.1 SEO y estructura técnica
- **Ruta y jerarquía:** máx. 3 niveles de URL; minúsculas, sin acentos, guiones. 7 secciones de contenido (Industria, Negocios, Empleo, Vivienda, Proveedores, Comercios, Esparcimiento) y 68 páginas en 3 fases (24 / 32 / 12). Ver §4.1–4.2.
- **Indexación:** páginas generadas (por localidad o categoría) con menos de **5 avisos** → `noindex,follow` y fuera del sitemap. Fichas de avisos no activos → 404/410 y fuera del sitemap. Páginas de cuenta y BackOffice → `noindex`.
- **Datos estructurados (JSON-LD):** `JobPosting` en empleos (título, descripción, empresa, ubicación, tipo de empleo, fecha, `validThrough` = `vence_en`, salario si existe), `LocalBusiness`/`Organization` en proveedores y alojamientos, `Product` o `Vehicle` en vehículos [PROPUESTA], `BreadcrumbList` en todas las páginas con migas.
- **Canonicales y paginación:** `rel=canonical` sin parámetros de filtro; los filtros combinados no se indexan; «Mostrar más avisos» es progresivo pero tiene paginación rastreable (`?pagina=2`) [PROPUESTA].
- **Sitemaps:** `sitemap.xml` por sección, actualizado al aprobar/vencer; `hreflang` entre ES y EN.
- **Pie legal:** «Sitio independiente, no oficial. No es asesoramiento de inversión, legal ni contable.», «© 2026 Dibrand LLC · powered by dibrand.co».

### 14.2 Internacionalización
- **ES** (por defecto, voseo rioplatense) y **EN** solo en 10 páginas bajo `/en/` con `hreflang` y revisión por un agente. Los avisos y la cuenta **no** tienen versión en inglés.
- Formatos: fechas `dd/mm/aaaa`; importes `$ 45.000` (separador de miles `.`), sin decimales; moneda USD como `U$S`.
- Pluralización según número («1 aviso», «2 avisos»); edad del aviso: «hoy», «ayer», «hace N días» (≤ 30), «hace N mes(es)», «hace N año(s)».

### 14.3 Accesibilidad (WCAG 2.1 AA)
Basado en lo que ya resuelve el diseño: `aria-current` en navegación, `aria-expanded` en acordeones y menús, `role="alert"` en errores y `role="status"` en toasts, etiquetas visibles asociadas a los campos, `Esc` cierra menús y cajones, foco visible, objetivos táctiles ≥ 44 px [PROPUESTA], contraste ≥ 4,5:1 (Deep Teal `#042F34` sobre Mint `#B5F2DB`, etc.), flechas del teclado para mover el pin del mapa, texto alternativo en logos y fotos («Foto n de N: nombre»). Los errores no dependen solo del color.

### 14.4 Contenido editorial y mapa
El mapa isométrico de Vaca Muerta y las páginas editoriales siguen el documento «mapa-isometrico-vaca-muerta» y el documento SEO; quedan **fuera del alcance transaccional** de este PRD. El backend solo expone `GET /localidades` (id, nombre, provincia, coordenadas) para ubicar los pines; coordenadas de referencia (Añelo −38,3517/−68,7886; Rincón de los Sauces −37,3833/−68,9167; Neuquén −38,9516/−68,0591, etc.) provienen de la lista de Configuración [PROPUESTA: agregar `lat`/`lng` a `localidad`].

### 14.5 Rendimiento
Objetivos [PROPUESTA]: LCP ≤ 2,5 s y CLS ≤ 0,1 en móvil 4G; listado de 10 avisos y facetas ≤ 400 ms (p95); imágenes en WebP/AVIF con varios tamaños y `loading="lazy"`; CDN; paginación por cursor; caché de `config/listas` y de listados públicos con invalidación al aprobar/pausar/vencer. Disponibilidad ≥ 99,5 %.

### 14.6 Seguridad
- Cookies de sesión `HttpOnly; Secure; SameSite=Lax`, CSRF en formularios, CORS cerrado, cabeceras CSP/HSTS.
- Hash de contraseñas con argon2id/bcrypt; límite de intentos y *rate limiting* en login, registro, contacto y subida de archivos; captcha invisible en formularios públicos.
- Subidas: validar tipo real (MIME + firma), tamaño, antivirus; almacenamiento privado para CV y comprobantes (URL firmadas, 15 min), público para fotos y logos.
- Autorización por rol en cada endpoint `/bo`; un anunciante solo accede a sus datos (comprobar `anunciante_id` en todas las consultas).
- Sanitización de HTML y escape de salida; neutralización de fórmulas en CSV exportados.
- Auditoría (§10.3); copias de seguridad diarias; secretos fuera del código.
- Pagos: firma del webhook, idempotencia por `ref_externa`, importes tomados del servidor (nunca del cliente).

### 14.7 Privacidad y datos personales
- Cumplir la **Ley 25.326 de Protección de Datos Personales** (Argentina): finalidad, consentimiento en el registro (casilla de términos), derecho de acceso/rectificación/supresión, registro de la base ante la AAIP si corresponde [PROPUESTA: validar con asesoría legal].
- Datos sensibles: CV, teléfonos y mails de postulantes; acceso restringido a roles BackOffice autorizados; retención configurable (p. ej. 24 meses) y borrado al eliminar el aviso o la cuenta.
- Páginas legales requeridas: Términos y condiciones, Política de privacidad, Política de cookies, Reglas de publicación [BRECHA: no diseñadas].
- El mail de contacto del anunciante **no se publica** en la ficha; solo recibe mensajes del formulario (el diseño oculta el correo). Se puede ocultar el nombre de la empresa en empleos.

---

## 15. Integraciones

| Integración | Uso | Notas |
|---|---|---|
| **Mercado Pago** | Cobro de avisos (Checkout Pro) y webhooks | Credenciales por ambiente; conciliación contra `pago.ref_externa` |
| **Pasarela de tarjeta** | «Tarjeta de crédito o débito» | Se puede resolver con Mercado Pago o una pasarela local (Q-15) |
| **Transferencia bancaria** | Alta manual de pago y acreditación en BackOffice | CBU/alias y comprobante |
| **Google Identity (OAuth)** | «Continuar con Gmail» | Prototipo: solo `@gmail.com` (Q-04) |
| **Google Maps** | Mapa de la empresa (embed) y del aviso (Vivienda) con pin, «Abrir en Google Maps» | Producción: *Maps Embed API* con clave; geocodificar la dirección al guardar |
| **Servicio de correo transaccional** | §13.2 | SPF/DKIM/DMARC en el dominio |
| **WhatsApp** | `wa.me` y, si se aprueba, Business Cloud API | Q-17 |
| **IA generativa** | «Mejorar con IA» de la descripción del empleo | Prompt de especialista en RR. HH.; respuesta por *streaming*; botón «Deshacer»; *fallback* local si falla el servicio; límite de caracteres de entrada y de uso por usuario |
| **Almacenamiento de objetos + CDN** | Fotos, logos, CV, comprobantes | Privado/público según tipo |
| **Analítica** | Eventos del §16 | GA4 o similar con consentimiento |
| **Buscador** | Listados y facetas | §10.4 |
| **Facturación electrónica (ARCA)** | Facturas a anunciantes | **Fuera de alcance de v1** (Q-08) |

---

## 16. Analítica y métricas

**Contadores de producto**
- `vistas` por aviso: incrementar al abrir la ficha, con deduplicación por sesión/IP/aviso en 30 minutos y exclusión de bots; el BackOffice y la cuenta muestran el total acumulado.
- Contactos por aviso y por período, por medio.

**Eventos sugeridos [PROPUESTA]:** `view_listing`, `apply_filter` (faceta, valor), `view_item` (código, sección, tipo), `click_whatsapp`, `submit_contact` (medio), `start_publish`, `step_complete` (1–4), `publish_submit`, `payment_start`, `payment_success`, `payment_fail`, `import_csv`, `register`, `login`, `search` (término, resultados), `ai_improve_used`.

**Métricas de éxito** (valores a definir, Q-01): avisos activos por sección; contactos generados por aviso; tasa de aprobación y tiempo de revisión; % de avisos de pago sobre el total; ingresos acreditados; anunciantes activos y verificados; retención de anunciantes (republicación); posiciones y tráfico orgánico de las páginas SEO.

---

## 17. Alcance, fases y fuera de alcance

**Fase 0 — Lanzamiento (diseñada):** landing con captura de interesados (§3.1).
**Fase 1 — Empleo + plataforma base:** sitio público de Empleos (listado, ficha, postulación con CV y preguntas), publicar empleo (4 pasos, tipos Simple/Destacado/Premium, IA), cuenta del anunciante completa (acceso, panel, avisos, interesados, pagos, empresa, ayuda, ajustes, notificaciones, importación), BackOffice completo, pagos con Mercado Pago/transferencia, SEO de las secciones Industria, Negocios y Empleo, EN en 10 páginas.
**Fase 2 — Vivienda y hospedaje:** listado, ficha con mapa y galería, publicar, preguntas del aviso.
**Fase 3 — Proveedores y servicios.**
**Vehículos:** diseñado; fase a definir (Q-02). **Compra venta:** oculta.
**Contenido SEO:** 68 páginas en tres fases (24/32/12) coordinadas con las fases de producto.

**Fuera de alcance de v1:** cuenta para postulantes/compradores (favoritos y alertas persistentes, §5.6), chat interno, aplicación nativa, facturación electrónica, mapa isométrico interactivo, perfil de trabajador y alertas de empleo, CMS completo para páginas editoriales, pasarela de suscripciones, reseñas.

---

## 18. Preguntas abiertas (para el equipo)

Marcadas con su ID; la **opción propuesta** es la que se asumió en este PRD.

| ID | Pregunta | Opción propuesta (asumida) | Impacto |
|---|---|---|---|
| Q-01 | ¿Cuáles son las metas numéricas de tracción a 3 y 6 meses (avisos, anunciantes, contactos, ingresos)? | Sin cifras; definir antes del lanzamiento | Métricas, planificación |
| Q-02 | ¿En qué fase sale **Vehículos**? Está diseñado pero el orden de apertura es Empleo → Vivienda → Proveedores. | Después de Proveedores | Alcance de cada fase |
| Q-03 | ¿Los avisos **Simple** (gratis) se publican directo o pasan por moderación? ¿Un aviso de pago puede aprobarse antes de acreditar el pago? ¿Qué pasa con el aviso si se reembolsa? | Todos pasan por revisión; los de pago requieren pago acreditado; reembolso pausa el aviso | Estados, moderación, cobro |
| Q-04 | ¿«Gmail» significa solo cuentas `@gmail.com` o cualquier cuenta de Google (incluido Workspace)? | Cualquier cuenta de Google verificada | Registro |
| Q-05 | ¿Habrá cuenta para postulantes/compradores (favoritos, historial de postulaciones, alertas)? | No en v1 | Alcance, datos |
| Q-06 | ¿**Empresa** y **Particular** tienen diferencias (pantalla «Mi empresa», verificación, límites, tipos de aviso)? ¿Qué documentación exige la verificación? | Solo Empresa verifica; Particular sin pantalla de empresa | Cuenta, BackOffice |
| Q-07 | ¿El reloj de vencimiento corre mientras el aviso está **pausado**? ¿«Reactivar» recalcula la fecha? | Sigue corriendo; reactivar no recalcula | Vencimiento |
| Q-08 | ¿Se emitirá **factura electrónica** (ARCA) por los avisos pagos? | No en v1; comprobante interno | Pagos, legal |
| Q-09 | ¿Orden de los resultados: Premium > Destacado > Simple fijo o rotativo? | Preferente por tipo, luego fecha | Listados |
| Q-10 | **Fotos**: el formulario del anunciante permite hasta 20 y el BackOffice 10. ¿Cuál es el máximo? | 10 en ambos | Formularios, almacenamiento |
| Q-11 | ¿Dónde responde el equipo las **consultas** de Ayuda? El BackOffice no tiene bandeja. | Agregar «Consultas» al BackOffice (rol Soporte) | BackOffice |
| Q-12 | ¿Cuál es el origen de **noticias y eventos** del Home y quién los carga? | Tablas administrables desde BackOffice | Home, BackOffice |
| Q-13 | ¿Unificar los valores de **Nivel de experiencia** y **Carga laboral** (Configuración vs listados)? | Los de Configuración son los únicos; se actualizan listado y ficha | Datos, filtros |
| Q-14 | Al **suspender** un anunciante: ¿se pausan sus avisos activos y se bloquea el ingreso? | Sí a ambas | Anunciantes |
| Q-15 | **Checkout y transferencia:** ¿qué pasarela de tarjeta se usará, qué datos bancarios y cuántas cuotas? ¿Se cobra comisión? | Mercado Pago para tarjeta y billetera; transferencia manual | Pagos |
| Q-16 | Los **códigos** difieren: cuenta usa `VM-2045` y `P-1044`; BackOffice usa `AV-0001` y `PG-1051`. ¿Un solo formato? | `VM-nnnn` para avisos y `PG-nnnn` para pagos | Datos |
| Q-17 | ¿El mensaje del formulario llega por WhatsApp automático (Business API) o solo por mail y botón `wa.me`? | Solo mail + botón; Business API en fase posterior | Integraciones |
| Q-18 | ¿**Rechazo con motivo** (campo obligatorio y motivos predefinidos)? El diseño del BO no lo contempla pero el panel del anunciante lo muestra. | Obligatorio | BackOffice |
| Q-19 | ¿Política de **contraseñas** (el prototipo usa ≥ 6 al registrar y ≥ 8 al cambiar) y 2FA para BackOffice? | ≥ 8 con letra y número; 2FA para roles altos | Seguridad |
| Q-20 | **Retención** de datos (contactos, CV, avisos vencidos, cuentas eliminadas) y textos legales (términos, privacidad, reglas de publicación). | 24 meses para CV/contactos; textos a redactar con asesoría | Legal |
| Q-21 | ¿**Reportar aviso** (enlace «reportá este aviso») tiene flujo y bandeja de moderación? | Sí, cola en BackOffice | Moderación |
| Q-22 | ¿Qué sucede cuando se alcanza el **límite de contactos** del tipo? | Se muestra mensaje y se deja de aceptar formularios | Contactos |

---

## Anexo A. Glosario
- **Aviso:** publicación de un anunciante en una sección (empleo, vivienda, vehículo, servicio).
- **Tipo de aviso / plan:** Simple, Destacado o Premium (precio, duración, límites y estilo configurables por sección).
- **Anunciante:** persona o empresa con cuenta que publica.
- **Interesado / contacto:** persona que escribe a un aviso (postulación, consulta, pedido de presupuesto).
- **Sección:** rubro del sitio (Empleos, Vivienda y hospedaje, Vehículos, Proveedores y servicios; ampliable).
- **Combo:** lista de opciones configurable (por ejemplo Nivel de experiencia).
- **BackOffice:** panel interno de gestión.
- **Facetas:** filtros con conteos en vivo.

## Anexo B. Correspondencia con el diseño
Las 65 pantallas se agrupan en 5 páginas del lienzo: 01 Landing, 02 Home y categorías, 03 Publicar avisos, 04 Cuenta del anunciante, 05 BackOffice. El inventario completo con el mapeo a secciones del PRD está en §3. Las secciones que sustentan cada área son: sitio público §5, publicar §6, cuenta §7, BackOffice §8, reglas §9, datos §10, API §11, validaciones §12.
