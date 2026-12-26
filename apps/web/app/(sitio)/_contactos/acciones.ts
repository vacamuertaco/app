"use server";

import { after } from "next/server";
import { crearClienteServicio } from "@vm/db/admin";
import {
  REGEX_EMAIL,
  esquemaConsulta,
  esquemaPostulacion,
  mensajeNormalizado,
  msg,
  normalizarEmail,
  validar,
  validarDeclaracionCv,
  validarRespuestas,
  type ErroresPorCampo,
} from "@vm/validacion";
import { huella } from "@/lib/cuenta/firma";
import { claveLimite, consumirTodos, ipCliente } from "@/lib/cuenta/limitador";
import { TOPES_DIARIOS_CONTACTO } from "@/lib/contactos/topes";
import { leerAvisoParaContacto, type AvisoParaContacto } from "@/lib/contactos/aviso";
import { descartarCv, prepararSubidaCv, reclamarCv, tokenCvValido, type CvGuardado, type ErrorCv } from "@/lib/contactos/cv";
import { verificarRecaptcha } from "@/lib/contactos/recaptcha";
import { procesarCola } from "@/lib/emails/cola";

/**
 * Consultas (T61) y postulaciones (T62). Una sola acción atiende las dos: la sección del aviso
 * (un dato) decide si es consulta o postulación; nada de lo que manda el navegador decide el
 * medio, el dueño ni el estado. Orden: aviso vigente → validación (mismas reglas que el cliente) →
 * reCAPTCHA → límites por IP y por correo → CV (si lo pide) → `contacto_crear` en la base → emails.
 *
 * No se registra ninguna IP, user agent, correo ni teléfono en los logs.
 */

export interface EstadoEnvio {
  estado: "inicial" | "enviado" | "error";
  errores?: ErroresPorCampo;
  error?: string;
  /** Lo escrito, para volver a llenar el formulario (nunca el archivo). */
  valores?: Record<string, string>;
  /**
   * Con `enviado`: si le sale a la persona el email de confirmación. Es falso cuando se llegó al tope
   * diario de confirmaciones; entonces la pantalla de éxito no lo promete.
   */
  confirmacion?: boolean;
  /** El permiso de subida del CV sigue vigente: el navegador no tiene que volver a subir el archivo. */
  cvConservado?: boolean;
}

const CAMPOS = ["nombre", "email", "telefono", "mensaje"] as const;
const cadena = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

const MENSAJE_CV: Record<ErrorCv, Parameters<typeof msg>[0]> = {
  tipo: "ctoCvTipo",
  peso: "ctoCvPeso",
  subida: "ctoCvSubida",
  error: "ctoCvSubida",
};

/** Con el pedido ya respondido, se vacía la cola de emails para no esperar al cron diario. */
function enviarEmailsDespues() {
  after(async () => {
    try {
      await procesarCola(20);
    } catch {
      // Queda en la cola: el cron lo manda.
    }
  });
}

function leerAviso(id: number): Promise<AvisoParaContacto | null | "error"> {
  return leerAvisoParaContacto(id).catch(() => "error" as const);
}

export async function enviarAlAnunciante(_: EstadoEnvio, fd: FormData): Promise<EstadoEnvio> {
  const valores = Object.fromEntries([...CAMPOS.map((c) => [c, cadena(fd, c)] as const)]);
  const respuestasCrudas: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (k.startsWith("pregunta_") && typeof v === "string") respuestasCrudas[k] = v;
  const conValores = { ...valores, ...respuestasCrudas };
  const cvToken = cadena(fd, "cvToken");

  const aviso = await leerAviso(Number(cadena(fd, "avisoId")));
  if (aviso === "error") return { estado: "error", error: msg("errorServidor"), valores: conValores };
  if (!aviso) return { estado: "error", error: msg("ctoNoActivo"), valores: conValores };
  if (aviso.redireccion) return { estado: "error", error: msg("ctoRedireccion"), valores: conValores };
  const postula = aviso.medio === "postulacion";

  // 1. Validación en el servidor, con el mismo esquema que el cliente.
  const v = validar(postula ? esquemaPostulacion : esquemaConsulta, valores);
  const errores: ErroresPorCampo = v.ok ? {} : { ...v.errores };
  let respuestas: { pregunta_id: number; respuesta: boolean }[] = [];
  if (postula) {
    const r = validarRespuestas(
      aviso.preguntas.map((p) => p.id),
      respuestasCrudas,
    );
    if (r.ok) respuestas = r.respuestas;
    else Object.assign(errores, r.errores);
  }
  if (postula && aviso.pedirCv && !tokenCvValido(cvToken, aviso.id)) errores.cv = msg("ctoCvObligatorio");
  if (!v.ok || Object.keys(errores).length > 0) {
    return { estado: "inicial", errores, valores: conValores, cvConservado: tokenCvValido(cvToken, aviso.id) };
  }
  const datos = v.datos;

  // 2. reCAPTCHA y límites (falla cerrado).
  if (!(await verificarRecaptcha(fd.get("recaptcha"), "enviar_contacto"))) {
    return { estado: "error", error: msg("ctoVerificacion"), valores: conValores, cvConservado: true };
  }
  try {
    const limite = await consumirTodos([
      ["contacto_enviar_ip", claveLimite(await ipCliente())],
      ["contacto_enviar_email", claveLimite(datos.email)],
      // Topes de 24 h (además de los de arriba, por hora). Con la misma clave: nada en claro.
      ["contacto_enviar_ip_dia", claveLimite(await ipCliente())],
      ["contacto_enviar_email_dia", claveLimite(datos.email)],
    ]);
    if (!limite.permitido) return { estado: "error", error: msg("demasiadosIntentos"), valores: conValores, cvConservado: true };
  } catch {
    return { estado: "error", error: msg("errorServidor"), valores: conValores, cvConservado: true };
  }

  // 3. CV: se revisa el archivo por dentro y se mueve a su lugar definitivo.
  let cv: CvGuardado | null = null;
  if (postula && aviso.pedirCv) {
    const r = await reclamarCv(cvToken, aviso.id);
    if (!r.ok) return { estado: "inicial", errores: { cv: msg(MENSAJE_CV[r.error]) }, valores: conValores, cvConservado: false };
    cv = r;
  }

  // 4. Alta en la base (única puerta: valida de nuevo, deduplica y encola los emails).
  try {
    const { data, error } = await crearClienteServicio().rpc("contacto_crear", {
      p_aviso_id: aviso.id,
      p_medio: aviso.medio,
      p_nombre: datos.nombre,
      p_email: datos.email,
      p_telefono: datos.telefono,
      p_mensaje: datos.mensaje,
      p_huella_mensaje: huella(`mensaje|${mensajeNormalizado(datos.mensaje)}`),
      p_respuestas: respuestas,
      p_cv_ruta: cv?.ruta ?? null,
      p_cv_nombre: cv?.nombre ?? null,
      p_cv_bytes: cv?.bytes ?? null,
      p_tope_confirmaciones: TOPES_DIARIOS_CONTACTO.confirmaciones,
      p_ventana_confirmaciones: TOPES_DIARIOS_CONTACTO.ventana,
    });
    const fila = data?.[0];
    const resultado = fila?.resultado;
    if (error || !resultado) throw new Error("contacto_crear");
    if (resultado === "ok") {
      enviarEmailsDespues();
      return { estado: "enviado", confirmacion: fila.confirmacion === true };
    }
    // Repetido: la respuesta es idéntica a la de un envío exitoso (misma pantalla, mismo texto), sin
    // guardar ni enviar nada, para que nadie pueda averiguar si un correo ya contactó este aviso. El
    // CV recién movido se borra después de responder, para no sumar una demora que lo delate.
    if (resultado === "duplicado") {
      if (cv) {
        const ruta = cv.ruta;
        after(async () => {
          await descartarCv(ruta).catch(() => undefined);
        });
      }
      return { estado: "enviado", confirmacion: fila.confirmacion === true };
    }
    if (cv) await descartarCv(cv.ruta);
    if (resultado === "aviso_no_activo") return { estado: "error", error: msg("ctoNoActivo"), valores: conValores };
    if (resultado === "redireccion") return { estado: "error", error: msg("ctoRedireccion"), valores: conValores };
    return { estado: "error", error: msg("errorServidor"), valores: conValores };
  } catch {
    if (cv) await descartarCv(cv.ruta);
    console.error("contactos: no se pudo guardar el contacto");
    return { estado: "error", error: msg("errorServidor"), valores: conValores };
  }
}

export type ResultadoSubidaCv =
  | { tipo: "ok"; urlSubida: string; token: string }
  | { tipo: "error"; error: "tipo" | "peso" | "limite" | "verificacion" | "aviso" | "error"; mensaje: string };

/**
 * Paso previo al envío con CV: el navegador pide permiso para subir el archivo. Se entrega solo si el
 * aviso pide CV, el nombre y el peso declarados son admisibles (PDF, DOC o DOCX de hasta 5 MB), el
 * reCAPTCHA es válido y no se pasaron los límites por IP y por correo.
 */
export async function pedirSubidaCv(entrada: {
  avisoId: unknown;
  nombre: unknown;
  bytes: unknown;
  email: unknown;
  recaptcha: unknown;
}): Promise<ResultadoSubidaCv> {
  const fallo = (error: Extract<ResultadoSubidaCv, { tipo: "error" }>["error"], mensaje: string): ResultadoSubidaCv => ({ tipo: "error", error, mensaje });
  const aviso = await leerAviso(typeof entrada.avisoId === "number" ? entrada.avisoId : Number(entrada.avisoId));
  if (aviso === "error") return fallo("error", msg("errorServidor"));
  if (!aviso || aviso.redireccion || !aviso.pedirCv || aviso.medio !== "postulacion") return fallo("aviso", msg("ctoNoActivo"));
  const nombre = typeof entrada.nombre === "string" ? entrada.nombre : "";
  const bytes = typeof entrada.bytes === "number" ? entrada.bytes : Number.NaN;
  const declarado = validarDeclaracionCv(nombre, bytes);
  if (!declarado.ok) return fallo(declarado.error, msg(MENSAJE_CV[declarado.error]));
  const email = typeof entrada.email === "string" ? normalizarEmail(entrada.email) : "";
  if (!REGEX_EMAIL.test(email) || email.length > 254) return fallo("error", msg("emailFormato"));

  if (!(await verificarRecaptcha(entrada.recaptcha, "cv_subida"))) return fallo("verificacion", msg("ctoVerificacion"));
  try {
    const limite = await consumirTodos([
      ["cv_subida_ip", claveLimite(await ipCliente())],
      ["cv_subida_email", claveLimite(email)],
    ]);
    if (!limite.permitido) return fallo("limite", msg("demasiadosIntentos"));
  } catch {
    return fallo("error", msg("errorServidor"));
  }
  try {
    const r = await prepararSubidaCv(aviso.id, nombre, bytes);
    if ("error" in r) return fallo(r.error === "tipo" || r.error === "peso" ? r.error : "error", msg(MENSAJE_CV[r.error]));
    return { tipo: "ok", urlSubida: r.urlSubida, token: r.token };
  } catch {
    return fallo("error", msg("ctoCvSubida"));
  }
}
