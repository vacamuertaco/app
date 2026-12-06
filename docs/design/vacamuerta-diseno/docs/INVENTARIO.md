# Inventario de pantallas

Generado desde `pantallas/canvas.json` y los archivos `.dc.html`. Total: **133 archivos**.

Las variantes «Celular 390» importan el componente de escritorio con `<dc-import>`: el diseño es el mismo y responde con `@container`. Los estados se eligen con la propiedad indicada (por defecto, la primera).

## Bloque 0 · Base: panel y publicación

| Archivo | Artboard | Tipo | Estados / variantes | Envuelve a |
|---|---|---|---|---|
| `MiEmpresa.dc.html` | Mi empresa · Desktop 1440 | Desktop 1440 | tipo: empresa, persona | — |
| `MobileMiEmpresa.dc.html` | Mi empresa · Celular 390 | Celular 390 | — | `MiEmpresa.dc.html` |
| `MobilePanel.dc.html` | Panel de control · Celular 390 | Celular 390 | — | `Panel.dc.html` |
| `MobilePublicar.dc.html` | Publicar · Celular 390 | Celular 390 | — | `Publicar.dc.html` |
| `MobilePublicarEmpleo.dc.html` | Cargar empleo · Celular 390 | Celular 390 | — | `PublicarEmpleo.dc.html` |
| `MobilePublicarInmueble.dc.html` | Cargar inmueble · Celular 390 | Celular 390 | — | `PublicarInmueble.dc.html` |
| `MobilePublicarRevisar.dc.html` | Revisar y publicar · Celular 390 | Celular 390 | — | `PublicarRevisar.dc.html` |
| `MobilePublicarServicio.dc.html` | Publicar servicio · Celular 390 | Celular 390 | — | `PublicarServicio.dc.html` |
| `MobilePublicarTipo.dc.html` | Tipo de aviso · Celular 390 | Celular 390 | — | `PublicarTipo.dc.html` |
| `MobilePublicarVehiculo.dc.html` | Cargar vehículo · Celular 390 | Celular 390 | — | `PublicarVehiculo.dc.html` |
| `Panel.dc.html` | Panel de control · Desktop 1440 | Desktop 1440 | — | — |
| `Publicar.dc.html` | Publicar · Elegir categoría · Desktop 1440 | Desktop 1440 | — | — |
| `PublicarEmpleo.dc.html` | Publicar · Cargar empleo · Desktop 1440 | Desktop 1440 | estado: normal, cargando, error | — |
| `PublicarInmueble.dc.html` | Publicar · Cargar inmueble · Desktop 1440 | Desktop 1440 | estado: normal, cargando, error | — |
| `PublicarRevisar.dc.html` | Publicar · Revisar y publicar · Desktop 1440 | Desktop 1440 | tipo: simple, destacado, premium<br>resultado: revisar, error-validacion, error-servidor, redirigiendo, checkout, publicado, pago-aprobado, pago-pendiente, pago-rechazado | — |
| `PublicarServicio.dc.html` | Publicar · Servicio · Desktop 1440 | Desktop 1440 | estado: normal, cargando, error | — |
| `PublicarTipo.dc.html` | Publicar · Tipo de aviso · Desktop 1440 | Desktop 1440 | tipo: simple, destacado, premium | — |
| `PublicarVehiculo.dc.html` | Publicar · Cargar vehículo · Desktop 1440 | Desktop 1440 | estado: normal, cargando, error | — |

## Bloque 0 · Base: sitio público

| Archivo | Artboard | Tipo | Estados / variantes | Envuelve a |
|---|---|---|---|---|
| `ComoFunciona.dc.html` | Cómo funciona y planes · Desktop 1440 | Desktop 1440 | — | — |
| `Contacto.dc.html` | Contacto · Desktop 1440 | Desktop 1440 | — | — |
| `Cookies.dc.html` | Cookies · Borrador · Desktop 1440 | Desktop 1440 | — | `Legal.dc.html (doc=cookies)` |
| `Empleos.dc.html` | Empleos · Resultados · Desktop 1440 | Desktop 1440 | estado: resultados, filtrado, vacio, cargando, error | — |
| `FichaEmpleo.dc.html` | Ficha de empleo · Premium · Desktop 1440 | Desktop 1440 | estado: publicado, cargando, error, no-disponible<br>denuncia: cerrada, abierta, error-validacion, enviando, error-servidor, exito | — |
| `FichaInmueble.dc.html` | Ficha de inmueble · Desktop 1440 | Desktop 1440 | estado: publicado, cargando, error, no-disponible<br>denuncia: cerrada, abierta, error-validacion, enviando, error-servidor, exito | — |
| `FichaNota.dc.html` | Ficha de nota · Desktop 1440 | Desktop 1440 | nota: cv-yacimiento, licencia-profesional, alquilar-anelo, pickup-usada, presupuesto-gasista, diagramas | — |
| `FichaProveedor.dc.html` | Ficha de servicio · Desktop 1440 | Desktop 1440 | servicio: plomero, transporte, nutri<br>estado: publicado, cargando, error, no-disponible<br>denuncia: cerrada, abierta, error-validacion, enviando, error-servidor, exito | — |
| `FichaVehiculo.dc.html` | Ficha de vehículo · Desktop 1440 | Desktop 1440 | vehiculo: hilux, ranger, sprinter, amarok<br>estado: publicado, cargando, error, no-disponible<br>denuncia: cerrada, abierta, error-validacion, enviando, error-servidor, exito | — |
| `Inmuebles.dc.html` | Inmuebles · Resultados · Desktop 1440 | Desktop 1440 | estado: resultados, filtrado, vacio, cargando, error | — |
| `Legal.dc.html` | Componente · Legales (lo usan Términos, Privacidad, Reglas y Cookies) | Desktop 1440 | doc: terminos, privacidad, reglas, cookies | — |
| `Main.dc.html` | Home · Desktop 1440 | Desktop 1440 | — | — |
| `MobileComoFunciona.dc.html` | Cómo funciona · Celular 390 | Celular 390 | — | `ComoFunciona.dc.html` |
| `MobileContacto.dc.html` | Contacto · Celular 390 | Celular 390 | — | `Contacto.dc.html` |
| `MobileEmpleos.dc.html` | Empleos · Celular 390 | Celular 390 | — | `Empleos.dc.html` |
| `MobileFichaEmpleo.dc.html` | Ficha de empleo · Celular 390 | Celular 390 | — | `FichaEmpleo.dc.html` |
| `MobileFichaInmueble.dc.html` | Ficha de inmueble · Celular 390 | Celular 390 | — | `FichaInmueble.dc.html` |
| `MobileFichaNota.dc.html` | Ficha de nota · Celular 390 | Celular 390 | — | `FichaNota.dc.html` |
| `MobileFichaProveedor.dc.html` | Ficha de servicio · Celular 390 | Celular 390 | — | `FichaProveedor.dc.html` |
| `MobileFichaVehiculo.dc.html` | Ficha de vehículo · Celular 390 | Celular 390 | — | `FichaVehiculo.dc.html` |
| `MobileInmuebles.dc.html` | Inmuebles · Celular 390 | Celular 390 | — | `Inmuebles.dc.html` |
| `MobileLegal.dc.html` | Legales · Celular 390 | Celular 390 | — | `Legal.dc.html` |
| `MobileMain.dc.html` | Home · Celular 390 | Celular 390 | — | `Main.dc.html` |
| `MobileNotas.dc.html` | Notas · Celular 390 | Celular 390 | — | `Notas.dc.html` |
| `MobilePerfilPublico.dc.html` | Perfil público · Celular 390 | Celular 390 | — | `PerfilPublico.dc.html` |
| `MobilePreguntasFrecuentes.dc.html` | Preguntas frecuentes · Celular 390 | Celular 390 | — | `PreguntasFrecuentes.dc.html` |
| `MobileProveedores.dc.html` | Servicios · Celular 390 | Celular 390 | — | `Proveedores.dc.html` |
| `MobileReportarAviso.dc.html` | Reportar un aviso · Celular 390 | Celular 390 | — | `ReportarAviso.dc.html` |
| `MobileSobreNosotros.dc.html` | Sobre vacamuerta.co · Celular 390 | Celular 390 | — | `SobreNosotros.dc.html` |
| `MobileVehiculos.dc.html` | Vehículos · Celular 390 | Celular 390 | — | `Vehiculos.dc.html` |
| `Notas.dc.html` | Notas · Listado · Desktop 1440 | Desktop 1440 | — | — |
| `PerfilPublico.dc.html` | Perfil público de empresa · Desktop 1440 | Desktop 1440 | — | — |
| `PreguntasFrecuentes.dc.html` | Preguntas frecuentes · Desktop 1440 | Desktop 1440 | — | — |
| `Privacidad.dc.html` | Privacidad · Borrador · Desktop 1440 | Desktop 1440 | — | `Legal.dc.html (doc=privacidad)` |
| `PrototipoPremium.dc.html` | Prototipo · Tarjeta Premium (3 variantes) | Desktop 1440 | — | — |
| `Proveedores.dc.html` | Servicios · Resultados · Desktop 1440 | Desktop 1440 | estado: resultados, filtrado, vacio, cargando, error | — |
| `ReglasPublicacion.dc.html` | Reglas de publicación · Borrador · Desktop 1440 | Desktop 1440 | — | `Legal.dc.html (doc=reglas)` |
| `ReportarAviso.dc.html` | Reportar un aviso · Desktop 1440 | Desktop 1440 | — | — |
| `SobreNosotros.dc.html` | Sobre vacamuerta.co · Desktop 1440 | Desktop 1440 | — | — |
| `Terminos.dc.html` | Términos · Borrador · Desktop 1440 | Desktop 1440 | — | `Legal.dc.html (doc=terminos)` |
| `Vehiculos.dc.html` | Vehículos · Resultados · Desktop 1440 | Desktop 1440 | estado: resultados, filtrado, vacio, cargando, error | — |

## Bloque 1 · Cuenta

| Archivo | Artboard | Tipo | Estados / variantes | Envuelve a |
|---|---|---|---|---|
| `Acceso.dc.html` | Ingresar · Desktop 1440 | Desktop 1440 | modo: ingresar, crear | — |
| `Activacion.dc.html` | Activar cuenta · Desktop 1440 | Desktop 1440 | paso: email, vencido, vencido-reenviado, vencido-error-servidor, listo | — |
| `Ajustes.dc.html` | Ajustes de la cuenta · Desktop 1440 | Desktop 1440 | estado: con-datos, cargando, error-validacion, error-servidor, exito, eliminada | — |
| `CrearCuenta.dc.html` | Crear cuenta · Desktop 1440 | Desktop 1440 | — | `Acceso.dc.html (modo=crear)` |
| `CuentaActivada.dc.html` | Cuenta activada · Desktop 1440 | Desktop 1440 | — | `Activacion.dc.html (paso=listo)` |
| `EmailActivacion.dc.html` | Email de activación | Email 600 | — | — |
| `EmailRecuperarContrasena.dc.html` | Email · Recuperar contraseña | Email 600 | — | — |
| `LinkActivacionVencido.dc.html` | Link de activación vencido · Desktop 1440 | Desktop 1440 | — | `Activacion.dc.html (paso=vencido)` |
| `MobileAcceso.dc.html` | Ingresar · Celular 390 | Celular 390 | — | `Acceso.dc.html` |
| `MobileActivacion.dc.html` | Activar cuenta · Celular 390 | Celular 390 | — | `Activacion.dc.html` |
| `MobileAjustes.dc.html` | Ajustes · Celular 390 | Celular 390 | — | `Ajustes.dc.html` |
| `MobileCrearCuenta.dc.html` | Crear cuenta · Celular 390 | Celular 390 | — | `CrearCuenta.dc.html` |
| `MobileLinkActivacionVencido.dc.html` | Link de activación vencido · Celular 390 | Celular 390 | — | `Activacion.dc.html (paso=vencido)` |
| `MobileRecuperarContrasena.dc.html` | Recuperar contraseña · Celular 390 | Celular 390 | — | `RecuperarContrasena.dc.html` |
| `RecuperarContrasena.dc.html` | Recuperar contraseña · Desktop 1440 | Desktop 1440 | vista: pedir, pedir-error-validacion, pedir-cargando, pedir-error-servidor, enviado, nueva, nueva-error-validacion, nueva-cargando, nueva-error-servidor, vencido, exito | — |

## Bloque 2 · Panel del anunciante

| Archivo | Artboard | Tipo | Estados / variantes | Envuelve a |
|---|---|---|---|---|
| `AvisoPublicado.dc.html` | Aviso publicado · Desktop 1440 | Desktop 1440 | variante: simple, pago-aprobado, borrador, cargando, error-servidor | — |
| `AyudaYConsultas.dc.html` | Ayuda y consultas · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-validacion, error-servidor, exito | — |
| `Error.dc.html` | Componente de error (tipo: 404 / 500 / mantenimiento / sesión expirada) | Desktop 1440 | tipo: 404, 500, mantenimiento, sesion-expirada | — |
| `Error404.dc.html` | Error 404 · Desktop 1440 | Desktop 1440 | — | `Error.dc.html (tipo=404)` |
| `Error500.dc.html` | Error 500 · Desktop 1440 | Desktop 1440 | — | `Error.dc.html (tipo=500)` |
| `ImportarAvisos.dc.html` | Importar avisos · Fase posterior · Desktop 1440 | Desktop 1440 | estado: inicio, cargando, con-datos, error-validacion, error-servidor, exito | — |
| `Interesados.dc.html` | Interesados · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-validacion, error-servidor, exito | — |
| `Mantenimiento.dc.html` | Mantenimiento · Desktop 1440 | Desktop 1440 | — | `Error.dc.html (tipo=mantenimiento)` |
| `MisAvisos.dc.html` | Mis avisos · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `MobileAvisoPublicado.dc.html` | Aviso publicado · Celular 390 | Celular 390 | — | `AvisoPublicado.dc.html` |
| `MobileAyudaYConsultas.dc.html` | Ayuda y consultas · Celular 390 | Celular 390 | — | `AyudaYConsultas.dc.html` |
| `MobileError404.dc.html` | Error 404 · Celular 390 | Celular 390 | — | `Error.dc.html (tipo=404)` |
| `MobileError500.dc.html` | Error 500 · Celular 390 | Celular 390 | — | `Error.dc.html (tipo=500)` |
| `MobileImportarAvisos.dc.html` | Importar avisos · Celular 390 | Celular 390 | — | `ImportarAvisos.dc.html` |
| `MobileInteresados.dc.html` | Interesados · Celular 390 | Celular 390 | — | `Interesados.dc.html` |
| `MobileMantenimiento.dc.html` | Mantenimiento · Celular 390 | Celular 390 | — | `Error.dc.html (tipo=mantenimiento)` |
| `MobileMisAvisos.dc.html` | Mis avisos · Celular 390 | Celular 390 | — | `MisAvisos.dc.html` |
| `MobileNotificaciones.dc.html` | Notificaciones · Celular 390 | Celular 390 | — | `Notificaciones.dc.html` |
| `MobilePagoResultado.dc.html` | Resultado del pago · Celular 390 | Celular 390 | — | `PagoResultado.dc.html` |
| `MobilePagos.dc.html` | Pagos · Celular 390 | Celular 390 | — | `Pagos.dc.html` |
| `MobileSesionExpirada.dc.html` | Sesión expirada · Celular 390 | Celular 390 | — | `Error.dc.html (tipo=sesion-expirada)` |
| `Notificaciones.dc.html` | Notificaciones · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `PagoResultado.dc.html` | Resultado del pago (Mercado Pago) · Desktop 1440 | Desktop 1440 | resultado: aprobado, pendiente, rechazado, cargando, error-servidor, sin-datos | — |
| `Pagos.dc.html` | Pagos · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `SesionExpirada.dc.html` | Sesión expirada · Desktop 1440 | Desktop 1440 | — | `Error.dc.html (tipo=sesion-expirada)` |

## Bloque 3 · BackOffice

| Archivo | Artboard | Tipo | Estados / variantes | Envuelve a |
|---|---|---|---|---|
| `BOAnunciantes.dc.html` | BO-06 · Anunciantes · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `BOConfiguracion.dc.html` | BO-12 · Configuración · Desktop 1440 | Desktop 1440 | estado: con-datos, cargando, error-validacion, error-servidor, exito | — |
| `BOContacto.dc.html` | BO-08 · Bandeja de contacto (C-xxxxx) · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-validacion, error-servidor, exito | — |
| `BOContactos.dc.html` | BO-05 · Contactos · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `BOLogin.dc.html` | BO-01 · Ingresar · Desktop 1440 | Desktop 1440 | estado: con-datos, error-validacion, credenciales-incorrectas, cargando, verificacion, error-servidor, exito | — |
| `BONotaEditor.dc.html` | BO-10 · Editor de notas · Desktop 1440 | Desktop 1440 | estado: nueva, con-datos, cargando, error-validacion, error-servidor, exito | — |
| `BONotas.dc.html` | BO-09 · Notas · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `BOPagos.dc.html` | BO-07 · Pagos recibidos · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `BOPanel.dc.html` | BO-02 · Panel con período · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor | — |
| `BOPublicaciones.dc.html` | BO-03 · Publicaciones · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `BOReportes.dc.html` | BO-04 · Bandeja de reportes (R-xxxx) · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `BORubros.dc.html` | BO-11 · Rubros y subrubros · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-validacion, error-servidor, exito | — |
| `BOUsuarios.dc.html` | BO-13 · Usuarios BO · Desktop 1440 | Desktop 1440 | estado: con-datos, vacio, cargando, error-servidor, exito | — |
| `MobileBOAnunciantes.dc.html` | BO-06 · Anunciantes · Celular 390 | Celular 390 | — | `BOAnunciantes.dc.html` |
| `MobileBOConfiguracion.dc.html` | BO-12 · Configuración · Celular 390 | Celular 390 | — | `BOConfiguracion.dc.html` |
| `MobileBOContacto.dc.html` | BO-08 · Bandeja de contacto · Celular 390 | Celular 390 | — | `BOContacto.dc.html` |
| `MobileBOContactos.dc.html` | BO-05 · Contactos · Celular 390 | Celular 390 | — | `BOContactos.dc.html` |
| `MobileBOLogin.dc.html` | BO-01 · Ingresar · Celular 390 | Celular 390 | — | `BOLogin.dc.html` |
| `MobileBONotaEditor.dc.html` | BO-10 · Editor de notas · Celular 390 | Celular 390 | — | `BONotaEditor.dc.html` |
| `MobileBONotas.dc.html` | BO-09 · Notas · Celular 390 | Celular 390 | — | `BONotas.dc.html` |
| `MobileBOPagos.dc.html` | BO-07 · Pagos recibidos · Celular 390 | Celular 390 | — | `BOPagos.dc.html` |
| `MobileBOPanel.dc.html` | BO-02 · Panel con período · Celular 390 | Celular 390 | — | `BOPanel.dc.html` |
| `MobileBOPublicaciones.dc.html` | BO-03 · Publicaciones · Celular 390 | Celular 390 | — | `BOPublicaciones.dc.html` |
| `MobileBOReportes.dc.html` | BO-04 · Bandeja de reportes · Celular 390 | Celular 390 | — | `BOReportes.dc.html` |
| `MobileBORubros.dc.html` | BO-11 · Rubros y subrubros · Celular 390 | Celular 390 | — | `BORubros.dc.html` |
| `MobileBOUsuarios.dc.html` | BO-13 · Usuarios BO · Celular 390 | Celular 390 | — | `BOUsuarios.dc.html` |

## Bloque 4 · Emails

| Archivo | Artboard | Tipo | Estados / variantes | Envuelve a |
|---|---|---|---|---|
| `EmailAvisoPausadoReportes.dc.html` | Email · Aviso pausado por reportes | Email 600 | — | — |
| `EmailAvisoPublicado.dc.html` | Email · Aviso publicado | Email 600 | — | — |
| `EmailConsultaRespondida.dc.html` | Email · Consulta respondida | Email 600 | — | — |
| `EmailDestaquePorVencer.dc.html` | Email · Destaque por vencer (3 días antes) | Email 600 | — | — |
| `EmailDestaqueVencido.dc.html` | Email · Destaque vencido | Email 600 | — | — |
| `EmailNuevoInteresado.dc.html` | Email · Nuevo interesado | Email 600 | — | — |
| `EmailPagoAprobado.dc.html` | Email · Pago aprobado | Email 600 | — | — |
| `EmailPagoRechazado.dc.html` | Email · Pago rechazado | Email 600 | — | — |

## Mapa de enlaces

Qué pantallas enlaza cada una (solo componentes, sin los envoltorios de celular).

- `Acceso.dc.html` → `Activacion.dc.html`, `Main.dc.html`, `Panel.dc.html`, `Privacidad.dc.html`, `RecuperarContrasena.dc.html`, `Terminos.dc.html`
- `Activacion.dc.html` → `Acceso.dc.html`, `CrearCuenta.dc.html`, `EmailActivacion.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Proveedores.dc.html`, `Publicar.dc.html`, `Vehiculos.dc.html`
- `Ajustes.dc.html` → `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`
- `AvisoPublicado.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`
- `AyudaYConsultas.dc.html` → `Ajustes.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`
- `BOAnunciantes.dc.html` → `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOConfiguracion.dc.html` → `BOAnunciantes.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOContacto.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOContactos.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOLogin.dc.html` → `BOPanel.dc.html`, `RecuperarContrasena.dc.html`
- `BONotaEditor.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`, `FichaNota.dc.html`
- `BONotas.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotaEditor.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOPagos.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOPanel.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOPublicaciones.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BOReportes.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BORubros.dc.html`, `BOUsuarios.dc.html`
- `BORubros.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BOUsuarios.dc.html`
- `BOUsuarios.dc.html` → `BOAnunciantes.dc.html`, `BOConfiguracion.dc.html`, `BOContacto.dc.html`, `BOContactos.dc.html`, `BOLogin.dc.html`, `BONotas.dc.html`, `BOPagos.dc.html`, `BOPanel.dc.html`, `BOPublicaciones.dc.html`, `BOReportes.dc.html`, `BORubros.dc.html`
- `ComoFunciona.dc.html` → `Acceso.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Contacto.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `EmailActivacion.dc.html` → `CuentaActivada.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`
- `EmailAvisoPausadoReportes.dc.html` → `AyudaYConsultas.dc.html`, `Main.dc.html`, `MisAvisos.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `ReglasPublicacion.dc.html`
- `EmailAvisoPublicado.dc.html` → `FichaEmpleo.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `PublicarTipo.dc.html`
- `EmailConsultaRespondida.dc.html` → `AyudaYConsultas.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`
- `EmailDestaquePorVencer.dc.html` → `Ajustes.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `PublicarTipo.dc.html`
- `EmailDestaqueVencido.dc.html` → `Ajustes.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `PublicarTipo.dc.html`
- `EmailNuevoInteresado.dc.html` → `Ajustes.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`
- `EmailPagoAprobado.dc.html` → `FichaEmpleo.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`
- `EmailPagoRechazado.dc.html` → `Main.dc.html`, `PagoResultado.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `PublicarTipo.dc.html`
- `EmailRecuperarContrasena.dc.html` → `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `RecuperarContrasena.dc.html`
- `Empleos.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `FichaEmpleo.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Error.dc.html` → `Acceso.dc.html`, `Contacto.dc.html`, `Main.dc.html`
- `FichaEmpleo.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PerfilPublico.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `FichaInmueble.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PerfilPublico.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `FichaNota.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `FichaProveedor.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PerfilPublico.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `FichaVehiculo.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PerfilPublico.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `ImportarAvisos.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`, `Publicar.dc.html`
- `Inmuebles.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaInmueble.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Interesados.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`, `Publicar.dc.html`
- `Legal.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Main.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaEmpleo.dc.html`, `FichaInmueble.dc.html`, `FichaNota.dc.html`, `FichaProveedor.dc.html`, `FichaVehiculo.dc.html`, `Inmuebles.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `MiEmpresa.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`, `PerfilPublico.dc.html`
- `MisAvisos.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `ImportarAvisos.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Panel.dc.html`, `Publicar.dc.html`, `PublicarTipo.dc.html`
- `Notas.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaNota.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Notificaciones.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Pagos.dc.html`, `Panel.dc.html`, `Publicar.dc.html`
- `PagoResultado.dc.html` → `AyudaYConsultas.dc.html`, `FichaEmpleo.dc.html`, `Main.dc.html`, `MisAvisos.dc.html`, `Pagos.dc.html`, `PublicarTipo.dc.html`
- `Pagos.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Panel.dc.html`, `Publicar.dc.html`
- `Panel.dc.html` → `Ajustes.dc.html`, `AyudaYConsultas.dc.html`, `Interesados.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `MisAvisos.dc.html`, `Notificaciones.dc.html`, `Pagos.dc.html`, `Publicar.dc.html`, `PublicarRevisar.dc.html`
- `PerfilPublico.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaProveedor.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `PreguntasFrecuentes.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaNota.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `PrototipoPremium.dc.html` → `FichaEmpleo.dc.html`, `FichaInmueble.dc.html`
- `Proveedores.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaProveedor.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Publicar.dc.html` → `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`
- `PublicarEmpleo.dc.html` → `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`, `PublicarTipo.dc.html`
- `PublicarInmueble.dc.html` → `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`, `PublicarTipo.dc.html`
- `PublicarRevisar.dc.html` → `FichaEmpleo.dc.html`, `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`, `PublicarEmpleo.dc.html`, `PublicarTipo.dc.html`, `ReglasPublicacion.dc.html`
- `PublicarServicio.dc.html` → `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`, `PublicarTipo.dc.html`
- `PublicarTipo.dc.html` → `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`, `PublicarEmpleo.dc.html`, `PublicarRevisar.dc.html`
- `PublicarVehiculo.dc.html` → `Main.dc.html`, `MiEmpresa.dc.html`, `Panel.dc.html`, `PreguntasFrecuentes.dc.html`, `Publicar.dc.html`, `PublicarTipo.dc.html`
- `RecuperarContrasena.dc.html` → `Acceso.dc.html`, `Contacto.dc.html`, `EmailRecuperarContrasena.dc.html`, `Main.dc.html`
- `ReportarAviso.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaInmueble.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `SobreNosotros.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `Terminos.dc.html`, `Vehiculos.dc.html`
- `Vehiculos.dc.html` → `Acceso.dc.html`, `ComoFunciona.dc.html`, `Contacto.dc.html`, `Cookies.dc.html`, `CrearCuenta.dc.html`, `Empleos.dc.html`, `FichaVehiculo.dc.html`, `Inmuebles.dc.html`, `Main.dc.html`, `Notas.dc.html`, `PreguntasFrecuentes.dc.html`, `Privacidad.dc.html`, `Proveedores.dc.html`, `ReglasPublicacion.dc.html`, `ReportarAviso.dc.html`, `SobreNosotros.dc.html`, `Terminos.dc.html`
