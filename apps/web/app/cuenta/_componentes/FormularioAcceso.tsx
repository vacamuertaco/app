"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { Aviso, Boton, Campo, CampoContrasena, Casilla, SelectorSegmentado } from "@vm/ui";
import { esquemaIngreso, esquemaRegistro, msg, validar, type ErroresPorCampo } from "@vm/validacion";
import { ingresar, registrar } from "../acciones";
import type { EstadoFormulario } from "../tipos";
import { enfocarPrimerError } from "./enfocar";

const TIPOS = [
  { valor: "particular", titulo: "Particular", detalle: "Un auto, un alquiler" },
  { valor: "empresa", titulo: "Empresa", detalle: "Inmobiliaria, concesionaria, proveedor" },
] as const;

function entrada(fd: FormData) {
  const t = (k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
  return {
    tipo: t("tipo"),
    nombre: t("nombre"),
    razonSocial: t("razonSocial"),
    cuit: t("cuit"),
    email: t("email"),
    contrasena: t("contrasena"),
    aceptaTerminos: fd.get("aceptaTerminos") === "on",
  };
}

/**
 * Ingresar y Crear cuenta (mismo componente, `modo`). Valida en el navegador con los mismos
 * esquemas que el servidor; sin JS, el formulario igual funciona (server action).
 */
export function FormularioAcceso({
  modo,
  siguiente,
  rutaRecuperar,
  rutaTerminos,
  rutaPrivacidad,
}: {
  modo: "ingresar" | "crear";
  siguiente: string;
  rutaRecuperar: string;
  rutaTerminos: string;
  rutaPrivacidad: string;
}) {
  const crear = modo === "crear";
  const [estado, enviar, enviando] = useActionState<EstadoFormulario, FormData>(crear ? registrar : ingresar, {});
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const [tipo, setTipo] = useState(estado.valores?.tipo === "empresa" ? "empresa" : "particular");
  const formulario = useRef<HTMLFormElement>(null);

  const errores = erroresCliente ?? estado.errores ?? {};
  const errorGeneral = erroresCliente ? msg("revisarCampos") : estado.error;
  const v = estado.valores ?? {};

  useEffect(() => {
    if (estado.errores) enfocarPrimerError(formulario.current);
  }, [estado]);

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const datos = entrada(new FormData(e.currentTarget));
    const r = crear ? validar(esquemaRegistro, datos) : validar(esquemaIngreso, datos);
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      enfocarPrimerError(e.currentTarget);
      return;
    }
    setErroresCliente(null);
  }

  return (
    <form ref={formulario} className="vm-formulario" action={enviar} onSubmit={alEnviar} noValidate>
      <input type="hidden" name="next" value={siguiente} />
      <div aria-live="polite">{errorGeneral && <Aviso tipo="error" titulo={errorGeneral} />}</div>

      {crear && (
        <SelectorSegmentado name="tipo" leyenda="Vas a publicar como" opciones={TIPOS} valor={tipo} onCambio={setTipo} />
      )}
      {crear && (
        <Campo
          id="nombre"
          name="nombre"
          etiqueta="Nombre y apellido"
          autoComplete="name"
          maxLength={120}
          defaultValue={v.nombre}
          error={errores.nombre}
        />
      )}
      {crear && tipo === "empresa" && (
        <>
          <Campo
            id="razonSocial"
            name="razonSocial"
            etiqueta="Razón social"
            autoComplete="organization"
            maxLength={160}
            defaultValue={v.razonSocial}
            error={errores.razonSocial}
          />
          <Campo
            id="cuit"
            name="cuit"
            etiqueta="CUIT"
            opcional="(opcional)"
            inputMode="numeric"
            placeholder="30-12345678-9"
            maxLength={13}
            defaultValue={v.cuit}
            error={errores.cuit}
          />
        </>
      )}
      <Campo
        id="email"
        name="email"
        type="email"
        etiqueta="Email"
        autoComplete="email"
        placeholder="nombre@empresa.com"
        maxLength={254}
        defaultValue={v.email}
        error={errores.email}
        ayuda={crear ? "Te mandamos un link para activar la cuenta." : undefined}
      />
      <CampoContrasena
        id="contrasena"
        name="contrasena"
        etiqueta="Contraseña"
        autoComplete={crear ? "new-password" : "current-password"}
        maxLength={72}
        error={errores.contrasena}
        ayuda={crear ? "Mínimo 8 caracteres, con letras y números." : undefined}
      />
      {!crear && (
        <p>
          <a className="vm-enlace" href={rutaRecuperar}>
            ¿Olvidaste tu contraseña?
          </a>
        </p>
      )}
      {crear && (
        <Casilla id="aceptaTerminos" name="aceptaTerminos" defaultChecked={v.aceptaTerminos === "on"} error={errores.aceptaTerminos}>
          Acepto los{" "}
          <a className="vm-enlace" href={rutaTerminos} target="_blank" rel="noopener">
            Términos y condiciones
          </a>{" "}
          y la{" "}
          <a className="vm-enlace" href={rutaPrivacidad} target="_blank" rel="noopener">
            Política de privacidad
          </a>
          .
        </Casilla>
      )}
      <Boton type="submit" grande bloque disabled={enviando} aria-busy={enviando || undefined}>
        {crear ? "Crear cuenta" : "Ingresar"}
      </Boton>
    </form>
  );
}
