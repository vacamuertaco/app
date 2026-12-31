"use server";

import { after } from "next/server";
import { crearClienteServicio } from "@vm/db/admin";
import { esquemaContacto, msg, validar, type ErroresPorCampo } from "@vm/validacion";
import { claveLimite, consumirTodos, ipCliente } from "@/lib/cuenta/limitador";
import { verificarRecaptcha } from "@/lib/contactos/recaptcha";
import { procesarCola } from "@/lib/emails/cola";

export interface EstadoContacto {
  estado: "inicial" | "enviado" | "error";
  /** Número de la consulta guardada (C-00001). */
  codigo?: string;
  errores?: ErroresPorCampo;
  error?: string;
  /** Valores para volver a llenar el formulario si hay errores. */
  valores?: Record<string, string>;
}

const CAMPOS = ["nombre", "email", "motivo", "codigo", "mensaje"] as const;

/**
 * Envío del formulario de Contacto (T104). Orden: validación (las mismas reglas que el cliente) →
 * reCAPTCHA → límites por IP y por correo → `consulta_sitio_crear`, que guarda la consulta y deja en
 * la cola el aviso por email al equipo. Con la consulta guardada la persona ve «enviado», salga o no
 * el email en ese momento: la cola lo reintenta.
 *
 * La IP se usa solo para el límite (como huella): no se guarda ni se registra, y tampoco el user
 * agent, el nombre, el correo ni el mensaje.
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

  const falla = (clave: Parameters<typeof msg>[0]): EstadoContacto => ({ estado: "error", error: msg(clave), valores });

  if (!(await verificarRecaptcha(fd.get("recaptcha"), "contacto_sitio"))) return falla("ctoVerificacion");

  let codigo: string;
  try {
    const limite = await consumirTodos([
      ["contacto_ip", claveLimite(await ipCliente())],
      ["contacto_email", claveLimite(v.datos.email)],
    ]);
    if (!limite.permitido) return falla("demasiadosIntentos");

    const { data, error } = await crearClienteServicio().rpc("consulta_sitio_crear", {
      p_nombre: v.datos.nombre,
      p_email: v.datos.email,
      p_motivo: v.datos.motivo,
      p_codigo_aviso: v.datos.codigo,
      p_mensaje: v.datos.mensaje,
    });
    const fila = data?.[0];
    if (error || fila?.resultado !== "ok" || !fila.codigo) {
      console.error("contacto: la base rechazó la consulta", error?.code ?? fila?.resultado ?? "sin respuesta");
      return falla("errorServidor");
    }
    codigo = fila.codigo;
  } catch {
    // Sin la clave del limitador o sin base no se atiende (falla cerrado), pero sin romper la página.
    console.error("contacto: no se pudo guardar la consulta");
    return falla("errorServidor");
  }

  // Sin esperar al cron diario: se intenta mandar apenas se respondió el pedido.
  after(async () => {
    try {
      await procesarCola(20);
    } catch {
      console.error("contacto: el email de la consulta queda en la cola");
    }
  });
  return { estado: "enviado", codigo };
}
