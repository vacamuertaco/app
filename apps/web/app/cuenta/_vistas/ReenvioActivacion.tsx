"use client";

import { useActionState, useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertaError, ErrorCampo, estiloReintentar } from "@vm/ui/diseno";
import { esquemaReenvio, validar, type ErroresPorCampo } from "@vm/validacion";
import { reenviarActivacion } from "../acciones";
import type { EstadoEnvio } from "../tipos";
import { useCuentaRegresiva } from "./useCuentaRegresiva";

const INTERVALO_CONSULTA_MS = 5000;

/** Consulta cada 5 s si la cuenta ya se activó (desde este u otro dispositivo) y pasa a «Cuenta activa». */
export function ConsultaActivacion() {
  const router = useRouter();
  useEffect(() => {
    let activo = true;
    const consultar = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/v1/cuenta/activacion", {
          cache: "no-store",
        });
        const d = (await r.json()) as { activada?: boolean };
        if (activo && d.activada) router.replace("/cuenta/activada");
      } catch {
        // Sin conexión: se reintenta en la próxima vuelta.
      }
    };
    const id = window.setInterval(consultar, INTERVALO_CONSULTA_MS);
    return () => {
      activo = false;
      window.clearInterval(id);
    };
  }, [router]);
  return null;
}

const sEnlaceBoton: CSSProperties = {
  minHeight: "44px",
  padding: "0",
  border: "0",
  background: "none",
  font: "inherit",
  fontWeight: "700",
  color: "var(--vm-teal)",
  textDecoration: "underline",
  cursor: "pointer",
};

/** «¿No te llegó? Reenviar el email» del paso «Activá tu cuenta desde tu email». */
export function ReenvioActivacion({
  email,
  estadoInicial = { estado: "inicial" },
}: {
  email: string | null;
  estadoInicial?: EstadoEnvio;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoEnvio, FormData>(reenviarActivacion, estadoInicial);
  const secs = useCuentaRegresiva(estado.estado === "enviado" ? estado.espera : 0, estado);
  const fallo = estado.estado === "error";
  return (
    <form
      action={enviar}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "8px 16px",
        fontSize: "14px",
        color: "var(--vm-slate)",
      }}
    >
      {" "}
      <input type="hidden" name="email" value={email ?? ""} />
      <span>¿No te llegó?</span>{" "}
      {secs === 0 && (
        <>
          <button type="submit" disabled={enviando} aria-busy={enviando} style={sEnlaceBoton}>
            Reenviar el email
          </button>
        </>
      )}{" "}
      {secs > 0 && (
        <>
          <span
            className="num"
            role="status"
            style={{
              minHeight: "44px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontWeight: "600",
              color: "var(--vm-deep-teal)",
            }}
          >
            {/* El número va en su propio nodo, como en el diseño (el gap del contenedor lo separa). */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12l4 4 10-10"></path>
            </svg>
            Reenviado. Podés pedirlo de nuevo en <span>{secs}</span> s.
          </span>
        </>
      )}{" "}
      {fallo && (
        <div style={{ flex: "1 1 100%" }}>
          <AlertaError
            titulo="No pudimos reenviar el email"
            texto={estado.error ?? "Probá de nuevo en unos segundos."}
          />
        </div>
      )}
    </form>
  );
}

const sBotonGrande: CSSProperties = {
  minHeight: "48px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "0 22px",
  border: "0",
  borderRadius: "8px",
  background: "var(--vm-yellow)",
  color: "var(--vm-ink)",
  font: "inherit",
  fontWeight: "700",
  textDecoration: "none",
  cursor: "pointer",
  height: "52px",
  fontSize: "16px",
};

/**
 * Pedir otro link (paso «El link de activación venció»): error con Reintentar, botón con la espera
 * de 60 s y el aviso «Te mandamos un link nuevo». Si no conocemos el email (otro navegador), se pide.
 */
export function ReenvioVencido({
  email,
  estadoInicial = { estado: "inicial" },
}: {
  email: string | null;
  estadoInicial?: EstadoEnvio;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoEnvio, FormData>(reenviarActivacion, estadoInicial);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const secs = useCuentaRegresiva(estado.estado === "enviado" ? estado.espera : 0, estado);
  const formulario = useRef<HTMLFormElement>(null);
  const errores = erroresCliente ?? estado.errores ?? {};
  const cooling = secs > 0;

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const r = validar(esquemaReenvio, {
      email: new FormData(e.currentTarget).get("email"),
    });
    if (!r.ok) {
      e.preventDefault();
      setErroresCliente(r.errores);
      window.requestAnimationFrame(() =>
        formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setErroresCliente(null);
  }

  return (
    <form ref={formulario} action={enviar} onSubmit={alEnviar} noValidate style={{ display: "contents" }}>
      {email ? (
        <input type="hidden" name="email" value={email} />
      ) : (
        <label style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <span className="lbl">
            Tu email{" "}
            <span className="req" aria-hidden="true">
              *
            </span>
            <span className="sr"> (obligatorio)</span>
          </span>
          <input
            className="fld"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            required
            defaultValue={estado.email}
            placeholder="tu@email.com"
            aria-invalid={errores.email ? true : undefined}
            aria-describedby={errores.email ? "e-email" : undefined}
          />
          <ErrorCampo id="e-email" mensaje={errores.email} />
        </label>
      )}
      {estado.estado === "error" && (
        <>
          <AlertaError
            titulo="No pudimos reenviar el email"
            texto={estado.error ?? "Probá de nuevo en unos segundos."}
            accion={
              <button type="submit" style={estiloReintentar}>
                Reintentar
              </button>
            }
          />{" "}
        </>
      )}
      <button
        type="submit"
        disabled={cooling || enviando}
        aria-busy={enviando}
        aria-describedby="cool"
        style={{ ...sBotonGrande, opacity: cooling ? ".55" : "1" }}
      >
        {cooling ? `Reenviar email (${secs} s)` : "Reenviar email"}
      </button>{" "}
      {cooling && (
        <>
          <p
            id="cool"
            role="status"
            className="num"
            style={{
              fontSize: "14px",
              fontWeight: "600",
              color: "var(--vm-deep-teal)",
            }}
          >
            Te mandamos un link nuevo. Podés pedir otro en {secs} s.
          </p>
        </>
      )}
    </form>
  );
}
