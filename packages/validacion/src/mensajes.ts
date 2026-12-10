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
  errorServidor: {
    texto: "No pudimos completar el pedido. Probá de nuevo en unos segundos.",
    fuente: "Propio: mismo patrón que los errores de servidor del diseño",
  },
} as const satisfies Record<string, Mensaje>;

export type ClaveMensaje = keyof typeof mensajes;

/** Texto de un mensaje del catálogo. */
export function msg(clave: ClaveMensaje): string {
  return mensajes[clave].texto;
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
