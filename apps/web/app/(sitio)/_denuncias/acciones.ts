"use server";

import { crearClienteServicio } from "@vm/db/admin";
import { esquemaDenuncia, msg, validar, type ErroresPorCampo } from "@vm/validacion";
import { claveLimite, consumirTodos, ipCliente, type AccionLimitada } from "@/lib/cuenta/limitador";
import { verificarRecaptcha } from "@/lib/contactos/recaptcha";

/**
 * «Denunciar» (T82, F-10). Orden: validación (el mismo esquema que el cliente) → reCAPTCHA → límites
 * por IP y por correo → `reporte_aviso_crear` en la base, que verifica que el aviso esté activo y
 * reconoce los repetidos. Un repetido responde igual que una denuncia nueva: acá no se distingue.
 *
 * La IP se usa solo para el límite (como huella): no se guarda ni se registra, y tampoco el user
 * agent, el correo ni el texto de la denuncia.
 */
export type ResultadoDenuncia =
  | { estado: "enviada"; codigo: string }
  | { estado: "validacion"; errores: ErroresPorCampo }
  /** `reintentar`: volver a mandar lo mismo puede funcionar. */
  | { estado: "error"; mensaje: string; reintentar: boolean };

const falla = (clave: Parameters<typeof msg>[0], reintentar = false): ResultadoDenuncia => ({
  estado: "error",
  mensaje: msg(clave),
  reintentar,
});

export async function enviarDenuncia(entrada: {
  avisoId: unknown;
  motivo: unknown;
  descripcion: unknown;
  email: unknown;
  recaptcha: unknown;
}): Promise<ResultadoDenuncia> {
  const e = (entrada && typeof entrada === "object" ? entrada : {}) as Record<string, unknown>;
  const avisoId = typeof e.avisoId === "number" ? e.avisoId : Number.NaN;
  if (!Number.isSafeInteger(avisoId) || avisoId <= 0) return falla("denNoActivo");
  const v = validar(esquemaDenuncia, { motivo: e.motivo, descripcion: e.descripcion, email: e.email });
  if (!v.ok) return { estado: "validacion", errores: v.errores };
  const { motivo, descripcion, email } = v.datos;

  if (!(await verificarRecaptcha(e.recaptcha, "denunciar"))) return falla("ctoVerificacion", true);
  try {
    const ip = claveLimite(await ipCliente());
    const limites: [AccionLimitada, string][] = [
      ["denuncia_ip", ip],
      ["denuncia_ip_dia", ip],
    ];
    if (email) limites.push(["denuncia_email", claveLimite(email)], ["denuncia_email_dia", claveLimite(email)]);
    if (!(await consumirTodos(limites)).permitido) return falla("demasiadosIntentos");

    const { data, error } = await crearClienteServicio().rpc("reporte_aviso_crear", {
      p_aviso_id: avisoId,
      p_motivo: motivo,
      p_descripcion: descripcion,
      p_email: email,
    });
    const fila = data?.[0];
    if (!error && fila?.resultado === "ok" && fila.codigo) return { estado: "enviada", codigo: fila.codigo };
    if (!error && fila?.resultado === "aviso_no_activo") return falla("denNoActivo");
    console.error("denuncias: la base rechazó el pedido", error?.code ?? fila?.resultado ?? "sin respuesta");
  } catch {
    console.error("denuncias: no se pudo guardar la denuncia");
  }
  return falla("denErrorTexto", true);
}
