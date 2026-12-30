/**
 * Textos legales (VM1-T17). Borrador del 26/12/2026, pendiente de revisión por un abogado: hasta
 * entonces la página conserva el aviso de borrador. Las claves son los títulos de sección del diseño.
 */

export type Bloque =
  | string
  | { lista: readonly (string | readonly [rotulo: string, texto: string])[] }
  | { tabla: { cabecera: readonly string[]; filas: readonly (readonly string[])[] } };

export const ACTUALIZACION = "26/12/2026";

const DOMICILIO = "1309 Coffeen Ave, Ste 1200, Sheridan, WY 82801, Estados Unidos";
const CORREO = "contacto@vacamuerta.co";

export const TEXTOS_TERMINOS = {
  "Quiénes somos": [
    `vacamuerta.co (el «Sitio») es operado por Dibrand LLC, con domicilio en ${DOMICILIO}. El Sitio es un espacio para publicar y encontrar avisos de empleo, inmuebles, vehículos y servicios de la región de Vaca Muerta. No somos empleador, agencia de empleo, inmobiliaria, concesionaria ni intermediario, y no participamos en las operaciones entre usuarios.`,
  ],
  "Aceptación de los términos": [
    "Al crear una cuenta, publicar un aviso o enviar una consulta o postulación aceptás estos términos, las Reglas de publicación y la Política de privacidad. Navegar el Sitio no implica aceptación. Para usar esas funciones tenés que tener 18 años o más.",
  ],
  "Cuentas y validación": [
    "Para publicar necesitás una cuenta de particular o de empresa, con datos verdaderos y actualizados. La validamos a través de tu correo electrónico. Esa validación no confirma tu identidad ni la existencia de tu empresa. Sos responsable de cuidar tu contraseña y de lo que se haga desde tu cuenta. Podés pedir la baja cuando quieras.",
  ],
  "Publicación de avisos": [
    "Los avisos se publican al instante, sin revisión previa. Tenés que tener derecho a ofrecer lo que publicás y cumplir las Reglas de publicación.",
  ],
  "Tipos de aviso, precios y pagos": [
    "Hoy publicar es gratis. El aviso vence a los 180 días desde su publicación o renovación, y podés renovarlo sin cargo durante los 7 días previos al vencimiento. Más adelante podemos ofrecer planes pagos opcionales: informaremos precios y condiciones antes, y no se te cobrará nada sin que lo elijas y lo aceptes.",
  ],
  Facturación: [
    "Mientras el servicio sea gratuito no emitimos facturas. Las condiciones de facturación se publicarán junto con los planes pagos.",
  ],
  "Revisión y baja de avisos": [
    `Podemos revisar avisos y, si incumplen estos términos, las Reglas de publicación o la ley, o si recibimos una denuncia fundada, pausarlos o eliminarlos. Ante incumplimientos graves o repetidos podemos suspender la cuenta. Te vamos a informar el motivo y podés pedir que lo revisemos escribiendo a ${CORREO}.`,
  ],
  "Responsabilidad del anunciante": [
    "Sos el único responsable del contenido de tu aviso, de su veracidad y legalidad, de las respuestas que des y de los acuerdos que hagas. Si recibís datos o CV de otras personas, solo podés usarlos para responder ese aviso, tenés que cuidarlos y borrarlos cuando ya no los necesites. Vas a responder por los reclamos de terceros que se originen en tu incumplimiento.",
  ],
  "Limitación de responsabilidad": [
    "No verificamos ni garantizamos los avisos, los anunciantes, los interesados ni el resultado de las operaciones. Antes de pagar, entregar documentos o viajar, comprobá con quién estás tratando. Tampoco garantizamos que el Sitio funcione sin interrupciones ni errores. Nada de esto limita la responsabilidad que la ley nos impone ni tus derechos como consumidor.",
  ],
  "Propiedad intelectual": [
    "El Sitio, su marca y su diseño son de Dibrand LLC o se usan con autorización. El contenido de tu aviso sigue siendo tuyo. Nos das una licencia gratuita y no exclusiva para mostrarlo, adaptarlo al formato del Sitio y difundirlo para promocionar el aviso, mientras esté publicado. No está permitido copiar o extraer avisos en forma masiva o automatizada.",
  ],
  "Cambios en los términos": [
    "Podemos actualizar estos términos. Los cambios importantes se avisan por correo o en el Sitio con al menos 30 días de anticipación y no se aplican hacia atrás. Si no estás de acuerdo, podés dar de baja tu cuenta sin costo.",
  ],
  "Ley aplicable y jurisdicción": [
    "Rige la ley argentina. Si sos consumidor, son competentes los tribunales de tu domicilio. En los demás casos, los tribunales ordinarios de la provincia del Neuquén.",
  ],
  Contacto: [`Escribinos a ${CORREO}.`],
} satisfies Record<string, readonly Bloque[]>;

export const TEXTOS_PRIVACIDAD = {
  "Responsable de los datos": [`Dibrand LLC, con domicilio en ${DOMICILIO}. Contacto de privacidad: ${CORREO}.`],
  "Qué datos recolectamos": [
    {
      lista: [
        ["Cuenta:", "nombre, correo, tipo de cuenta y, para empresas, razón social y CUIT (opcional). Si ingresás con Google, recibimos los datos básicos de tu perfil."],
        ["Avisos:", "lo que cargás, incluidas fotos, ubicación y datos de contacto."],
        ["Consultas y postulaciones:", "nombre, correo, teléfono, mensaje, respuestas a las preguntas del aviso y tu CV."],
        ["Técnicos:", "las cookies descritas en la Política de cookies. No guardamos tu dirección IP en claro ni los datos de tu navegador; para frenar abusos usamos una versión cifrada de la IP y del correo."],
      ],
    },
    "Los datos marcados como obligatorios son necesarios para prestar el servicio; sin ellos no podemos completarlo. No pedimos datos sensibles: no los incluyas en tu CV ni en tus mensajes.",
  ],
  "Para qué los usamos": [
    "Para crear y proteger tu cuenta, publicar avisos, hacer llegar consultas y postulaciones, enviarte correos sobre el servicio, prevenir fraudes y abusos, atender reclamos y cumplir la ley. No vendemos tus datos ni los usamos para enviarte publicidad sin tu consentimiento.",
  ],
  "Base legal": [
    "Tratamos tus datos con tu consentimiento, para prestar el servicio que pedís y cuando una obligación legal lo exige, según la Ley 25.326.",
  ],
  "Con quién los compartimos": [
    {
      lista: [
        "Con el anunciante, cuando vos le enviás una consulta o postulación.",
        "Con proveedores que alojan y operan el Sitio: Supabase (base de datos y archivos, en Brasil), Vercel (alojamiento web), Brevo (envío de correos) y Google (reCAPTCHA y acceso con Google).",
        "Con autoridades, cuando la ley o un juez lo requieran.",
      ],
    },
    "Algunos proveedores procesan datos fuera de Argentina, en países que pueden no tener el mismo nivel de protección. Al usar los formularios consentís esa transferencia.",
    "Lo que publicás en un aviso es público en internet.",
  ],
  "Postulaciones y CV": [
    "Tu CV se guarda en un espacio privado y solo puede acceder el anunciante del aviso al que te postulaste, además de quienes operan el Sitio cuando haga falta para soporte o seguridad. Desde ese momento el anunciante es responsable del uso que haga de tus datos. Una empresa puede publicar como confidencial: en ese caso no vas a ver su nombre en el aviso.",
  ],
  "Cuánto tiempo los guardamos": [
    "Consultas, postulaciones y CV: hasta 24 meses. Cuenta y avisos: mientras tengas la cuenta y, después de la baja, el tiempo que exija la ley o sea necesario para resolver reclamos.",
  ],
  "Tus derechos": [
    `Podés pedir acceso, rectificación, actualización o supresión de tus datos escribiendo a ${CORREO}. El acceso es gratuito y se responde dentro de los 10 días corridos; la rectificación o supresión, dentro de los 5 días hábiles. La AAIP, órgano de control de la Ley 25.326, recibe denuncias y reclamos de quienes consideren afectados sus derechos.`,
  ],
  Seguridad: [
    "Usamos conexiones cifradas, control de acceso por usuario y archivos privados. Ningún sistema es infalible; si un incidente afecta tus datos, te vamos a informar.",
  ],
  "Menores de edad": [
    "Las cuentas, consultas y postulaciones son para mayores de 18 años. Si detectamos datos de un menor, los eliminamos.",
  ],
  "Cambios en esta política": ["Publicaremos la versión vigente con su fecha y avisaremos los cambios importantes."],
  Contacto: [`Escribinos a ${CORREO}.`],
} satisfies Record<string, readonly Bloque[]>;

export const TEXTOS_REGLAS = {
  "Qué se puede publicar": [
    "Avisos reales y vigentes de empleo, inmuebles, vehículos y servicios relacionados con la región de Vaca Muerta, en la categoría que corresponda.",
  ],
  "Qué no se puede publicar": [
    {
      lista: [
        "Productos o servicios ilegales, armas, drogas o bienes robados.",
        "Estafas, esquemas piramidales o pedidos de inversión disfrazados de avisos.",
        "Contenido sexual, violento, ofensivo o discriminatorio.",
        "Datos personales de terceros sin permiso, o avisos a nombre de otra persona o empresa.",
        "Contenido que infrinja marcas o derechos de autor.",
      ],
    },
  ],
  "Avisos de empleo": [
    "Tienen que describir un puesto real. No se permite cobrar a quien se postula, exigir compras o cursos, ni pedir datos sensibles o bancarios. No se permite excluir por género, edad, nacionalidad, religión, orientación sexual, apariencia u otros motivos discriminatorios. La empresa puede figurar como confidencial y el sueldo es opcional.",
  ],
  "Avisos de inmuebles": [
    "Informá ubicación, operación y precio reales. Solo puede publicar quien sea propietario o esté autorizado; si sos corredor inmobiliario, indicá tu matrícula. No pidas señas antes de que la persona pueda ver el inmueble.",
  ],
  "Avisos de vehículos": [
    "Los datos de modelo, año, kilometraje y estado tienen que ser verdaderos. El vehículo debe poder transferirse; aclarale a quien compra cualquier deuda, prenda o impedimento.",
  ],
  "Avisos de servicios": [
    "Describí lo que ofrecés y la zona de cobertura. Si la actividad exige matrícula o habilitación, tenés que tenerla.",
  ],
  "Fotos e imágenes": [
    "Deben ser propias o autorizadas y mostrar lo que se ofrece. Sin contenido ofensivo, sin datos de terceros y sin logos ajenos.",
  ],
  "Precios y datos de contacto": [
    "El precio y la moneda tienen que ser los reales. Los datos de contacto van en los campos previstos y deben ser tuyos o de tu empresa.",
  ],
  "Avisos duplicados": ["No publiques más de una vez el mismo puesto, bien o servicio. Podemos eliminar los repetidos."],
  "Revisión, rechazo y baja": [
    `Los avisos se publican al instante. Si incumplen estas reglas podemos pausarlos o eliminarlos, y suspender la cuenta ante faltas graves o repetidas. Podés pedir que revisemos la decisión escribiendo a ${CORREO}.`,
  ],
  Reportes: [
    "Si ves un aviso que incumple las reglas, usá «Denunciar» en el aviso. Si hubo un delito, hacé además la denuncia ante la autoridad que corresponda.",
  ],
} satisfies Record<string, readonly Bloque[]>;

export const TEXTOS_COOKIES = {
  "Qué son las cookies": [
    "Son pequeños archivos que el sitio guarda en tu navegador. También usamos el almacenamiento local del navegador, que cumple una función parecida.",
  ],
  "Qué cookies usamos": [
    {
      tabla: {
        cabecera: ["Nombre o tipo", "Para qué", "Duración"],
        filas: [
          ["Sesión", "Mantener tu cuenta iniciada", "Mientras dure la sesión"],
          ["vm_pend", "Activación de cuenta pendiente", "24 horas"],
          ["vm_recu", "Recuperación de contraseña", "Temporal"],
          ["vm_vistas", "No contar dos veces la misma visita a un aviso", "Hasta 24 horas"],
          ["Almacenamiento local", "Recordar que ya te postulaste a un aviso", "Hasta que lo borres"],
        ],
      },
    },
    "Hoy no usamos cookies de publicidad ni de analítica. Si las incorporamos, te vamos a pedir consentimiento antes.",
  ],
  "Cookies de terceros": [
    "Usamos Google reCAPTCHA para proteger los formularios contra abusos, y el ingreso con Google si lo elegís. Google puede guardar sus propias cookies según su política de privacidad.",
  ],
  "Cómo gestionarlas": [
    "Podés borrarlas o bloquearlas desde la configuración de tu navegador. Si bloqueás las necesarias, no vas a poder iniciar sesión o enviar formularios.",
  ],
  "Cambios en esta política": ["Publicaremos la versión vigente con su fecha."],
  Contacto: [`Escribinos a ${CORREO}.`],
} satisfies Record<string, readonly Bloque[]>;
