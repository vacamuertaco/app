"use server";

import { esquemaContacto, msg, validar, type ErroresPorCampo } from "@vm/validacion";
import { claveLimite, consumirTodos, ipCliente } from "@/lib/cuenta/limitador";

export interface EstadoContacto {
  estado: "inicial" | "enviado" | "error";
  errores?: ErroresPorCampo;
  error?: string;
  /** Valores para volver a llenar el formulario si hay errores. */
  valores?: Record<string, string>;
}

const CAMPOS = ["nombre", "email", "motivo", "codigo", "mensaje"] as const;

/**
 * Envío del formulario de Contacto. Valida con las mismas reglas que el cliente y aplica el
 * limitador existente (por IP y por email).
 *
 * Todavía NO guarda ni reenvía la consulta: la bandeja de contacto (BO-08, números C-xxxxx) es de
 * una fase posterior y no se mandan datos a terceros. No se registra ningún dato personal.
 */
export async function enviarContacto(_: EstadoContacto, fd: FormData): Promise<EstadoContacto> {
  const valores = Object.fromEntries(
    CAMPOS.map((c) => {
      const v = fd.get(c);
      return [c, typeof v === "string" ? v : ""];
    }),
  );
  const v = validar(esquemaContacto, valores);
  if (!v.ok) return { estado: "inicial", errores: v.errores, valores };

  let permitido: boolean;
  try {
    const limite = await consumirTodos([
      ["contacto_ip", claveLimite(await ipCliente())],
      ["contacto_email", claveLimite(v.datos.email)],
    ]);
    permitido = limite.permitido;
  } catch {
    // Sin la clave del limitador no se atiende (falla cerrado), pero sin romper la página.
    return { estado: "error", error: msg("errorServidor"), valores };
  }
  if (!permitido) return { estado: "error", error: msg("demasiadosIntentos"), valores };

  return { estado: "enviado" };
}
