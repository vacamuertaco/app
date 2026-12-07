export type PasoRecuperacion = "pedir" | "enviado" | "nueva" | "vencido" | "exito";

interface EntradaPaso {
  vista: "pedir" | "nueva" | "vencido";
  pedidoEnviado: boolean;
  estadoNueva: "inicial" | "error" | "vencido" | "exito";
}

/**
 * Paso que se muestra en «Recuperar contraseña». El éxito gana siempre: al guardar la contraseña la
 * acción cierra la sesión y borra la cookie de recuperación, así que el servidor vuelve a renderizar
 * la página con `vista="vencido"`; sin esta prioridad se vería «Este link venció» tras un cambio exitoso.
 */
export function pasoRecuperacion({ vista, pedidoEnviado, estadoNueva }: EntradaPaso): PasoRecuperacion {
  if (vista === "pedir") return pedidoEnviado ? "enviado" : "pedir";
  if (estadoNueva === "exito") return "exito";
  if (vista === "vencido" || estadoNueva === "vencido") return "vencido";
  return "nueva";
}
