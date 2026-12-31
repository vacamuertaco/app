"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { AlertaError, ErrorCampo } from "@vm/ui/diseno";
import {
  LARGO_MAXIMO_CODIGO_AVISO,
  LARGO_MAXIMO_MENSAJE_CONTACTO,
  LARGO_MAXIMO_NOMBRE_CONTACTO,
  MOTIVOS_CONTACTO,
  esquemaContacto,
  validar,
  type ErroresPorCampo,
} from "@vm/validacion";
import { precargarRecaptcha, tokenRecaptcha, type ConfigRecaptcha } from "../_contactos/recaptcha-cliente";
import { enviarContacto, type EstadoContacto } from "./acciones";

const sCampo = { display: "flex", flexDirection: "column", gap: "6px" } as const;
const sTitulo = {
  fontFamily: "var(--vm-font-display)",
  fontWeight: "700",
  letterSpacing: "-0.015em",
  color: "var(--vm-deep-teal)",
  fontSize: "24px",
} as const;

function Obligatorio() {
  return <span className="sr"> (obligatorio)</span>;
}

/**
 * Formulario de Contacto (Contacto.dc.html): mismo marcado y estilos. Valida en el cliente y en el
 * servidor con las mismas reglas; antes de enviar pide el token de reCAPTCHA. «Enviar otra consulta»
 * vuelve al formulario vacío.
 */
export function FormularioContacto({
  estadoInicial = { estado: "inicial" },
  recaptcha = null,
}: {
  estadoInicial?: EstadoContacto;
  recaptcha?: ConfigRecaptcha | null;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoContacto, FormData>(enviarContacto, estadoInicial);
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const [otra, setOtra] = useState(0);
  const [visto, setVisto] = useState<EstadoContacto | null>(null);
  const [verificando, setVerificando] = useState(false);
  const formulario = useRef<HTMLFormElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const enCurso = useRef(false);
  const ocupado = verificando || enviando;

  const enviado = estado.estado === "enviado" && visto !== estado;
  const errores = erroresCliente ?? estado.errores ?? {};
  const valores = estado.valores ?? {};
  const invalido = (c: string) => (errores[c] ? true : undefined);
  const describe = (c: string, extra?: string) =>
    [extra, errores[c] ? `e-${c}` : undefined].filter(Boolean).join(" ") || undefined;

  // El botón desaparece al enviar: el foco va al título de la confirmación.
  useEffect(() => {
    if (enviado) titulo.current?.focus();
  }, [enviado]);

  async function alEnviar(e: FormEvent<HTMLFormElement>) {
    // Se envía a mano, con el token de reCAPTCHA. (`action` queda en el formulario para que, sin JS,
    // los datos no viajen en la URL.)
    e.preventDefault();
    if (enCurso.current || enviando) return;
    const fd = new FormData(e.currentTarget);
    const r = validar(esquemaContacto, Object.fromEntries(fd));
    if (!r.ok) {
      setErroresCliente(r.errores);
      window.requestAnimationFrame(() =>
        formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setErroresCliente(null);
    enCurso.current = true;
    setVerificando(true);
    fd.set("recaptcha", (await tokenRecaptcha(recaptcha, "contacto_sitio")) ?? "");
    startTransition(() => enviar(fd));
    enCurso.current = false;
    setVerificando(false);
  }

  if (enviado) {
    return (
      <>
        <div role="status" style={{ display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
          {" "}
          <span
            aria-hidden="true"
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: "var(--vm-mint)",
              color: "var(--vm-deep-teal)",
              fontSize: "26px",
              fontWeight: "800",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✓
          </span>{" "}
          <h2 ref={titulo} tabIndex={-1} style={{ ...sTitulo, outline: "none" }}>
            Recibimos tu consulta
          </h2>{" "}
          <p style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)" }}>
            Te respondemos por email.
            {estado.codigo && (
              <>
                {" "}
                Guardá este número por si tenés que escribirnos de nuevo:{" "}
                <code style={{ fontFamily: "var(--vm-font-mono)", color: "var(--vm-deep-teal)" }}>{estado.codigo}</code>.
              </>
            )}
          </p>{" "}
          <button
            type="button"
            className="btn-g"
            onClick={() => {
              setVisto(estado);
              setOtra((n) => n + 1);
            }}
            style={{
              height: "48px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 22px",
              borderRadius: "8px",
              border: "1.5px solid var(--vm-deep-teal)",
              background: "var(--vm-on-dark)",
              color: "var(--vm-deep-teal)",
              font: "inherit",
              fontSize: "15px",
              fontWeight: "700",
              textDecoration: "none",
              cursor: "pointer",
            }}
          >
            Enviar otra consulta
          </button>{" "}
        </div>
      </>
    );
  }

  return (
    <>
      <h2 id="h-form" style={sTitulo}>
        Mandanos tu consulta
      </h2>
      <form
        key={otra}
        ref={formulario}
        action={enviar}
        onSubmit={alEnviar}
        onFocus={() => precargarRecaptcha(recaptcha)}
        noValidate
        style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "18px" }}
      >
        {" "}
        {estado.estado === "error" && (
          <>
            <AlertaError
              titulo="No pudimos enviar tu consulta"
              texto={estado.error ?? "Probá de nuevo en unos segundos."}
            />{" "}
          </>
        )}
        <div className="g4" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" }}>
          {" "}
          <label style={sCampo}>
            <span className="lbl">
              Nombre
              <Obligatorio />
            </span>
            <input
              className="fld"
              type="text"
              name="nombre"
              autoComplete="name"
              required
              maxLength={LARGO_MAXIMO_NOMBRE_CONTACTO}
              defaultValue={valores.nombre}
              aria-invalid={invalido("nombre")}
              aria-describedby={describe("nombre")}
            />
            <ErrorCampo id="e-nombre" mensaje={errores.nombre} />
          </label>{" "}
          <label style={sCampo}>
            <span className="lbl">
              Email
              <Obligatorio />
            </span>
            <input
              className="fld"
              type="email"
              name="email"
              autoComplete="email"
              inputMode="email"
              required
              maxLength={254}
              defaultValue={valores.email}
              aria-invalid={invalido("email")}
              aria-describedby={describe("email", "h-mail")}
            />
            <span id="h-mail" className="hint">
              Te respondemos a este email.
            </span>
            <ErrorCampo id="e-email" mensaje={errores.email} />
          </label>{" "}
        </div>{" "}
        <label style={sCampo}>
          <span className="lbl">Motivo</span>
          <select
            className="fld"
            name="motivo"
            defaultValue={valores.motivo ?? MOTIVOS_CONTACTO[0]}
            aria-invalid={invalido("motivo")}
            aria-describedby={describe("motivo")}
          >
            {MOTIVOS_CONTACTO.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
          <ErrorCampo id="e-motivo" mensaje={errores.motivo} />
        </label>{" "}
        <label style={sCampo}>
          <span className="lbl">
            Código del aviso <span style={{ fontWeight: "400", color: "var(--vm-slate)" }}>(opcional)</span>
          </span>
          <input
            className="fld"
            type="text"
            name="codigo"
            maxLength={LARGO_MAXIMO_CODIGO_AVISO}
            placeholder="Ej.: VM-2045"
            defaultValue={valores.codigo}
            aria-invalid={invalido("codigo")}
            aria-describedby={describe("codigo")}
            style={{ fontFamily: "var(--vm-font-mono)" }}
          />
          <ErrorCampo id="e-codigo" mensaje={errores.codigo} />
        </label>{" "}
        <label style={sCampo}>
          <span className="lbl">
            Mensaje
            <Obligatorio />
          </span>
          <textarea
            className="fld"
            name="mensaje"
            required
            maxLength={LARGO_MAXIMO_MENSAJE_CONTACTO}
            defaultValue={valores.mensaje}
            aria-invalid={invalido("mensaje")}
            aria-describedby={describe("mensaje")}
          ></textarea>
          <ErrorCampo id="e-mensaje" mensaje={errores.mensaje} />
        </label>{" "}
        <button
          type="submit"
          className="btn-y"
          disabled={ocupado}
          aria-busy={ocupado}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            border: "0",
            borderRadius: "8px",
            background: "var(--vm-yellow)",
            color: "var(--vm-ink)",
            font: "inherit",
            fontSize: "15px",
            fontWeight: "700",
            textDecoration: "none",
            cursor: "pointer",
            alignSelf: "flex-start",
            height: "52px",
            padding: "0 28px",
          }}
        >
          {ocupado ? "Enviando…" : "Enviar consulta"}
        </button>{" "}
      </form>
    </>
  );
}
