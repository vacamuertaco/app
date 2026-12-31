/**
 * Catálogo de mensajes de error de los formularios.
 *
 * Regla de trabajo: cada mensaje declara su FUENTE. Si el PRD o el diseño traen el texto, se usa
 * textual ("PRD §x.y" o "Diseño <Pantalla>"). Si ninguno lo trae, se marca "Propio: <motivo>"
 * para que quede a la vista en la revisión. `mensajes.test.ts` falla si falta la fuente.
 */
export interface Mensaje {
  readonly texto: string;
  readonly fuente: string;
}

export const mensajes = {
  emailObligatorio: { texto: "Ingresá tu email.", fuente: "PRD §7.11" },
  emailFormato: { texto: "Revisá el email: tiene que tener formato nombre@dominio.com.", fuente: "PRD §7.11" },
  emailCuentaObligatorio: { texto: "Escribí el email de tu cuenta.", fuente: "Diseño RecuperarContrasena" },
  emailCuentaFormato: {
    texto: "Revisá el email: parece incompleto. Ejemplo: nombre@gmail.com",
    fuente: "Diseño RecuperarContrasena",
  },
  nombreObligatorio: { texto: "Ingresá tu nombre y apellido.", fuente: "PRD §7.11" },
  razonSocialObligatoria: { texto: "Escribí la razón social.", fuente: "PRD §7.9" },
  cuitLargo: { texto: "El CUIT tiene que tener 11 números.", fuente: "PRD §7.9" },
  cuitInvalido: {
    texto: "Revisá el CUIT: el número no es válido.",
    fuente: "Propio: el PRD §7.9 pide validar el dígito verificador pero no trae el texto",
  },
  contrasenaObligatoria: {
    texto: "Ingresá tu contraseña.",
    fuente: "Propio: mismo patrón que «Ingresá tu contraseña actual.» (PRD §7.11)",
  },
  contrasenaReglas: {
    texto: "La contraseña necesita 8 caracteres o más, con letras y números.",
    fuente: "Propio: adaptado de PRD §7.11 («La contraseña nueva necesita 8 caracteres o más, con letras y números.»)",
  },
  contrasenaLarga: {
    texto: "La contraseña puede tener hasta 72 caracteres.",
    fuente: "Propio: límite técnico de Supabase Auth",
  },
  contrasenasNoCoinciden: { texto: "Las contraseñas no coinciden.", fuente: "Diseño RecuperarContrasena" },
  contrasenaIgualAnterior: {
    texto: "La contraseña nueva tiene que ser distinta de la anterior.",
    fuente: "Propio: el PRD §7.11 lo exige («distinta de la actual») sin texto",
  },
  terminosObligatorio: {
    texto: "Para crear la cuenta tenés que aceptar los Términos y condiciones y la Política de privacidad.",
    fuente: "Propio: el PRD §7.1 marca la casilla como obligatoria sin texto",
  },
  revisarCampos: { texto: "Revisá los campos marcados.", fuente: "Diseño RecuperarContrasena" },
  credencialesInvalidas: {
    texto: "El email o la contraseña no son correctos.",
    fuente: "Propio: mensaje genérico (no revela si la cuenta existe)",
  },
  demasiadosIntentos: {
    texto: "Hiciste muchos intentos. Esperá unos minutos y probá de nuevo.",
    fuente: "Propio: limitador de intentos (PRD §7.1, bloqueo tras intentos fallidos)",
  },
  // BackOffice (apps/admin): ingreso con los textos de BOLogin y cambio de contraseña.
  boEmailInvalido: { texto: "Escribí un email válido.", fuente: "Diseño BOLogin" },
  boContrasenaObligatoria: { texto: "Escribí tu contraseña.", fuente: "Diseño BOLogin" },
  boCredenciales: { texto: "El email o la contraseña no coinciden.", fuente: "Diseño BOLogin" },
  // Intentos restantes (BOLogin: «Te quedan 4 intentos antes de que bloqueemos el acceso por 15 minutos.»).
  boIntentosRestantes: {
    texto: "Te quedan {n} intentos antes de que bloqueemos el acceso por 15 minutos.",
    fuente: "Diseño BOLogin",
  },
  boIntentoRestante: {
    texto: "Te queda 1 intento antes de que bloqueemos el acceso por 15 minutos.",
    fuente: "Propio: singular del texto de BOLogin, que solo trae el plural",
  },
  // Verificación en dos pasos (BOLogin, paso 2) y alta del factor.
  boCodigoInvalido: { texto: "El código tiene 6 números.", fuente: "Diseño BOLogin" },
  boCodigoIncorrecto: {
    texto: "El código no es correcto.",
    fuente: "Propio: BOLogin solo trae el error de formato del código («El código tiene 6 números.»)",
  },
  boAltaTitulo: {
    texto: "Activá la verificación en dos pasos",
    fuente: "Propio: pantalla de alta del segundo factor que el diseño no trae (aprobada)",
  },
  boAltaTexto: {
    texto: "Escaneá este código con tu app de autenticación y escribí el código de 6 dígitos que te muestra.",
    fuente: "Propio: pantalla de alta del segundo factor que el diseño no trae (aprobada)",
  },
  boAltaQr: {
    texto: "Código QR para tu app de autenticación",
    fuente: "Propio: texto alternativo de la imagen del código QR (accesibilidad)",
  },
  boAltaClave: {
    texto: "Si no podés escanear, copiá esta clave:",
    fuente: "Propio: pantalla de alta del segundo factor que el diseño no trae (aprobada)",
  },
  boAltaBoton: {
    texto: "Activar e ingresar",
    fuente: "Propio: pantalla de alta del segundo factor que el diseño no trae (aprobada)",
  },
  // Pantallas que el diseño del BackOffice no trae (textos aprobados; marcados para revisión).
  boDenegadoTitulo: {
    texto: "No tenés acceso",
    fuente: "Propio: pantalla de acceso denegado del BackOffice que el diseño no trae (aprobada)",
  },
  boDenegadoTexto: {
    texto: "Esta cuenta no tiene permiso para entrar acá.",
    fuente: "Propio: pantalla de acceso denegado del BackOffice que el diseño no trae (aprobada)",
  },
  boDenegadoSesion: {
    texto: "Ingresaste como {email}.",
    fuente: "Propio: pantalla de acceso denegado del BackOffice que el diseño no trae (aprobada)",
  },
  boSalir: {
    texto: "Salir",
    fuente: "Propio: cierre de sesión del BackOffice que el diseño no trae (aprobada)",
  },
  boCambiarTitulo: {
    texto: "Cambiar contraseña",
    fuente: "Propio: pantalla de cambio de contraseña del BackOffice que el diseño no trae (aprobada)",
  },
  boCambiarAviso: {
    texto: "Al guardar, cerramos tu sesión en todos los dispositivos y tenés que ingresar de nuevo.",
    fuente: "Propio: pantalla de cambio de contraseña del BackOffice que el diseño no trae (aprobada)",
  },
  boContrasenaActualEtiqueta: {
    texto: "Contraseña actual",
    fuente: "Propio: pantalla de cambio de contraseña del BackOffice que el diseño no trae (aprobada)",
  },
  boContrasenaActualObligatoria: { texto: "Ingresá tu contraseña actual.", fuente: "PRD §7.11" },
  boContrasenaActualIncorrecta: {
    texto: "La contraseña actual no es correcta.",
    fuente: "Propio: el PRD §7.11 pide la actual sin el texto de error",
  },
  contactoNombreObligatorio: {
    texto: "Ingresá tu nombre.",
    fuente: "Propio: el diseño Contacto no trae errores; mismo patrón que PRD §7.11",
  },
  contactoMotivo: { texto: "Elegí un motivo.", fuente: "Propio: el diseño Contacto no trae errores" },
  contactoCodigo: {
    texto: "Revisá el código del aviso: usá solo letras, números y guiones (Ej.: VM-2045).",
    fuente: "Propio: el diseño Contacto no trae errores; el ejemplo es del diseño",
  },
  emailConsultaAsunto: { texto: "Consulta {codigo} · {motivo}", fuente: "Propio: el diseño no trae el email de la consulta (T104)" },
  emailConsultaEtiqueta: { texto: "Consulta del sitio", fuente: "Propio: el diseño no trae el email de la consulta (T104)" },
  emailConsultaTitulo: { texto: "Consulta {codigo}", fuente: "Propio: el diseño no trae el email de la consulta (T104)" },
  emailConsultaResponder: {
    texto: "Al responder este email le escribís a quien consultó.",
    fuente: "Propio: el diseño no trae el email de la consulta (T104)",
  },
  emailConsultaMotivo: {
    texto: "Recibiste este email porque alguien completó el formulario de Contacto de vacamuerta.co.",
    fuente: "Propio: el diseño no trae el email de la consulta (T104)",
  },
  contactoMensajeObligatorio: {
    texto: "Escribí tu consulta.",
    fuente: "Propio: el diseño Contacto no trae errores",
  },
  contactoMensajeLargo: {
    texto: "La consulta puede tener hasta 2000 caracteres.",
    fuente: "Propio: límite técnico",
  },
  // Publicar aviso (Empleos). Los textos del PRD §6.3 van textuales.
  avisoTitulo: { texto: "Escribí el título del puesto (mínimo 5 caracteres).", fuente: "PRD §6.3" },
  avisoTituloLargo: {
    texto: "El título puede tener hasta 80 caracteres.",
    fuente: "Propio: el diseño PublicarEmpleo cuenta n/80 y no trae el texto",
  },
  avisoDescripcion: {
    texto: "Contá un poco más: la descripción necesita al menos 40 caracteres.",
    fuente: "PRD §6.3",
  },
  avisoDescripcionLarga: {
    texto: "La descripción puede tener hasta 5.000 caracteres.",
    fuente: "Propio: el PRD §6.3 propone 5.000 como máximo sin texto",
  },
  avisoCategoria: { texto: "Elegí una categoría.", fuente: "PRD §6.3" },
  avisoSector: { texto: "Elegí un sector.", fuente: "PRD §6.3" },
  avisoProvincia: { texto: "Elegí una provincia o región.", fuente: "PRD §6.3" },
  avisoLocalidad: { texto: "Elegí una localidad.", fuente: "PRD §6.3" },
  avisoExperiencia: {
    texto: "Elegí el nivel de experiencia.",
    fuente: "Propio: el PRD §6.3 lo marca obligatorio sin texto; mismo patrón que «Elegí un sector.»",
  },
  avisoJornada: {
    texto: "Elegí la carga laboral.",
    fuente: "Propio: el PRD §6.3 lo marca obligatorio sin texto; mismo patrón que «Elegí un sector.»",
  },
  avisoPresencialidad: {
    texto: "Elegí la presencialidad.",
    fuente: "Propio: el PRD §6.3 lo marca obligatorio sin texto; mismo patrón que «Elegí un sector.»",
  },
  avisoOpcionInvalida: {
    texto: "Elegí una de las opciones de la lista.",
    fuente: "Propio: valor fuera del catálogo (solo pasa si se manipula el formulario)",
  },
  avisoVacantes: {
    texto: "Escribí un número de vacantes entre 1 y 99.",
    fuente: "Propio: el diseño PublicarEmpleo trae el campo sin texto de error",
  },
  avisoItemLargo: {
    texto: "Cada línea puede tener hasta 200 caracteres.",
    fuente: "Propio: límite técnico de las listas («Qué va a hacer», «Qué buscamos», beneficios)",
  },
  avisoDemasiadosItems: {
    texto: "Podés cargar hasta 20 líneas.",
    fuente: "Propio: límite técnico de las listas",
  },
  avisoImporte: { texto: "Escribí el importe.", fuente: "PRD §6.3" },
  avisoImporteDesde: { texto: "Escribí el importe desde.", fuente: "PRD §6.3" },
  avisoImporteHasta: { texto: "Escribí el importe hasta.", fuente: "PRD §6.3" },
  avisoImporteRango: { texto: "El importe hasta no puede ser menor al desde.", fuente: "PRD §6.3" },
  avisoEmpresa: { texto: "Escribí el nombre de la empresa.", fuente: "PRD §6.3" },
  avisoMail: { texto: "Escribí un mail válido, por ejemplo nombre@empresa.com.", fuente: "PRD §6.3" },
  avisoTelefono: { texto: "Escribí un teléfono con código de área.", fuente: "PRD §6.3" },
  avisoUrl: { texto: "Escribí la dirección completa, que empiece con https://.", fuente: "PRD §6.3" },
  avisoCanales: { texto: "Elegí al menos una forma de recibir postulaciones.", fuente: "PRD §6.3" },
  avisoWhatsappTipo: {
    texto: "Con Aviso Simple las postulaciones llegan solo por mail: dejá marcado Mail.",
    fuente: "PRD §6.3",
  },
  avisoPreguntas: { texto: "Escribí al menos una pregunta o apagá esta opción.", fuente: "PRD §6.3" },
  avisoPreguntasMax: {
    texto: "Podés hacer hasta 5 preguntas.",
    fuente: "Propio: el PRD §6.3 fija hasta 5 sin texto",
  },
  avisoPreguntaLarga: {
    texto: "Cada pregunta puede tener hasta 200 caracteres.",
    fuente: "Propio: límite técnico",
  },
  avisoTerminos: { texto: "Aceptá las condiciones para publicar.", fuente: "PRD §6.3" },
  avisoTipo: {
    texto: "Elegí un tipo de aviso.",
    fuente: "Propio: el diseño PublicarTipo no trae el texto",
  },
  avisoDuplicado: {
    texto: "Ya tenés publicado un aviso igual. Editá ese o cambiá el contenido de este.",
    fuente: "Propio: DA-20 (detección de duplicados) no trae el texto",
  },
  avisoLimiteDiario: {
    texto: "Llegaste al límite de avisos que podés publicar hoy. Probá de nuevo mañana.",
    fuente: "Propio: DA-20 (límite diario) no trae el texto",
  },
  avisoConfirmacion: {
    texto: "Marcá la confirmación para poder publicar.",
    fuente: "Diseño PublicarRevisar",
  },
  avisoFaltanDatos: {
    texto: "Faltan datos del aviso. Completalos con «Editar» y probá de nuevo.",
    fuente: "Propio: el diseño PublicarRevisar no trae el caso",
  },
  avisoRequisitos: {
    texto: "Escribí al menos un requisito.",
    fuente: "Propio: el diseño PublicarEmpleo marca «Qué buscamos» como obligatorio sin texto de error",
  },
  avisoNoDisponible: {
    texto: "No encontramos ese aviso o ya no se puede cambiar.",
    fuente: "Propio: acciones de Mis avisos sobre un aviso que ya cambió",
  },
  avisoPausadoModeracion: {
    texto: "Lo pausó la moderación: solo la moderación lo puede reactivar. Escribinos desde Ayuda y consultas.",
    fuente: "Propio: F-02 sin texto en el diseño",
  },
  // Motivo de la moderación en la cuenta del anunciante (T76, decisión del 30/12/2026).
  moderacionMotivoLinea: { texto: "Motivo: {motivo}", fuente: "Propio: motivo de la moderación, sin texto en el diseño" },
  moderacionTituloPausado: {
    texto: "Por qué lo pausó la moderación",
    fuente: "Propio: motivo de la moderación, sin texto en el diseño",
  },
  moderacionTituloEliminado: {
    texto: "Por qué lo eliminó la moderación",
    fuente: "Propio: motivo de la moderación, sin texto en el diseño",
  },
  moderacionAyudaEliminado: {
    texto: "Si creés que es un error, escribinos desde Ayuda y consultas.",
    fuente: "Propio: motivo de la moderación, sin texto en el diseño",
  },
  moderacionPanelEliminado: {
    texto: "La moderación eliminó el aviso.",
    fuente: "Propio: motivo de la moderación, sin texto en el diseño",
  },
  empresaNombre: { texto: "Escribí el nombre comercial.", fuente: "PRD §7.9" },
  empresaPresentacionLarga: {
    texto: "La presentación puede tener hasta 600 caracteres.",
    fuente: "Propio: el PRD §7.9 fija 600 sin texto de error",
  },
  empresaAnios: {
    texto: "Escribí los años en la zona con números, de 0 a 150.",
    fuente: "Propio: el diseño MiEmpresa trae el campo sin texto de error",
  },
  empresaWeb: {
    texto: "Escribí la dirección completa del sitio o la red, por ejemplo logisticadelsur.com.ar.",
    fuente: "Propio: el diseño MiEmpresa trae el campo sin texto de error",
  },
  empresaMail: { texto: "Escribí un email válido.", fuente: "PRD §7.9" },
  empresaWhatsapp: { texto: "Escribí un WhatsApp válido, con código de área.", fuente: "PRD §7.9" },
  empresaDireccionLarga: {
    texto: "La dirección puede tener hasta 200 caracteres.",
    fuente: "Propio: límite técnico",
  },
  empresaDomicilioLargo: {
    texto: "El domicilio fiscal puede tener hasta 200 caracteres.",
    fuente: "Propio: límite técnico",
  },
  empresaRevisar: {
    texto: "Revisá los campos marcados: faltan datos obligatorios.",
    fuente: "PRD §7.9",
  },
  empresaGuardada: { texto: "Cambios guardados.", fuente: "PRD §7.9" },
  logoTipo: {
    texto: "El logo tiene que ser una imagen PNG, JPG o WebP.",
    fuente: "Propio: texto del PRD §7.9 sin SVG (no se puede sanear de forma segura)",
  },
  logoSvg: {
    texto: "Por ahora no aceptamos logos en SVG. Subilo en PNG, JPG o WebP.",
    fuente: "Propio: SVG rechazado por seguridad (decisión del PR de Mi empresa)",
  },
  logoPeso: { texto: "El logo pesa más de 2 MB. Probá con una imagen más liviana.", fuente: "PRD §7.9" },
  logoGuardado: { texto: "Guardamos el logo.", fuente: "Propio: confirmación de la subida" },
  logoCambiado: { texto: "Cambiamos el logo.", fuente: "Propio: confirmación de «Cambiar logo»" },
  logoQuitado: { texto: "Quitamos el logo.", fuente: "Propio: confirmación de «Quitar»" },
  verificacionEnviada: {
    texto: "Recibimos tu solicitud. Revisamos los datos y te avisamos por mail.",
    fuente: "PRD §7.9",
  },
  verificacionFaltanDatos: {
    texto: "Completá el CUIT y la razón social para pedir la verificación.",
    fuente: "PRD §7.9",
  },
  verificacionSinPerfil: {
    texto: "Guardá los datos de tu empresa antes de pedir la verificación.",
    fuente: "Propio: la solicitud necesita el perfil guardado",
  },
  // BackOffice › Notas (BONotaEditor.dc.html). Los «Propio» son los que el diseño no trae.
  notaTituloRango: { texto: "El título tiene que tener entre 10 y 120 caracteres.", fuente: "Diseño BONotaEditor" },
  notaTituloMaximo: { texto: "Máximo 120 caracteres.", fuente: "Diseño BONotaEditor" },
  notaBajadaRango: { texto: "La bajada tiene que tener entre 20 y 220 caracteres.", fuente: "Diseño BONotaEditor" },
  notaTema: { texto: "Elegí un tema.", fuente: "Diseño BONotaEditor" },
  notaCuerpoMinimo: { texto: "El cuerpo tiene que tener al menos 300 caracteres.", fuente: "Diseño BONotaEditor" },
  notaAltMinimo: {
    texto: "Describí la imagen en al menos 10 caracteres. Es obligatorio cuando hay imagen.",
    fuente: "Diseño BONotaEditor",
  },
  notaFuente: { texto: "Indicá la fuente de la nota.", fuente: "Diseño BONotaEditor" },
  notaEnlace: { texto: "El enlace tiene que empezar con https://", fuente: "Diseño BONotaEditor" },
  notaOrden: { texto: "Elegí en qué lugar aparece en la Home.", fuente: "Diseño BONotaEditor" },
  notaMaximo: {
    texto: "Máximo {n} caracteres.",
    fuente: "Propio: mismo patrón que «Máximo 120 caracteres.» del título (BONotaEditor), para los topes de la base",
  },
  notaCuerpoMaximo: {
    texto: "El cuerpo es demasiado largo. Acortalo o dividilo en dos notas.",
    fuente: "Propio: el tope del cuerpo (60.000 caracteres de HTML) no figura en el diseño",
  },
  notaFecha: {
    texto: "Elegí una fecha válida.",
    fuente: "Propio: el diseño trae el campo de fecha pero no su error",
  },
  notaImagenTipo: {
    texto: "La imagen tiene que ser JPG o PNG.",
    fuente: "Propio: el diseño solo trae la ayuda «JPG o PNG · mínimo 1200 px de ancho · hasta 5 MB»",
  },
  notaImagenPeso: {
    texto: "La imagen pesa más de 5 MB.",
    fuente: "Propio: el diseño solo trae la ayuda «JPG o PNG · mínimo 1200 px de ancho · hasta 5 MB»",
  },
  notaImagenAncho: {
    texto: "La imagen tiene que tener al menos 1200 px de ancho.",
    fuente: "Propio: el diseño solo trae la ayuda «JPG o PNG · mínimo 1200 px de ancho · hasta 5 MB»",
  },
  notaImagenError: {
    texto: "No pudimos subir la imagen. Probá de nuevo en unos segundos.",
    fuente: "Propio: mismo patrón que los errores de servidor del diseño",
  },
  notaImagenSubiendo: {
    texto: "Subiendo la imagen…",
    fuente: "Propio: estado de la subida, que el diseño no muestra",
  },
  notaFormatoPerdido: {
    texto: "Esta nota tiene formato que el editor no conserva ({formato}). Si cambiás el cuerpo, se pierde.",
    fuente: "Propio: el diseño no trae notas con formato; evita borrar el formato en silencio",
  },
  notaFormatoConfirmar: {
    texto: "Vas a guardar el cuerpo sin el formato que tenía ({formato}). ¿Guardar igual?",
    fuente: "Propio: confirmación en línea, con el patrón de BONotas",
  },
  notaFormatoConfirmarBoton: {
    texto: "Sí, guardar sin formato",
    fuente: "Propio: confirmación en línea, con el patrón de BONotas",
  },
  notaOrdenAyuda: { texto: "La Home muestra hasta 5 notas destacadas, de 1 a 5.", fuente: "Diseño BONotaEditor" },
  notaOrdenOcupado: {
    texto: "«{titulo}» está en el orden {n}: la corremos al {m}.",
    fuente: "Diseño BONotaEditor",
  },
  notaOrdenCadena: {
    texto: "Las que siguen también se corren un lugar.",
    fuente: "Propio: cuando varias notas se corren, el diseño solo muestra el caso de una",
  },
  notaOrdenQuita: {
    texto: "«{titulo}» deja de ser destacada: la Home muestra hasta 5.",
    fuente: "Propio: cuando los cinco lugares están ocupados, el diseño no dice qué pasa",
  },
  notaPublicarFalta: {
    texto: "Para publicar «{titulo}» falta {falta}. Completala en el editor.",
    fuente: "Diseño BONotas",
  },
  notaNoExiste: {
    texto: "Esa nota ya no existe. Actualizá la lista.",
    fuente: "Propio: la nota se eliminó mientras la miraban",
  },
  notaAccionErrorTitulo: {
    texto: "No pudimos completar la acción",
    fuente: "Propio: error de servidor al publicar, despublicar o eliminar desde la lista; el diseño solo trae el de carga",
  },
  notaAccionErrorTexto: {
    texto: "La nota no cambió. Probá de nuevo en unos segundos.",
    fuente: "Propio: mismo patrón que los errores de servidor del diseño",
  },
  notaGuardadaProgramada: {
    texto: "Guardamos la nota. Se publica sola el {fecha}.",
    fuente: "Propio: el diseño solo trae «Guardamos y publicamos la nota.» y «Guardamos la nota como borrador.»",
  },
  notaSitioDemora: {
    texto: "El sitio puede tardar hasta 5 minutos en mostrar el cambio.",
    fuente: "Propio: avisa cuando no pudimos actualizar el sitio al instante (la nota se guardó igual)",
  },
  notaDestacadaBorrador: {
    texto: "Las notas en borrador no se destacan en la Home. Elegí «Publicada» para destacarla.",
    fuente: "Propio: el diseño deja destacar un borrador, pero un borrador no se ve en la Home",
  },
  notaProgramada: {
    texto: "Se publica sola",
    fuente: "Propio: marca en la lista las notas publicadas con fecha futura, que todavía no se ven en el sitio",
  },
  notaImagenLimite: {
    texto: "Subiste muchas imágenes en poco tiempo. Probá de nuevo en un rato.",
    fuente: "Propio: límite de pedidos de subida por persona",
  },
  // BackOffice › Configuración (T109): vigencia del aviso Simple.
  configCampoObligatorio: { texto: "Completá este campo.", fuente: "Diseño BOConfiguracion" },
  configSoloEnteros: { texto: "Escribí solo números enteros.", fuente: "Diseño BOConfiguracion" },
  configVigenciaRango: {
    texto: "Tiene que ser entre 1 y 365 días.",
    fuente: "Propio: el diseño trae «…, o dejalo vacío para que no venza», pero el Simple ahora siempre vence",
  },
  configRevisarCampos: { texto: "Revisá los campos marcados para guardar.", fuente: "Diseño BOConfiguracion" },
  configVigenciaAyuda: {
    texto:
      "Se cuenta desde que se publica o se renueva el aviso. Le avisamos al anunciante por email 7 días antes, con un enlace para renovarlo gratis; al vencer, pasa a vencido.",
    fuente: "Propio: el texto del diseño («Vacío = sin vencimiento») es de la regla anterior",
  },
  configVigenciaDefecto: {
    texto: "Valor por defecto: 180 días.",
    fuente: "Propio: el diseño no trae el valor por defecto",
  },
  configVigenciaVigentes: {
    texto: "Hoy hay {n} avisos Simple publicados que siguen esta duración.",
    fuente: "Propio: contexto para que se vea el alcance del cambio",
  },
  configVigenciaVigentesUno: {
    texto: "Hoy hay 1 aviso Simple publicado que sigue esta duración.",
    fuente: "Propio: contexto para que se vea el alcance del cambio",
  },
  configUltimoCambio: {
    texto: "Último cambio: {fecha}, de {antes} a {despues} días, por {quien}.",
    fuente: "Propio: el diseño no muestra la auditoría",
  },
  configSinCambios: {
    texto: "Todavía no se cambió: se usa el valor por defecto.",
    fuente: "Propio: estado sin auditoría previa",
  },
  configConfirmarTitulo: { texto: "Confirmá el cambio", fuente: "Propio: el diseño guarda sin confirmación" },
  configConfirmarCambio: {
    texto: "El aviso Simple va a durar {nuevo} días desde su publicación o su última renovación (hoy dura {actual}).",
    fuente: "Propio: confirmación en panel lateral que pide la tarea",
  },
  configConfirmarRecalculo: {
    texto: "Esto cambia la fecha de vencimiento de {n} avisos Simple ya publicados: se recalcula desde el día en que se publicó o se renovó cada uno.",
    fuente: "Propio: efecto del cambio sobre los avisos ya publicados",
  },
  configConfirmarRecalculoUno: {
    texto: "Esto cambia la fecha de vencimiento de 1 aviso Simple ya publicado: se recalcula desde el día en que se publicó o se renovó.",
    fuente: "Propio: efecto del cambio sobre los avisos ya publicados",
  },
  configConfirmarSinRecalculo: {
    texto: "Ningún aviso Simple publicado cambia de fecha.",
    fuente: "Propio: efecto del cambio sobre los avisos ya publicados",
  },
  configConfirmarVencen: {
    texto: "{n} pasarían a vencido enseguida.",
    fuente: "Propio: efecto del cambio sobre los avisos ya publicados",
  },
  configConfirmarVencenUno: {
    texto: "1 pasaría a vencido enseguida.",
    fuente: "Propio: efecto del cambio sobre los avisos ya publicados",
  },
  configConfirmarNadaVence: {
    texto: "Ninguno pasa a vencido por este cambio.",
    fuente: "Propio: efecto del cambio sobre los avisos ya publicados",
  },
  configConfirmarAuditoria: {
    texto: "Queda registrado quién lo cambió, cuándo y qué valor tenía antes.",
    fuente: "Propio: la auditoría que pide la tarea",
  },
  configConfirmarBoton: { texto: "Confirmar cambio", fuente: "Propio: botón de la confirmación en panel lateral" },
  configVistaPreviaCargando: {
    texto: "Calculando cuántos avisos cambian…",
    fuente: "Propio: espera mientras se calcula el efecto del cambio",
  },
  configVistaPreviaError: {
    texto: "No pudimos calcular el efecto del cambio. Probá de nuevo en unos segundos.",
    fuente: "Propio: mismo patrón que los errores de servidor del diseño",
  },
  configGuardado: {
    texto: "Guardamos el cambio. Los avisos Simple ya publicados se recalcularon desde su publicación o su última renovación.",
    fuente: "Propio: el texto del diseño dice que los que ya corren mantienen su fecha, que ya no es cierto para el Simple",
  },
  configGuardadoSinRecalculo: {
    texto: "Guardamos el cambio. Los avisos Simple nuevos van a durar {n} días.",
    fuente: "Propio: confirmación cuando no hay avisos publicados para recalcular",
  },
  configSinCambiosAviso: {
    texto: "No hubo cambios: el aviso Simple ya dura {n} días.",
    fuente: "Propio: se guardó el mismo valor que ya estaba",
  },
  configSinPermiso: {
    texto: "No tenés permiso para cambiar esta configuración.",
    fuente: "Propio: solo el SuperAdmin puede cambiarla",
  },
  // T109: duración del Simple en las pantallas del anunciante (el diseño dice «no vence», que era
  // la regla anterior) y renovación gratuita desde Mis avisos.
  simpleChipVence: {
    texto: "Simple · vence el {fecha}",
    fuente: "Propio: el diseño trae «Simple · no vence», que era la regla anterior",
  },
  simpleChipGratis: {
    texto: "Simple · gratis",
    fuente: "Propio: el diseño trae «Simple · no vence», que era la regla anterior",
  },
  simpleChipDias: {
    texto: "Simple · {n} días",
    fuente: "Propio: el diseño trae «Simple · no vence», que era la regla anterior",
  },
  simplePlanVence: {
    texto: "Simple · gratis, vence el {fecha}",
    fuente: "Propio: el diseño trae «Simple · gratis y no vence», que era la regla anterior",
  },
  simplePlanDura: {
    texto: "Simple · gratis, dura {n} días desde que lo publicás",
    fuente: "Propio: el diseño trae «Simple · gratis y no vence», que era la regla anterior",
  },
  simpleMisAvisosVacio: {
    texto: "Publicar es gratis y el aviso dura {n} días. Empezá por el primero: tarda unos minutos.",
    fuente: "Propio: el diseño trae «… y el aviso no vence …», que era la regla anterior",
  },
  simplePublicarIntro: {
    texto:
      "Publicar es gratis y el aviso dura {n} días. Si querés más visibilidad, lo destacás al final o después, desde Mis avisos.",
    fuente: "Propio: el diseño trae «… y el aviso no vence …», que era la regla anterior",
  },
  simpleDura: {
    texto: "Dura {n} días",
    fuente: "Propio: el diseño trae «No vence», que era la regla anterior",
  },
  simpleDias: {
    texto: "{n} días",
    fuente: "Propio: el diseño trae «No vence», que era la regla anterior",
  },
  simpleGratisDias: {
    texto: "Gratis · {n} días",
    fuente: "Propio: el diseño trae «Gratis · no vence», que era la regla anterior",
  },
  simpleGratisPorDias: {
    texto: "Gratis por {n} días desde la publicación",
    fuente: "Propio: el diseño trae «Gratis y sin vencimiento», que era la regla anterior",
  },
  simpleCaracteristica: {
    texto: "Se publica al instante y dura {n} días",
    fuente: "Propio: el diseño trae «Se publica al instante y no vence», que era la regla anterior",
  },
  simpleRevisarCuando: {
    texto: "Se publica al instante, es gratis y dura {n} días.",
    fuente: "Propio: el diseño trae «… es gratis y no vence.», que era la regla anterior",
  },
  simpleRevisarCuandoPago: {
    texto:
      "Se publica al instante como Simple, gratis por {n} días. El destaque {tipo} se activa cuando habilitemos los pagos.",
    fuente: "Propio: el diseño trae «… gratis y sin vencimiento …», que era la regla anterior",
  },
  simpleTipoPago: {
    texto: "Por ahora tu aviso se publica como Simple: gratis, al instante y por {n} días. Guardamos que elegiste",
    fuente: "Propio: el diseño trae «… al instante y sin vencimiento …», que era la regla anterior",
  },
  simpleTipoGratis: {
    texto: "El aviso Simple es gratis y dura {n} días. Lo podés destacar después, desde Mis avisos.",
    fuente: "Propio: el diseño trae «… es gratis y no vence …», que era la regla anterior",
  },
  simplePublicadoPago: {
    texto:
      "Lo publicamos al instante como Simple: es gratis y dura {n} días. Guardamos que elegiste {tipo}: el destaque se activa cuando habilitemos los pagos.",
    fuente: "Propio: el diseño trae «… es gratis y no vence …», que era la regla anterior",
  },
  simplePublicado: {
    texto:
      "Lo publicamos al instante como Simple: es gratis y dura {n} días. Te avisamos por email cada vez que alguien se interese.",
    fuente: "Propio: el diseño trae «… es gratis y no vence …», que era la regla anterior",
  },
  simpleFaqCosto: {
    texto: "Publicar un aviso Simple es gratis y dura {n} días.",
    fuente: "Propio: el diseño PreguntasFrecuentes trae «… es gratis y no vence.», que era la regla anterior",
  },
  simpleFaqDiferencia: {
    texto: "El Simple aparece en los resultados por fecha y dura {n} días.",
    fuente: "Propio: el diseño PreguntasFrecuentes trae «… por fecha y no vence.», que era la regla anterior",
  },
  simpleComoFuncionaPaso: {
    texto: "Simple es gratis y dura {n} días.",
    fuente: "Propio: el diseño ComoFunciona trae «Simple es gratis y no vence.», que era la regla anterior",
  },
  simpleDiasDesdePublicacion: {
    texto: "{n} días desde la publicación",
    fuente: "Propio: el diseño ComoFunciona trae «No vence», que era la regla anterior",
  },
  avisoRenovar: {
    texto: "Renovar",
    fuente: "Propio: botón para renovar gratis el Simple, con el estilo de «Renovar destaque» del diseño",
  },
  avisoRenovado: {
    texto: "Renovaste «{titulo}». Ahora vence el {fecha}.",
    fuente: "Propio: mismo patrón que «Pausaste «…».» del diseño MisAvisos",
  },
  avisoRenovacionNoDisponible: {
    texto: "Este aviso todavía no se puede renovar: se renueva gratis en los 7 días antes de que venza.",
    fuente: "Propio: la renovación gratuita del Simple se abre 7 días antes del vencimiento",
  },
  // T109: email «tu aviso Simple está por vencer». El diseño no trae este email: se arma con la
  // estructura de EmailDestaquePorVencer (encabezado, datos, botón y pie) y textos propios.
  emailSimpleAsunto: {
    texto: "Tu aviso vence el {fecha}",
    fuente: "Propio: mismo patrón que «Tu destaque vence en 3 días» (Diseño EmailDestaquePorVencer)",
  },
  emailSimpleVistaPrevia: {
    texto: "El {fecha} «{titulo}» deja de aparecer en los resultados. Renovalo gratis para que siga publicado.",
    fuente: "Propio: mismo patrón que la vista previa de EmailDestaquePorVencer",
  },
  emailSimpleEtiqueta: {
    texto: "Aviso por vencer",
    fuente: "Propio: mismo patrón que «Destaque por vencer» (Diseño EmailDestaquePorVencer)",
  },
  emailSimpleHolaNombre: { texto: "Hola {nombre},", fuente: "Propio: saludo del email por vencer" },
  emailSimpleHola: { texto: "Hola,", fuente: "Propio: saludo del email por vencer, sin nombre" },
  emailSimpleCuerpo: {
    texto: "tu aviso Simple vence el {fecha}. Cuando venza, deja de aparecer en los resultados.",
    fuente: "Propio: el Simple vence desde T109",
  },
  emailSimpleRenovar: {
    texto:
      "Si querés que siga publicado, renovalo ahora. Es gratis y los días vuelven a contar desde el día en que lo renovás.",
    fuente: "Propio: la renovación gratuita del Simple (T109)",
  },
  emailSimpleFilaRenovar: { texto: "Renovar", fuente: "Propio: fila de la tabla de datos del email" },
  emailSimpleGratis: { texto: "Gratis", fuente: "Propio: fila de la tabla de datos del email" },
  emailSimpleBoton: {
    texto: "Renovar aviso",
    fuente: "Propio: mismo patrón que «Renovar destaque» (Diseño EmailDestaquePorVencer)",
  },
  emailSimpleBajoBoton: {
    texto: "Lo renovás desde Mis avisos, sin costo.",
    fuente: "Propio: en lugar de «Pagás con dinero en cuenta, débito o crédito.», porque es gratis",
  },
  emailSimpleMotivo: {
    texto: "Recibiste este email porque tenés un aviso publicado en vacamuerta.co.",
    fuente: "Propio: el diseño remite a Ajustes › Notificaciones, que todavía no existe",
  },
  // ---------------------------------------------------------------------------------------------
  // Consultas y postulaciones (T61, T62). Los textos de la ficha vienen del PRD §5.4 y §5.5.4; el
  // diseño no dibuja el formulario de postulación ni trae errores: esos van marcados «Propio».
  // ---------------------------------------------------------------------------------------------
  consultaBotonConsultar: { texto: "Consultar", fuente: "PRD §5.5.4" },
  consultaBotonContactar: { texto: "Contactar", fuente: "PRD §5.5.4" },
  consultaTituloAviso: { texto: "Consultar por este aviso", fuente: "PRD §5.5.4" },
  consultaTituloVehiculo: { texto: "Consultar por este vehículo", fuente: "PRD §5.5.4" },
  consultaTituloProveedor: { texto: "Contactar a este proveedor", fuente: "PRD §5.5.4" },
  consultaEnviarConsulta: { texto: "Enviar consulta", fuente: "PRD §5.5.4" },
  consultaEnviarMensaje: { texto: "Enviar mensaje", fuente: "PRD §5.5.4" },
  consultaEnviadaConsulta: { texto: "Consulta enviada", fuente: "PRD §5.5.4" },
  consultaEnviadaMensaje: { texto: "Mensaje enviado", fuente: "PRD §5.5.4" },
  consultaCompleta: { texto: "Completá el formulario de contacto.", fuente: "PRD §5.5.4" },
  consultaYaEnviada: { texto: "Ya enviaste tu consulta por este aviso.", fuente: "PRD §5.5.4" },
  consultaEnviadaTexto: {
    texto: "Le avisamos al anunciante. Si corresponde, te responde por los datos que cargaste.",
    fuente: "PRD §5.5.4",
  },
  consultaSeguirBuscando: { texto: "Seguir buscando en {categoria}", fuente: "PRD §5.5.4" },
  consultaLlegaMail: {
    texto: "Tu mensaje le llega al anunciante por mail.",
    fuente: "Propio: el PRD §5.5.4 dice «por mail y por WhatsApp», pero el WhatsApp automático todavía no existe (PRD §13.3, Q-17)",
  },
  consultaIntencion: { texto: "¿Qué querés saber?", fuente: "Diseño FichaInmueble" },
  consultaMensaje: { texto: "Mensaje", fuente: "Diseño FichaInmueble" },
  consultaPrivacidad: {
    texto: "Al enviar aceptás los Términos y la Política de privacidad. El anunciante recibe tu nombre y tus datos de contacto.",
    fuente: "Diseño FichaInmueble",
  },
  postularCompleta: { texto: "Completá el formulario de postulación.", fuente: "PRD §5.4" },
  postularYaPostulado: { texto: "Ya te postulaste a este empleo.", fuente: "PRD §5.4" },
  postularLlegaMail: {
    texto: "Tu postulación le llega al anunciante por mail.",
    fuente: "Propio: el PRD §5.4.1 dice «por mail y por WhatsApp» o «solo por mail»; el WhatsApp automático todavía no existe (PRD §13.3, Q-17)",
  },
  postularTitulo: { texto: "Postulate a este empleo", fuente: "Propio: el diseño no dibuja el formulario de postulación (PRD §5.4.1)" },
  postularEnviar: { texto: "Enviar postulación", fuente: "Propio: el diseño no dibuja el formulario de postulación (PRD §5.4.1)" },
  postularEnviadaTitulo: { texto: "Postulación enviada", fuente: "Propio: paralelo a «Consulta enviada» (PRD §5.5.4)" },
  postularEnviadaTexto: {
    texto: "Le avisamos al anunciante y te mandamos una confirmación por email. Si corresponde, te responde por los datos que cargaste.",
    fuente: "Propio: paralelo a PRD §5.5.4",
  },
  postularEnviadaTextoSinEmail: {
    texto: "Le avisamos al anunciante. Si corresponde, te responde por los datos que cargaste.",
    fuente: "Propio: se muestra cuando se llegó al tope diario de confirmaciones y no sale el email; paralelo a PRD §5.5.4",
  },
  postularSeguirBuscando: { texto: "Seguir buscando empleos", fuente: "Propio: paralelo a «Seguir buscando en {categoría}» (PRD §5.5.4)" },
  postularPreguntasTitulo: { texto: "Preguntas del anunciante", fuente: "Propio: el diseño no dibuja el formulario de postulación (PRD §5.4.1)" },
  postularSi: { texto: "Sí", fuente: "Diseño PublicarEmpleo" },
  postularNo: { texto: "No", fuente: "Diseño PublicarEmpleo" },
  ctoNombre: { texto: "Escribí tu nombre.", fuente: "Propio: el diseño FichaInmueble no trae errores" },
  ctoTelefonoObligatorio: {
    texto: "Escribí tu teléfono, con código de área.",
    fuente: "Propio: PRD §5.4.1 lo marca obligatorio sin texto de error",
  },
  ctoTelefonoFormato: {
    texto: "Revisá el teléfono: tiene que tener al menos 8 números.",
    fuente: "Propio: PRD §5.4.1 pide 8 dígitos como mínimo sin texto de error",
  },
  ctoMensajeLargo: { texto: "El mensaje puede tener hasta 2.000 caracteres.", fuente: "Propio: límite técnico del mensaje" },
  ctoRespuestaFalta: { texto: "Respondé Sí o No.", fuente: "Propio: PRD §5.4.1 hace obligatorias las preguntas sin texto de error" },
  ctoCvObligatorio: {
    texto: "Adjuntá tu CV en PDF, DOC o DOCX.",
    fuente: "Propio: PRD §5.4.1 lo pide cuando el aviso lo requiere sin texto de error",
  },
  ctoCvTipo: { texto: "El CV tiene que ser un PDF, DOC o DOCX.", fuente: "Propio: PRD §5.4.1 fija los formatos sin texto de error" },
  ctoCvPeso: { texto: "El CV pesa más de 5 MB. Probá con uno más liviano.", fuente: "Propio: PRD §5.4.1 fija el máximo sin texto de error" },
  ctoCvSubida: { texto: "No pudimos subir tu CV. Probá de nuevo.", fuente: "Propio: error de la subida del archivo" },
  ctoVerificacion: {
    texto: "No pudimos verificar que sos una persona. Probá de nuevo.",
    fuente: "Propio: falla de reCAPTCHA (PRD §14.6)",
  },
  ctoNoActivo: { texto: "Este aviso ya no está activo.", fuente: "Propio: el aviso se pausó o venció mientras se completaba el formulario" },
  ctoRedireccion: {
    texto: "Este aviso se postula en el sitio de la empresa.",
    fuente: "Propio: el aviso redirige a la web del anunciante (PRD §5.4)",
  },
  // Etiquetas y estados del formulario (el diseño no los dibuja o no trae errores).
  formNombre: { texto: "Nombre", fuente: "Diseño FichaInmueble" },
  formNombrePlaceholder: { texto: "Tu nombre", fuente: "Diseño FichaInmueble" },
  formEmail: { texto: "Email", fuente: "Diseño FichaInmueble" },
  formEmailPlaceholder: { texto: "tu@email.com", fuente: "Diseño FichaInmueble" },
  formTelefono: { texto: "Teléfono", fuente: "Diseño FichaInmueble" },
  formTelefonoPlaceholder: { texto: "299 555 0101", fuente: "Diseño FichaInmueble" },
  formOpcional: { texto: "(opcional)", fuente: "Diseño FichaInmueble" },
  formNombreApellido: { texto: "Nombre y apellido", fuente: "PRD §5.4.1" },
  formMensajeOpcional: { texto: "Mensaje", fuente: "PRD §5.4.1" },
  formCv: { texto: "CV", fuente: "PRD §5.4.1" },
  formCvAyuda: { texto: "PDF, DOC o DOCX, hasta 5 MB.", fuente: "PRD §5.4.1" },
  formCvElegir: { texto: "Elegir archivo", fuente: "Propio: botón del campo de CV, el diseño no dibuja el formulario de postulación" },
  formCvQuitar: { texto: "Quitar archivo", fuente: "Propio: botón del campo de CV, el diseño no dibuja el formulario de postulación" },
  formCvSubiendo: { texto: "Subiendo tu CV…", fuente: "Propio: estado de carga de la subida del CV" },
  formEnviando: { texto: "Enviando…", fuente: "Propio: estado de carga del botón (igual que Contacto)" },
  formErrorConsulta: { texto: "No pudimos enviar tu consulta", fuente: "Propio: mismo patrón que Contacto («No pudimos enviar tu consulta»)" },
  formErrorPostulacion: {
    texto: "No pudimos enviar tu postulación",
    fuente: "Propio: mismo patrón que Contacto («No pudimos enviar tu consulta»)",
  },
  formReintentar: { texto: "Revisá los datos y probá de nuevo en unos segundos.", fuente: "Propio: cuerpo del aviso de error del servidor" },
  formRecaptcha: {
    texto: "Este sitio está protegido por reCAPTCHA y se aplican la Política de privacidad y las Condiciones del servicio de Google.",
    fuente: "Propio: aviso que exige Google al ocultar la insignia de reCAPTCHA",
  },
  formRevisar: { texto: "Revisá los campos marcados.", fuente: "Propio: resumen para lectores de pantalla cuando hay errores de validación" },
  formPostularCerrar: { texto: "Cerrar formulario", fuente: "Propio: cierra el formulario de postulación (sin modales, F-12)" },
  // Emails de contacto (T61, T62). «Nuevo interesado» sale de Diseño EmailNuevoInteresado.
  emailInteresadoEtiqueta: { texto: "Nuevo interesado", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoAsunto: { texto: "Nuevo interesado en «{titulo}»", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoTituloPostulacion: { texto: "{nombre} se postuló a tu aviso", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoTituloConsulta: {
    texto: "{nombre} te escribió por tu aviso",
    fuente: "Propio: el diseño solo trae el caso de una postulación",
  },
  emailInteresadoVistaPostulacion: {
    texto: "{nombre} se postuló. Respondele por email.",
    fuente: "Propio: adapta la vista previa del diseño («… Respondele desde tu panel»), que todavía no existe",
  },
  emailInteresadoVistaConsulta: {
    texto: "{nombre} te escribió. Respondele por email.",
    fuente: "Propio: el diseño solo trae el caso de una postulación",
  },
  emailInteresadoHola: {
    texto: "Hola {nombre}, una persona se interesó en tu aviso. Te dejamos el resumen.",
    fuente: "Diseño EmailNuevoInteresado",
  },
  emailInteresadoHolaSinNombre: {
    texto: "Hola, una persona se interesó en tu aviso. Te dejamos el resumen.",
    fuente: "Diseño EmailNuevoInteresado",
  },
  emailInteresadoDatos: {
    texto: "Podés responderle desde este email: la respuesta le llega directo.",
    fuente: "Propio: el diseño remite al panel de Interesados, que todavía no existe (T63)",
  },
  emailInteresadoMensajeDe: { texto: "Mensaje de {nombre}", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoBoton: { texto: "Ver interesado", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoBajoBoton: { texto: "Responder rápido suele conseguir mejores candidatos.", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoCv: { texto: "Adjunto en tu panel", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoMedio: { texto: "Formulario del aviso", fuente: "Diseño EmailNuevoInteresado" },
  emailInteresadoPreguntas: { texto: "{si} de {total} respondidas «Sí»", fuente: "Diseño EmailNuevoInteresado" },
  emailConfirmacionAsuntoPostulacion: {
    texto: "Recibimos tu postulación a «{titulo}»",
    fuente: "Propio: el diseño no trae el email de confirmación (PRD §13.2)",
  },
  emailConfirmacionAsuntoConsulta: {
    texto: "Enviamos tu consulta por «{titulo}»",
    fuente: "Propio: el diseño no trae el email de confirmación (PRD §13.2)",
  },
  emailConfirmacionTitulo: { texto: "Tu mensaje fue enviado", fuente: "PRD §13.2" },
  emailConfirmacionEtiqueta: { texto: "Confirmación", fuente: "Propio: el diseño no trae el email de confirmación (PRD §13.2)" },
  // Sin el nombre que escribió la persona: el email de confirmación nunca lo lleva.
  emailConfirmacionCuerpo: {
    texto: "Le avisamos al anunciante de «{titulo}». Si corresponde, te responde por los datos que cargaste.",
    fuente: "Propio: adapta PRD §5.5.4 («Le avisamos al anunciante…»); sin nombre por seguridad",
  },
  emailConfirmacionBoton: { texto: "Ver el aviso", fuente: "Propio: el diseño no trae el email de confirmación (PRD §13.2)" },
  emailConfirmacionMotivoPostulacion: {
    texto: "Recibiste este email porque te postulaste a un aviso en vacamuerta.co.",
    fuente: "Propio: el diseño no trae el email de confirmación (PRD §13.2)",
  },
  emailConfirmacionMotivoConsulta: {
    texto: "Recibiste este email porque enviaste una consulta por un aviso en vacamuerta.co.",
    fuente: "Propio: el diseño no trae el email de confirmación (PRD §13.2)",
  },
  errorServidor: {
    texto: "No pudimos completar el pedido. Probá de nuevo en unos segundos.",
    fuente: "Propio: mismo patrón que los errores de servidor del diseño",
  },
  // Interesados (T63, PRD §7.7). Vacío y «sin resultados» usan las frases del PRD, partidas en título y texto.
  interesadosVacioTitulo: { texto: "Todavía no recibiste interesados", fuente: "PRD §7.7" },
  interesadosVacioTexto: { texto: "Cuando alguien contacte un aviso tuyo, lo vas a ver acá.", fuente: "PRD §7.7" },
  interesadosSinResultadosTitulo: { texto: "No hay interesados con esos filtros", fuente: "PRD §7.7" },
  interesadosSinResultadosTexto: {
    texto: "Probá con otra categoría, otro aviso o con otra búsqueda.",
    fuente: "Propio: el diseño dice «con otro medio», y el PRD §7.7 no trae filtro de medio",
  },
  interesadoSinMensaje: {
    texto: "Sin mensaje.",
    fuente: "Propio: la postulación puede no llevar mensaje y el diseño no trae ese caso",
  },
  interesadoHechoRespondido: {
    texto: "Marcaste el contacto de {nombre} como respondido.",
    fuente: "Propio: el diseño no trae los textos del aviso de «hecho» (PRD §7.7 solo lista las acciones)",
  },
  interesadoHechoArchivado: {
    texto: "Archivaste el contacto de {nombre}.",
    fuente: "Propio: el diseño no trae los textos del aviso de «hecho» (PRD §7.7 solo lista las acciones)",
  },
  interesadoHechoDesarchivado: {
    texto: "Desarchivaste el contacto de {nombre}.",
    fuente: "Propio: el diseño no trae los textos del aviso de «hecho» (PRD §7.7 solo lista las acciones)",
  },
  interesadoHechoNuevo: {
    texto: "Volviste a marcar como nuevo el contacto de {nombre}.",
    fuente: "Propio: el diseño no trae los textos del aviso de «hecho» (PRD §7.7 solo lista las acciones)",
  },
  // Denunciar (T82; F-10). La pausa automática por cantidad de denuncias no existe todavía: donde el diseño
  // la promete va el texto que decidió el fundador (30/12/2026). Vuelve al diseño cuando exista.
  denTitulo: { texto: "Denunciar publicación", fuente: "Diseño FichaEmpleo" },
  denErrorTitulo: { texto: "No pudimos enviar la denuncia", fuente: "Diseño FichaEmpleo" },
  denErrorTexto: { texto: "Puede ser un problema de conexión. Lo que escribiste sigue acá.", fuente: "Diseño FichaEmpleo" },
  denRevisar: { texto: "Revisá los campos marcados para enviar la denuncia.", fuente: "Diseño FichaEmpleo" },
  denMotivo: { texto: "Elegí un motivo.", fuente: "Diseño FichaEmpleo" },
  denDescripcion: { texto: "Contanos qué pasó en al menos 10 caracteres.", fuente: "Diseño FichaEmpleo" },
  denDescripcionLarga: {
    texto: "La descripción puede tener hasta 1000 caracteres.",
    fuente: "Propio: el diseño corta el campo en 1000 y no trae el error",
  },
  denDescripcionEjemplo: { texto: "Qué te pidieron, cuándo y por qué medio.", fuente: "Diseño FichaEmpleo" },
  denDescripcionAyuda: { texto: "Mínimo 10 caracteres.", fuente: "Diseño FichaEmpleo" },
  denEmail: { texto: "Revisá el email: parece incompleto.", fuente: "Diseño FichaEmpleo" },
  denEmailAyuda: {
    texto: "Solo lo usamos si necesitamos más datos sobre la denuncia.",
    fuente: "Propio: decisión del 30/12/2026 (todavía no se avisa el resultado por email)",
  },
  denRevision: {
    texto: "Revisamos cada denuncia y, si corresponde, pausamos o eliminamos la publicación.",
    fuente: "Propio: decisión del 30/12/2026 (todavía no hay pausa automática)",
  },
  denCuidado: {
    texto: "No compartas datos personales ni transfieras dinero mientras tanto.",
    fuente: "Diseño FichaEmpleo",
  },
  denExito: { texto: "Gracias, recibimos tu denuncia", fuente: "Diseño FichaEmpleo" },
  denNoActivo: {
    texto: "La publicación ya no está activa, así que no hace falta denunciarla.",
    fuente: "Propio: el diseño no trae ese caso",
  },
  // Moderación del BackOffice (T76).
  modMotivo: { texto: "Escribí el motivo en al menos 5 caracteres.", fuente: "Propio: motivo obligatorio, sin texto en el diseño" },
  modMotivoLargo: {
    texto: "El motivo puede tener hasta 500 caracteres.",
    fuente: "Propio: motivo obligatorio, sin texto en el diseño",
  },
  modMotivoDatos: {
    texto: "El motivo lo lee el anunciante: sacá el email de quien denunció.",
    fuente: "Propio: el anunciante nunca ve datos de quien denunció",
  },
  modMotivoAyuda: {
    texto: "El anunciante lo ve en Mis avisos. No pongas datos de quien denunció.",
    fuente: "Propio: motivo obligatorio, sin texto en el diseño",
  },
  modMotivoAyudaReactivar: {
    texto: "Queda en el historial. El anunciante no lo ve.",
    fuente: "Propio: motivo obligatorio, sin texto en el diseño",
  },
  modReactivar: {
    texto: "¿Reactivar «{titulo}»? Vuelve a verse en el sitio.",
    fuente: "Propio: el motivo es obligatorio, así que reactivar también se confirma",
  },
  modPorAnunciante: { texto: "Por el anunciante", fuente: "Propio: el diseño no distingue quién pausó" },
  modPorModeracion: { texto: "Por moderación", fuente: "Propio: el diseño no distingue quién pausó" },
  modErrorTexto: {
    texto: "El aviso no cambió. Probá de nuevo en unos segundos.",
    fuente: "Propio: mismo patrón que los errores de servidor del diseño",
  },
  modSinPermiso: { texto: "No tenés permiso para moderar avisos.", fuente: "Propio: solo el SuperAdmin modera" },
  modCambio: {
    texto: "El aviso cambió mientras lo mirabas. Recargá la página y probá de nuevo.",
    fuente: "Propio: el diseño no trae ese caso",
  },
  modVigencia: {
    texto: "La vigencia del aviso ya terminó. Cuando figure como vencido lo vas a poder reactivar.",
    fuente: "Propio: el diseño no trae ese caso",
  },
  modIncompleto: {
    texto: "Al aviso le faltan datos para volver a publicarse. El anunciante tiene que completarlo.",
    fuente: "Propio: el diseño no trae ese caso",
  },
  modRequierePago: {
    texto: "El destaque de este aviso venció: necesita un pago nuevo para volver a publicarse.",
    fuente: "Propio: el diseño no trae ese caso",
  },
  modReporteCerrado: {
    texto: "Este reporte ya se resolvió. Recargá la página para ver el estado.",
    fuente: "Propio: el diseño no trae ese caso",
  },
  modSitioDemora: {
    texto: "El sitio puede tardar unos minutos en actualizarse.",
    fuente: "Propio: el diseño no trae ese caso",
  },
} as const satisfies Record<string, Mensaje>;

export type ClaveMensaje = keyof typeof mensajes;

/** Texto de un mensaje del catálogo. */
export function msg(clave: ClaveMensaje): string {
  return mensajes[clave].texto;
}

/**
 * Texto de un mensaje con sus marcas reemplazadas: `msgCon("avisoRenovado", { titulo, fecha })`
 * cambia «{titulo}» y «{fecha}». Una marca sin valor queda como está (lo detecta la prueba).
 */
export function msgCon(clave: ClaveMensaje, valores: Record<string, string | number>): string {
  return msg(clave).replace(/\{(\w+)\}/g, (marca, k: string) => (k in valores ? String(valores[k]) : marca));
}

/**
 * Error de credenciales del ingreso al BackOffice, con los intentos que quedan (BOLogin):
 * «El email o la contraseña no coinciden. Te quedan 4 intentos antes de que bloqueemos el acceso
 * por 15 minutos.» Sin cuenta de intentos, solo la primera frase. Con 0 intentos no se usa: el
 * ingreso ya está bloqueado y se muestra el aviso del límite.
 */
export function msgCredencialesBo(restantes?: number): string {
  if (restantes === undefined || !Number.isInteger(restantes) || restantes < 1) return msg("boCredenciales");
  const resto = restantes === 1 ? msg("boIntentoRestante") : msg("boIntentosRestantes").replace("{n}", String(restantes));
  return `${msg("boCredenciales")} ${resto}`;
}
