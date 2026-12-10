"use client";

import { useActionState, useEffect, useRef, useState, startTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { esquemaIngresoBo, validar, type ErroresPorCampo } from "@vm/validacion";
import { ingresar } from "../_acciones/ingreso";
import type { EstadoIngreso } from "../_acciones/tipos";
import { VistaIngreso } from "./VistaIngreso";

const INICIAL: EstadoIngreso = { estado: "inicial" };

/**
 * Formulario de ingreso: valida en el navegador con los mismos esquemas que el servidor (el
 * servidor manda: vuelve a validar todo) y envía la server action. Sin JavaScript el formulario
 * igual se envía.
 */
export function FormIngreso(p: { destino: string; rutaRecuperar: string; aviso?: "contrasena" }) {
  const router = useRouter();
  const [estado, enviar, pendiente] = useActionState(ingresar, INICIAL);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  // El último envío, para «Reintentar» sin volver a escribir (solo vive en memoria y solo si falló el servidor).
  const ultimo = useRef<FormData | null>(null);

  useEffect(() => {
    if (estado.estado === "exito") router.replace(estado.destino ?? p.destino);
  }, [estado, router, p.destino]);

  // Foco en el primer campo con error (del navegador o del servidor).
  const hayErrores = Boolean(erroresCliente) || Boolean(estado.errores);
  useEffect(() => {
    if (hayErrores) document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [hayErrores, erroresCliente, estado]);

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const datos = new FormData(e.currentTarget);
    const r = validar(esquemaIngresoBo, { email: datos.get("email"), contrasena: datos.get("contrasena") });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      return;
    }
    setErroresCliente(null);
    ultimo.current = datos;
  }

  function alReintentar() {
    const datos = ultimo.current;
    if (!datos) return;
    startTransition(() => enviar(datos));
  }

  const errores = erroresCliente ?? estado.errores;
  return (
    <VistaIngreso
      fase={estado.estado === "exito" ? "exito" : pendiente ? "cargando" : "inicial"}
      email={estado.email}
      errores={errores}
      error={erroresCliente ? undefined : estado.error}
      nombre={estado.nombre}
      destino={estado.destino ?? p.destino}
      rutaRecuperar={p.rutaRecuperar}
      aviso={p.aviso}
      accion={enviar}
      alEnviar={alEnviar}
      alReintentar={alReintentar}
    />
  );
}
