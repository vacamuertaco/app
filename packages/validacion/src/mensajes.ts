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
