"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { Aviso, Boton, Campo } from "@vm/ui";
import { esquemaReenvio, validar, type ErroresPorCampo } from "@vm/validacion";
import { reenviarActivacion } from "../acciones";
import type { EstadoEnvio } from "../tipos";
import { enfocarPrimerError } from "./enfocar";
import { useCuentaRegresiva } from "./useCuentaRegresiva";

/** Pedir otro link de activación (pantalla «El link de activación venció»). */
export function FormularioReenvio({ email }: { email: string }) {
  const [estado, enviar, enviando] = useActionState<EstadoEnvio, FormData>(reenviarActivacion, { estado: "inicial" });
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const resto = useCuentaRegresiva(estado.estado === "enviado" ? estado.espera : 0, estado);
  const formulario = useRef<HTMLFormElement>(null);
  const errores = erroresCliente ?? estado.errores ?? {};

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const r = validar(esquemaReenvio, { email: new FormData(e.currentTarget).get("email") });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      enfocarPrimerError(e.currentTarget);
      return;
    }
    setErroresCliente(null);
  }

  return (
    <form ref={formulario} action={enviar} onSubmit={alEnviar} className="vm-formulario" noValidate>
      <Campo
        id="email"
        name="email"
        type="email"
        etiqueta="Tu email"
        autoComplete="email"
        maxLength={254}
        defaultValue={estado.email ?? email}
        error={errores.email}
      />
      <div aria-live="polite">
        {estado.estado === "error" && (
          <Aviso
            tipo="error"
            titulo="No pudimos reenviar el email"
            accion={
              <Boton type="submit" variante="contorno">
                Reintentar
              </Boton>
            }
          >
            {estado.error ?? "Probá de nuevo en unos segundos."}
          </Aviso>
        )}
      </div>
      <Boton type="submit" grande bloque disabled={enviando || resto > 0} aria-describedby="espera-reenvio">
        {resto > 0 ? `Reenviar email (${resto} s)` : "Reenviar email"}
      </Boton>
      <p id="espera-reenvio" role="status" aria-live="polite" className="vm-texto-suave">
        {resto > 0 && `Te mandamos un link nuevo. Podés pedir otro en ${resto} s.`}
      </p>
    </form>
  );
}
