"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { AlertaAviso, AlertaError, ErrorCampo, css } from "@vm/ui/diseno";
import { esquemaIngreso, esquemaRegistro, msg, validar, type ErroresPorCampo } from "@vm/validacion";
import { ingresar, ingresarConGoogle, registrar } from "../acciones";
import type { EstadoFormulario } from "../tipos";

export interface PropsTarjetaAcceso {
  modo: "ingresar" | "crear";
  /** Destino post-login ya validado con destinoSeguro. */
  siguiente: string;
  /** Feature flag AUTH_GOOGLE (T36). */
  google: boolean;
  /** ?aviso=enlace: el link del email venció o no es válido. */
  avisoEnlace: boolean;
  rutaIngresar: string;
  rutaCrear: string;
  rutaRecuperar: string;
  rutaTerminos: string;
  rutaPrivacidad: string;
}

// Estilos del diseño (renderVals de Acceso.dc.html: tabStyle / typeStyle).
const estiloPestana = (on: boolean) =>
  `height: 44px; border: 0; border-radius: 8px; font: inherit; font-size: 15px; font-weight: 700; cursor: pointer; background: ${on ? "var(--vm-on-dark)" : "transparent"}; color: ${on ? "var(--vm-deep-teal)" : "var(--vm-slate)"}; box-shadow: ${on ? "0 2px 8px rgba(4,47,52,.12)" : "none"}`;
// Las pestañas son enlaces (cada modo tiene su ruta): se centran como el texto de un botón.
const extraPestana: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  textDecoration: "none",
};
const estiloTipo = (on: boolean) =>
  `text-align: left; padding: 12px 14px; min-height: 64px; border-radius: 10px; font: inherit; color: var(--vm-ink); cursor: pointer; border: ${on ? "2px solid var(--vm-deep-teal)" : "1px solid var(--vm-line-accent)"}; background: ${on ? "var(--vm-mist)" : "var(--vm-on-dark)"}`;

const sForm: CSSProperties = {
  marginTop: "24px",
  display: "flex",
  flexDirection: "column",
  gap: "16px",
};
const sH2: CSSProperties = {
  fontFamily: "var(--vm-font-display)",
  fontWeight: "800",
  fontSize: "26px",
  letterSpacing: "-0.01em",
};
const sLabel: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: "14px",
  fontWeight: "600",
};
const sInput: CSSProperties = {
  height: "48px",
  padding: "0 14px",
  border: "1px solid var(--vm-line-accent)",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "16px",
  fontWeight: "400",
};
const sInputPw: CSSProperties = {
  ...sInput,
  width: "100%",
  padding: "0 52px 0 14px",
  boxSizing: "border-box",
};
// Error (COMPONENTES.md, campos): borde 2 px --vm-danger y fondo --vm-danger-field.
const sInvalido: CSSProperties = {
  border: "2px solid var(--vm-danger)",
  background: "var(--vm-danger-field)",
};
const sAyuda: CSSProperties = {
  fontSize: "13px",
  fontWeight: "400",
  color: "var(--vm-slate)",
};
const sGoogle: CSSProperties = {
  font: "inherit",
  height: "48px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  borderRadius: "8px",
  border: "1px solid var(--vm-line-accent)",
  color: "var(--vm-ink)",
  fontWeight: "600",
  fontSize: "15px",
  textDecoration: "none",
  background: "var(--vm-on-dark)",
  cursor: "pointer",
};
const sSeparador: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  fontSize: "13px",
  color: "var(--vm-slate)",
};
const sLinea: CSSProperties = {
  flex: "1",
  height: "1px",
  background: "var(--vm-on-dark-muted)",
};
const sEnviar: CSSProperties = {
  height: "52px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "8px",
  background: "var(--vm-deep-teal)",
  color: "var(--vm-on-dark)",
  textDecoration: "none",
  border: "0",
  width: "100%",
  font: "inherit",
  fontWeight: "700",
  fontSize: "16px",
  cursor: "pointer",
};
const sPie: CSSProperties = {
  fontSize: "14px",
  color: "var(--vm-slate)",
  textAlign: "center",
};
const sPieEnlace: CSSProperties = {
  fontWeight: "700",
  color: "var(--vm-teal)",
  textDecoration: "underline",
};

function IconoOjo() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  );
}

function IconoGoogle() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      {/* Colores de marca de Google (fuera de los tokens a propósito). */}
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"
      ></path>
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"
      ></path>
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z"></path>
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"
      ></path>
    </svg>
  );
}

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

/** Etiqueta con el texto visible del diseño; «(obligatorio)» solo para lectores de pantalla. */
function Etiqueta({ children, obligatorio = true }: { children: ReactNode; obligatorio?: boolean }) {
  return (
    <>
      <span>
        {children}
        {obligatorio && <span className="sr"> (obligatorio)</span>}
      </span>{" "}
    </>
  );
}

/**
 * Tarjeta de Acceso: pestañas Ingresar / Crear cuenta y sus formularios (Acceso.dc.html). Valida en
 * el navegador con los mismos esquemas que el servidor; sin JS el formulario igual se envía.
 */
export function TarjetaAcceso(p: PropsTarjetaAcceso) {
  const crear = p.modo === "crear";
  const [estado, enviar] = useActionState<EstadoFormulario, FormData>(crear ? registrar : ingresar, {});
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const [verContrasena, setVerContrasena] = useState(false);
  const [tipo, setTipo] = useState(estado.valores?.tipo === "empresa" ? "empresa" : "particular");
  const formulario = useRef<HTMLFormElement>(null);

  const errores = erroresCliente ?? estado.errores ?? {};
  const errorGeneral = erroresCliente ? msg("revisarCampos") : estado.error;
  const valores = estado.valores ?? {};
  const pwType = verContrasena ? "text" : "password";
  const pwLabel = verContrasena ? "Ocultar contraseña" : "Mostrar contraseña";

  useEffect(() => {
    if (estado.errores || estado.error) enfocarError(formulario.current);
  }, [estado]);

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    // El botón de Google usa su propia acción (formAction) y no valida los campos.
    const boton = (e.nativeEvent as SubmitEvent).submitter;
    if (boton?.dataset.google) return;
    const datos = entrada(new FormData(e.currentTarget));
    const r = crear ? validar(esquemaRegistro, datos) : validar(esquemaIngreso, datos);
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      enfocarError(e.currentTarget);
      return;
    }
    setErroresCliente(null);
  }

  const invalido = (campo: string) => (errores[campo] ? sInvalido : undefined);
  const aria = (campo: string) =>
    errores[campo] ? { "aria-invalid": true as const, "aria-describedby": `e-${campo}` } : {};

  const google = p.google && (
    <>
      <button
        type="submit"
        formAction={ingresarConGoogle}
        formNoValidate
        data-google="1"
        className="btn-l"
        style={sGoogle}
      >
        <IconoGoogle />
        {crear ? "Registrarme con Google" : "Continuar con Google"}
      </button>{" "}
      <div aria-hidden="true" style={sSeparador}>
        <span style={sLinea}></span>o con tu email<span style={sLinea}></span>
      </div>{" "}
    </>
  );

  const campoContrasena = (
    <label style={sLabel}>
      <Etiqueta>Contraseña</Etiqueta>
      <span style={{ position: "relative", display: "block" }}>
        {" "}
        <input
          name="contrasena"
          type={pwType}
          autoComplete={crear ? "new-password" : "current-password"}
          required
          maxLength={72}
          style={{ ...sInputPw, ...invalido("contrasena") }}
          {...aria("contrasena")}
        />{" "}
        <button
          type="button"
          onClick={() => setVerContrasena((x) => !x)}
          aria-label={pwLabel}
          aria-pressed={verContrasena}
          style={{
            position: "absolute",
            right: "2px",
            top: "2px",
            width: "44px",
            height: "44px",
            border: "0",
            background: "transparent",
            color: "var(--vm-slate)",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <IconoOjo />
        </button>{" "}
      </span>{" "}
      {crear && (
        <>
          <span id="a-contrasena" style={sAyuda}>
            Mínimo 8 caracteres, con al menos un número.
          </span>{" "}
        </>
      )}
      <ErrorCampo id="e-contrasena" mensaje={errores.contrasena} />
    </label>
  );

  return (
    <>
      <nav
        aria-label="Acceso"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          padding: "4px",
          borderRadius: "10px",
          background: "var(--vm-mist)",
        }}
      >
        {" "}
        <Link
          href={p.rutaIngresar}
          aria-current={crear ? undefined : "page"}
          style={{ ...css(estiloPestana(!crear)), ...extraPestana }}
        >
          Ingresar
        </Link>{" "}
        <Link
          href={p.rutaCrear}
          aria-current={crear ? "page" : undefined}
          style={{ ...css(estiloPestana(crear)), ...extraPestana }}
        >
          Crear cuenta
        </Link>{" "}
      </nav>{" "}
      <form ref={formulario} action={enviar} onSubmit={alEnviar} noValidate style={sForm}>
        <input type="hidden" name="next" value={p.siguiente} />
        {crear ? (
          <>
            {" "}
            <div
              style={{
                display: "flex",
                gap: "12px",
                padding: "14px 16px",
                borderRadius: "10px",
                background: "var(--vm-warning-bg)",
                color: "var(--vm-ink)",
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--vm-warning)"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ flex: "0 0 auto", marginTop: "1px" }}
              >
                <circle cx="12" cy="12" r="9"></circle>
                <path d="M12 8v5M12 16h.01"></path>
              </svg>{" "}
              <p style={{ fontSize: "14px", lineHeight: "1.5" }}>
                Para publicar necesitás una <strong>cuenta validada</strong>. Es gratis y lleva unos minutos: creás la
                cuenta y la activás desde el link que te mandamos por email.
              </p>{" "}
            </div>{" "}
            <ol
              aria-label="Pasos"
              className="num"
              style={{
                listStyle: "none",
                margin: "0",
                padding: "0",
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
              }}
            >
              <li
                aria-current="step"
                style={{
                  paddingTop: "8px",
                  borderTop: "3px solid var(--vm-deep-teal)",
                  color: "var(--vm-deep-teal)",
                }}
              >
                1 · Tus datos
              </li>{" "}
              <li
                style={{
                  paddingTop: "8px",
                  borderTop: "3px solid var(--vm-on-dark-muted)",
                  color: "var(--vm-slate)",
                }}
              >
                2 · Activar email
              </li>
            </ol>{" "}
            <h2 style={sH2}>Creá tu cuenta</h2>{" "}
          </>
        ) : (
          <>
            {" "}
            <h2 style={sH2}>Ingresá a tu cuenta</h2>{" "}
          </>
        )}
        {p.avisoEnlace && (
          <AlertaAviso titulo="Este link venció o no es válido" texto="Ingresá con tu email y contraseña." />
        )}
        {errorGeneral && <AlertaError titulo={errorGeneral} />}
        {google}
        {crear && (
          <>
            <fieldset style={{ border: "0", margin: "0", padding: "0" }}>
              {" "}
              <legend
                style={{
                  fontSize: "14px",
                  fontWeight: "600",
                  marginBottom: "8px",
                  padding: "0",
                }}
              >
                Vas a publicar como
              </legend>{" "}
              <input type="hidden" name="tipo" value={tipo} />
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "8px",
                }}
              >
                {" "}
                <button
                  type="button"
                  aria-pressed={tipo === "particular"}
                  onClick={() => setTipo("particular")}
                  style={css(estiloTipo(tipo === "particular"))}
                >
                  <strong style={{ display: "block", fontSize: "15px" }}>Particular</strong>
                  <span
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "400",
                      marginTop: "2px",
                    }}
                  >
                    Un auto, un alquiler
                  </span>
                </button>{" "}
                <button
                  type="button"
                  aria-pressed={tipo === "empresa"}
                  onClick={() => setTipo("empresa")}
                  style={css(estiloTipo(tipo === "empresa"))}
                >
                  <strong style={{ display: "block", fontSize: "15px" }}>Empresa</strong>
                  <span
                    style={{
                      display: "block",
                      fontSize: "13px",
                      fontWeight: "400",
                      marginTop: "2px",
                    }}
                  >
                    Inmobiliaria, concesionaria, proveedor
                  </span>
                </button>{" "}
              </div>{" "}
            </fieldset>{" "}
            <label style={sLabel}>
              <Etiqueta>Nombre y apellido</Etiqueta>
              <input
                name="nombre"
                type="text"
                autoComplete="name"
                required
                maxLength={120}
                defaultValue={valores.nombre}
                style={{ ...sInput, ...invalido("nombre") }}
                {...aria("nombre")}
              />{" "}
              <ErrorCampo id="e-nombre" mensaje={errores.nombre} />
            </label>{" "}
            {tipo === "empresa" && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)",
                    gap: "10px",
                  }}
                >
                  <label style={sLabel}>
                    <Etiqueta>Razón social</Etiqueta>
                    <input
                      name="razonSocial"
                      type="text"
                      autoComplete="organization"
                      required
                      maxLength={160}
                      defaultValue={valores.razonSocial}
                      style={{
                        ...sInput,
                        minWidth: "0",
                        ...invalido("razonSocial"),
                      }}
                      {...aria("razonSocial")}
                    />{" "}
                    <ErrorCampo id="e-razonSocial" mensaje={errores.razonSocial} />
                  </label>{" "}
                  <label style={sLabel}>
                    CUIT{" "}
                    <span
                      style={{
                        fontWeight: "400",
                        fontSize: "12px",
                        color: "var(--vm-slate)",
                        marginTop: "-4px",
                      }}
                    >
                      (opcional)
                    </span>{" "}
                    <input
                      name="cuit"
                      type="text"
                      inputMode="numeric"
                      placeholder="30-12345678-9"
                      maxLength={13}
                      defaultValue={valores.cuit}
                      style={{
                        ...sInput,
                        padding: "0 12px",
                        minWidth: "0",
                        ...invalido("cuit"),
                      }}
                      {...aria("cuit")}
                    />{" "}
                    <ErrorCampo id="e-cuit" mensaje={errores.cuit} />
                  </label>{" "}
                </div>
              </>
            )}{" "}
          </>
        )}
        <label style={sLabel}>
          <Etiqueta>Email</Etiqueta>
          <input
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nombre@empresa.com"
            required
            maxLength={254}
            defaultValue={valores.email}
            style={{ ...sInput, ...invalido("email") }}
            {...aria("email")}
          />{" "}
          {crear && (
            <>
              <span style={sAyuda}>Te mandamos un link para activar la cuenta.</span>{" "}
            </>
          )}
          <ErrorCampo id="e-email" mensaje={errores.email} />
        </label>{" "}
        {campoContrasena}{" "}
        {crear ? (
          <>
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "10px",
                fontSize: "14px",
                lineHeight: "1.45",
                cursor: "pointer",
              }}
            >
              <input
                name="aceptaTerminos"
                type="checkbox"
                required
                defaultChecked={valores.aceptaTerminos === "on"}
                style={{
                  width: "20px",
                  height: "20px",
                  margin: "1px 0 0",
                  accentColor: "var(--vm-deep-teal)",
                  flex: "0 0 auto",
                }}
                {...aria("aceptaTerminos")}
              />{" "}
              <span>
                Acepto los{" "}
                <a href={p.rutaTerminos} style={{ color: "var(--vm-teal)", fontWeight: "600" }}>
                  Términos y condiciones
                </a>{" "}
                y la{" "}
                <a href={p.rutaPrivacidad} style={{ color: "var(--vm-teal)", fontWeight: "600" }}>
                  Política de privacidad
                </a>
                .<span className="sr"> (obligatorio)</span>
              </span>{" "}
            </label>{" "}
            <ErrorCampo id="e-aceptaTerminos" mensaje={errores.aceptaTerminos} />
            <button type="submit" className="btn-d" style={sEnviar}>
              Crear cuenta
            </button>{" "}
            <p style={sPie}>
              ¿Ya tenés cuenta?{" "}
              <Link href={p.rutaIngresar} style={sPieEnlace}>
                Ingresá
              </Link>
            </p>{" "}
          </>
        ) : (
          <>
            <Link href={p.rutaRecuperar} className="lnk" style={{ fontSize: "14px", alignSelf: "flex-start" }}>
              ¿Olvidaste tu contraseña?
            </Link>{" "}
            <button type="submit" className="btn-d" style={sEnviar}>
              Ingresar
            </button>{" "}
            <p style={sPie}>
              ¿No tenés cuenta?{" "}
              <Link href={p.rutaCrear} style={sPieEnlace}>
                Creá una gratis
              </Link>
            </p>{" "}
          </>
        )}
      </form>
    </>
  );
}

/** Lleva el foco al primer campo con error, o al aviso general, para teclado y lectores de pantalla. */
function enfocarError(formulario: HTMLFormElement | null) {
  window.requestAnimationFrame(() => {
    const destino =
      formulario?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      formulario?.querySelector<HTMLElement>('[role="alert"]');
    destino?.focus();
  });
}
