"use client";

import { useActionState, useEffect, useRef, useState, startTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { esquemaCodigoBo, esquemaIngresoBo, validar, type ErroresPorCampo } from "@vm/validacion";
import { ingresar } from "../_acciones/ingreso";
import type { EstadoIngreso } from "../_acciones/tipos";
import { VistaIngreso } from "./VistaIngreso";

/**
 * Formulario de ingreso: valida en el navegador con los mismos esquemas que el servidor (el
 * servidor manda: vuelve a validar todo) y envía la server action. Sin JavaScript el formulario
 * igual se envía. `inicial` lo decide la página según la sesión: contraseña, código o alta.
 */
export function FormIngreso(p: {
  destino: string;
  rutaRecuperar: string;
  aviso?: "contrasena";
  inicial: EstadoIngreso;
}) {
  const router = useRouter();
  const [estado, enviar, pendiente] = useActionState(ingresar, p.inicial);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  // El último envío, para «Reintentar» sin volver a escribir (solo vive en memoria y solo si falló el servidor).
  const ultimo = useRef<FormData | null>(null);

  useEffect(() => {
    if (estado.estado === "exito") router.replace(estado.destino ?? p.destino);
  }, [estado, router, p.destino]);

  // Foco en el primer campo con error (del navegador o del servidor).
  const hayErrores = Boolean(erroresCliente) || Boolean(estado.errores) || estado.error === "codigo";
  useEffect(() => {
    if (hayErrores) document.querySelector<HTMLElement>('[aria-invalid="true"], input[name="codigo"]')?.focus();
  }, [hayErrores, erroresCliente, estado]);

  const paso = estado.estado === "verificacion" || estado.estado === "alta" ? estado.estado : "credenciales";

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const datos = new FormData(e.currentTarget);
    const r =
      paso === "credenciales"
        ? validar(esquemaIngresoBo, { email: datos.get("email"), contrasena: datos.get("contrasena") })
        : validar(esquemaCodigoBo, { codigo: datos.get("codigo") });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      return;
    }
    setErroresCliente(null);
    ultimo.current = datos;
  }

  function alReintentar() {
    // Sin envío previo (el alta no pudo empezar) se recarga la página: arma el QR de nuevo (un
    // refresh del router no alcanza, porque el estado inicial del formulario no se vuelve a leer).
    const datos = ultimo.current;
    if (!datos) return window.location.reload();
    startTransition(() => enviar(datos));
  }

  const exito = estado.estado === "exito";
  return (
    <VistaIngreso
      fase={exito ? "exito" : pendiente ? "cargando" : "inicial"}
      paso={paso}
      email={estado.email}
      errores={erroresCliente ?? estado.errores}
      error={erroresCliente ? undefined : estado.error}
      restantes={estado.restantes}
      nombre={estado.nombre}
      destino={estado.destino ?? p.destino}
      rutaRecuperar={p.rutaRecuperar}
      aviso={p.aviso}
      alta={estado.alta}
      desde={estado.desde}
      accion={enviar}
      alEnviar={alEnviar}
      alReintentar={alReintentar}
    />
  );
}
