"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { Aviso, Boton, Campo } from "@vm/ui";
import { esquemaRecuperar, validar, type ErroresPorCampo } from "@vm/validacion";
import { recuperar } from "../acciones";
import type { EstadoEnvio } from "../tipos";
import { enfocarPrimerError } from "./enfocar";
import { URL_GMAIL, esGmail } from "./enlaces";
import { useCuentaRegresiva } from "./useCuentaRegresiva";

/**
 * «Recuperá tu contraseña» y «Revisá tu email». La respuesta es la misma exista o no la cuenta:
 * «Si {email} tiene una cuenta…».
 */
export function Recuperacion({ rutaIngresar }: { rutaIngresar: string }) {
  const [estado, enviar, enviando] = useActionState<EstadoEnvio, FormData>(recuperar, { estado: "inicial" });
  const [otroEmail, setOtroEmail] = useState<EstadoEnvio | null>(null);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const resto = useCuentaRegresiva(estado.estado === "enviado" ? estado.espera : 0, estado);
  const formulario = useRef<HTMLFormElement>(null);

  // «Usar otro email» vuelve al formulario sin perder el estado de la acción.
  const enviado = estado.estado === "enviado" && otroEmail !== estado;
  const errores = erroresCliente ?? estado.errores ?? {};

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const r = validar(esquemaRecuperar, { email: new FormData(e.currentTarget).get("email") });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      enfocarPrimerError(e.currentTarget);
      return;
    }
    setErroresCliente(null);
  }

  if (enviado && estado.email) {
    return (
      <section role="status" aria-labelledby="t-enviado" className="vm-estado__columna">
        <h1 id="t-enviado" className="vm-titulo">
          Revisá tu email
        </h1>
        <p>
          Si <strong>{estado.email}</strong> tiene una cuenta en vacamuerta.co, te enviamos un link para crear una
          contraseña nueva. El link vence en 1 hora.
        </p>
        {esGmail(estado.email) && (
          <Boton href={URL_GMAIL} variante="contorno">
            Abrir Gmail
          </Boton>
        )}
        <form action={enviar} className="vm-acciones">
          <input type="hidden" name="email" value={estado.email} />
          <span>¿No te llegó?</span>
          <Boton type="submit" variante="enlace" disabled={enviando || resto > 0}>
            Reenviar el link
          </Boton>
          <span role="status" aria-live="polite">
            {resto > 0 && `Reenviado. Podés pedirlo de nuevo en ${resto} s.`}
          </span>
        </form>
        <p>
          <Boton variante="enlace" onClick={() => setOtroEmail(estado)}>
            Usar otro email
          </Boton>
        </p>
        <ul className="vm-lista-consejos">
          <li>
            Buscá en Spam o en Promociones. Llega desde <strong>no-responder@vacamuerta.co</strong>.
          </li>
          <li>Puede tardar hasta 5 minutos.</li>
          <li>Por seguridad, no te decimos si el email tiene cuenta.</li>
        </ul>
      </section>
    );
  }

  return (
    <section aria-labelledby="t-pedir" className="vm-estado__columna">
      <h1 id="t-pedir" className="vm-titulo">
        Recuperá tu contraseña
      </h1>
      <p>Escribí el email de tu cuenta y te mandamos un link para crear una contraseña nueva.</p>
      <div aria-live="polite">
        {estado.estado === "error" && otroEmail === null && (
          <Aviso
            tipo="error"
            titulo="No pudimos enviar el link"
            accion={
              <Boton type="submit" variante="contorno" form="form-recuperar">
                Reintentar
              </Boton>
            }
          >
            {estado.error ?? "Puede ser un problema de conexión. Probá de nuevo en unos segundos."}
          </Aviso>
        )}
      </div>
      <form
        id="form-recuperar"
        ref={formulario}
        action={(fd) => {
          setOtroEmail(null);
          enviar(fd);
        }}
        onSubmit={alEnviar}
        className="vm-formulario"
        noValidate
      >
        <Campo
          id="email"
          name="email"
          type="email"
          etiqueta="Email"
          opcional="* (obligatorio)"
          autoComplete="email"
          inputMode="email"
          placeholder="tu@email.com"
          maxLength={254}
          required
          defaultValue={estado.email}
          error={errores.email}
        />
        <Boton type="submit" grande bloque disabled={enviando} aria-busy={enviando || undefined}>
          {enviando ? "Enviando…" : "Enviar link"}
        </Boton>
      </form>
      <p>
        ¿Te acordaste?{" "}
        <a className="vm-enlace" href={rutaIngresar}>
          Ingresar
        </a>
      </p>
    </section>
  );
}
