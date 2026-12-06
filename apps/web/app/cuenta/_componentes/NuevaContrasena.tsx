"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { Aviso, Boton, Campo, CampoContrasena } from "@vm/ui";
import { esquemaNuevaContrasena, msg, reglasContrasena, validar, type ErroresPorCampo } from "@vm/validacion";
import { guardarNuevaContrasena } from "../acciones";
import type { EstadoNuevaContrasena } from "../tipos";
import { enfocarPrimerError } from "./enfocar";

const REGLAS = [
  { clave: "largo", texto: "Al menos 8 caracteres" },
  { clave: "numero", texto: "Al menos un número" },
  { clave: "letra", texto: "Al menos una letra" },
] as const;

export function LinkVencido() {
  return (
    <section aria-labelledby="t-venc" className="vm-estado__columna">
      <h1 id="t-venc" className="vm-titulo">
        Este link venció o no es válido
      </h1>
      <p>Los links para cambiar la contraseña duran 1 hora y sirven una sola vez. Pedí uno nuevo y usalo apenas te llegue.</p>
      <div className="vm-acciones">
        <Boton href="/cuenta/recuperar" grande>
          Pedir otro link
        </Boton>
        <a className="vm-enlace" href="/cuenta/ingresar">
          Volver a Ingresar
        </a>
      </div>
    </section>
  );
}

/** «Creá una contraseña nueva», con las reglas en vivo, y su resultado. */
export function NuevaContrasena({ email }: { email: string }) {
  const [estado, enviar, enviando] = useActionState<EstadoNuevaContrasena, FormData>(guardarNuevaContrasena, {
    estado: "inicial",
  });
  const [contrasena, setContrasena] = useState("");
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const reglas = reglasContrasena(contrasena);
  const errores = erroresCliente ?? estado.errores ?? {};
  const errorGeneral = erroresCliente ? msg("revisarCampos") : estado.error;

  useEffect(() => {
    if (estado.errores) enfocarPrimerError(formulario.current);
  }, [estado]);

  if (estado.estado === "vencido") return <LinkVencido />;
  if (estado.estado === "exito") {
    return (
      <section role="status" aria-labelledby="t-ok" className="vm-estado__columna">
        <h1 id="t-ok" className="vm-titulo">
          Listo, cambiaste tu contraseña
        </h1>
        <p>Ya podés ingresar con la contraseña nueva. Por seguridad, cerramos la sesión en tus otros dispositivos.</p>
        <div>
          <Boton href="/cuenta/ingresar" grande>
            Ingresar
          </Boton>
        </div>
      </section>
    );
  }

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const fd = new FormData(e.currentTarget);
    const r = validar(esquemaNuevaContrasena, { contrasena: fd.get("contrasena"), repetir: fd.get("repetir") });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      enfocarPrimerError(e.currentTarget);
      return;
    }
    setErroresCliente(null);
  }

  return (
    <section aria-labelledby="t-nueva" className="vm-estado__columna">
      <h1 id="t-nueva" className="vm-titulo">
        Creá una contraseña nueva
      </h1>
      <p>
        Para la cuenta <strong>{email}</strong>.
      </p>
      <div aria-live="polite">
        {estado.estado === "error" && (
          <Aviso
            tipo="error"
            titulo="No pudimos guardar la contraseña"
            accion={
              <Boton type="submit" variante="contorno" form="form-nueva">
                Reintentar
              </Boton>
            }
          >
            Tu link sigue vigente. Probá de nuevo en unos segundos.
          </Aviso>
        )}
        {errorGeneral && <Aviso tipo="error" titulo={errorGeneral} />}
      </div>
      <form id="form-nueva" ref={formulario} action={enviar} onSubmit={alEnviar} className="vm-formulario" noValidate>
        <input type="hidden" name="username" autoComplete="username" value={email} />
        <CampoContrasena
          id="contrasena"
          name="contrasena"
          etiqueta="Contraseña nueva"
          opcional="* (obligatorio)"
          autoComplete="new-password"
          maxLength={72}
          required
          onChange={(e) => setContrasena(e.currentTarget.value)}
          error={errores.contrasena}
          ayuda={
            <ul className="vm-reglas" id="reglas">
              {REGLAS.map((r) => (
                <li key={r.clave} data-cumplida={reglas[r.clave]}>
                  <span aria-hidden="true">{reglas[r.clave] ? "✓ " : "· "}</span>
                  {r.texto}
                  <span className="vm-sr">{reglas[r.clave] ? " (cumplido)" : " (pendiente)"}</span>
                </li>
              ))}
            </ul>
          }
        />
        <Campo
          id="repetir"
          name="repetir"
          type="password"
          etiqueta="Repetí la contraseña"
          opcional="* (obligatorio)"
          autoComplete="new-password"
          maxLength={72}
          required
          error={errores.repetir}
        />
        <Boton type="submit" grande bloque disabled={enviando} aria-busy={enviando || undefined}>
          {enviando ? "Guardando…" : "Guardar contraseña"}
        </Boton>
      </form>
    </section>
  );
}
