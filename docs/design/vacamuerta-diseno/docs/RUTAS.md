# Rutas sugeridas

Propuesta de URL para cada componente. Ajustala a las convenciones del repo.

## Sitio público

| Componente | Ruta |
|---|---|
| `Main.dc.html` | `/` |
| `Empleos.dc.html` | `/empleos` |
| `FichaEmpleo.dc.html` | `/empleos/[codigo]` |
| `Inmuebles.dc.html` | `/inmuebles` |
| `FichaInmueble.dc.html` | `/inmuebles/[codigo]` |
| `Vehiculos.dc.html` | `/vehiculos` |
| `FichaVehiculo.dc.html` | `/vehiculos/[codigo]` |
| `Proveedores.dc.html` | `/servicios` |
| `FichaProveedor.dc.html` | `/servicios/[codigo]` |
| `PerfilPublico.dc.html` | `/anunciantes/[slug]` |
| `Notas.dc.html` | `/notas` |
| `FichaNota.dc.html` | `/notas/[slug]` |
| `ComoFunciona.dc.html` | `/como-funciona` |
| `PreguntasFrecuentes.dc.html` | `/preguntas-frecuentes` |
| `SobreNosotros.dc.html` | `/sobre-nosotros` |
| `Contacto.dc.html` | `/contacto` |
| `Legal.dc.html` | `/legal` (Terminos, Privacidad, Cookies, ReglasPublicacion son envoltorios con la sección elegida) |
| `ReportarAviso.dc.html` | `/denunciar` (en la ficha se abre como slide-over) |

## Cuenta

| Componente | Ruta |
|---|---|
| `Acceso.dc.html` | `/ingresar` |
| `CrearCuenta.dc.html` | `/crear-cuenta` |
| `Activacion.dc.html` | `/activar` (paso: email, vencido, listo) |
| `CuentaActivada.dc.html` | `/activar/listo` |
| `LinkActivacionVencido.dc.html` | `/activar/vencido` |
| `RecuperarContrasena.dc.html` | `/recuperar` (vista: pedir, enviado, nueva, vencido, exito) |
| `Ajustes.dc.html` | `/panel/ajustes` |

## Publicar

| Componente | Ruta |
|---|---|
| `Publicar.dc.html` | `/publicar` |
| `PublicarEmpleo.dc.html` | `/publicar/empleo` |
| `PublicarInmueble.dc.html` | `/publicar/inmueble` |
| `PublicarVehiculo.dc.html` | `/publicar/vehiculo` |
| `PublicarServicio.dc.html` | `/publicar/servicio` |
| `PublicarTipo.dc.html` | `/publicar/tipo` |
| `PublicarRevisar.dc.html` | `/publicar/revisar` |
| `AvisoPublicado.dc.html` | `/publicar/listo` |
| `PagoResultado.dc.html` | `/pago/resultado` (vuelta de Mercado Pago) |

## Panel del anunciante

| Componente | Ruta |
|---|---|
| `Panel.dc.html` | `/panel` |
| `MisAvisos.dc.html` | `/panel/avisos` |
| `ImportarAvisos.dc.html` | `/panel/avisos/importar` (fase posterior) |
| `Interesados.dc.html` | `/panel/interesados` |
| `MiEmpresa.dc.html` | `/panel/empresa` |
| `Pagos.dc.html` | `/panel/pagos` |
| `Notificaciones.dc.html` | `/panel/notificaciones` |
| `AyudaYConsultas.dc.html` | `/panel/ayuda` |

## Errores

| Componente | Ruta |
|---|---|
| `Error404.dc.html` | `404` |
| `Error500.dc.html` | `500` |
| `Mantenimiento.dc.html` | `página de mantenimiento` |
| `SesionExpirada.dc.html` | `/sesion-expirada` |

## BackOffice

| Componente | Ruta |
|---|---|
| `BOLogin.dc.html` | `/bo/ingresar` |
| `BOPanel.dc.html` | `/bo` |
| `BOPublicaciones.dc.html` | `/bo/publicaciones` |
| `BOReportes.dc.html` | `/bo/reportes` |
| `BOContactos.dc.html` | `/bo/contactos` |
| `BOAnunciantes.dc.html` | `/bo/anunciantes` |
| `BOPagos.dc.html` | `/bo/pagos` |
| `BOContacto.dc.html` | `/bo/bandeja` |
| `BONotas.dc.html` | `/bo/notas` |
| `BONotaEditor.dc.html` | `/bo/notas/nueva y /bo/notas/[id]` |
| `BORubros.dc.html` | `/bo/rubros` |
| `BOConfiguracion.dc.html` | `/bo/configuracion` |
| `BOUsuarios.dc.html` | `/bo/usuarios` |

## Emails

Plantillas `Email*.dc.html`: activación, recuperar contraseña, nuevo interesado, aviso publicado, destaque por vencer, destaque vencido, pago aprobado, pago rechazado, aviso pausado por reportes y consulta respondida. Todas salen desde `no-responder@vacamuerta.co`.

## Exploraciones

`PrototipoPremium.dc.html`: variantes de la tarjeta Premium, pendiente de elegir. No es una ruta.
