"use client";

import { useActionState, useEffect, useState, startTransition, type FormEvent } from "react";
import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import { esquemaRecuperar, validar, type ErroresPorCampo } from "@vm/validacion";
import { recuperar } from "../_acciones/recuperacion";
import type { EstadoRecuperar } from "../_acciones/tipos";
import { Ayuda, BotonBo, CampoBo, Parrafo, TarjetaBo, estiloFormulario } from "./piezas";
import { useCuentaRegresiva } from "./useCuentaRegresiva";

const INICIAL: EstadoRecuperar = { estado: "inicial" };

/**
 * «Olvidé mi contraseña» (textos de RecuperarContrasena.dc.html). Misma respuesta exista o no la
 * cuenta: «Si … tiene acceso, te enviamos un link».
 */
export function FormRecuperar(p: { rutaIngresar: string }) {
  const [estado, enviar, pendiente] = useActionState(recuperar, INICIAL);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  // «Usar otro email» oculta el resultado de ESTE envío; un envío nuevo (otro objeto de estado) lo vuelve a mostrar.
  const [descartado, setDescartado] = useState<EstadoRecuperar | null>(null);
  const [marca, setMarca] = useState(0);
  const espera = useCuentaRegresiva(estado.estado === "enviado" ? estado.espera : 0, marca);

  const hayErrores = Boolean(erroresCliente) || Boolean(estado.errores);
  useEffect(() => {
    if (hayErrores) document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [hayErrores, erroresCliente, estado]);

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const r = validar(esquemaRecuperar, { email: new FormData(e.currentTarget).get("email") });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      return;
    }
    setErroresCliente(null);
  }

  function reenviar() {
    const datos = new FormData();
    datos.set("email", estado.email ?? "");
    setMarca((m) => m + 1);
    startTransition(() => enviar(datos));
  }

  if (estado.estado === "enviado" && descartado !== estado) {
    return (
      <TarjetaBo id="t-enviado" titulo="Revisá tu email">
        <div role="status" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Parrafo>
            Si <strong>{estado.email}</strong> tiene una cuenta en vacamuerta.co, te enviamos un link para crear una
            contraseña nueva. El link vence en 1 hora.
          </Parrafo>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 8px", fontSize: "14px" }}>
          <span>¿No te llegó?</span>
          {espera === 0 ? (
            <button type="button" className="linkbtn" onClick={reenviar} disabled={pendiente}>
              Reenviar el link
            </button>
          ) : (
            <span className="num" role="status">
              Reenviado. Podés pedirlo de nuevo en {espera} s.
            </span>
          )}
          <button type="button" className="linkbtn" onClick={() => setDescartado(estado)}>
            Usar otro email
          </button>
        </div>
        <ul style={{ margin: "0", paddingLeft: "20px", fontSize: "14px", lineHeight: "1.5", color: "var(--vm-slate)" }}>
          <li>Buscá en Spam o en Promociones.</li>
          <li>Puede tardar hasta 5 minutos.</li>
          <li>Por seguridad, no te decimos si el email tiene cuenta.</li>
        </ul>
        <Ayuda>
          <a className="lnk" href={p.rutaIngresar}>
            Volver a Ingresar
          </a>
        </Ayuda>
      </TarjetaBo>
    );
  }

  const errores = erroresCliente ?? estado.errores ?? {};
  return (
    <TarjetaBo id="t-pedir" titulo="Recuperá tu contraseña">
      <Parrafo>Escribí el email de tu cuenta y te mandamos un link para crear una contraseña nueva.</Parrafo>
      <form action={enviar} onSubmit={alEnviar} noValidate style={estiloFormulario} aria-busy={pendiente}>
        {estado.estado === "error" && (
          <AlertaError
            titulo={estado.error ?? "No pudimos enviar el link"}
            texto={estado.error ? undefined : "Puede ser un problema de conexión. Probá de nuevo en unos segundos."}
            accion={
              <button type="submit" style={estiloReintentar}>
                Reintentar
              </button>
            }
          />
        )}
        <CampoBo
          id="re"
          etiqueta="Email"
          nombre="email"
          tipo="email"
          autoComplete="email"
          placeholder="nombre@vacamuerta.co"
          valor={estado.email}
          error={errores.email}
        />
        <BotonBo ocupado={pendiente}>{pendiente ? "Enviando…" : "Enviar link"}</BotonBo>
      </form>
      <Ayuda>
        ¿Te acordaste?{" "}
        <a className="lnk" href={p.rutaIngresar}>
          Ingresar
        </a>
      </Ayuda>
    </TarjetaBo>
  );
}
