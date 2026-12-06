"use client";

import Link from "next/link";
import { Fragment, useActionState, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ErrorCampo, css } from "@vm/ui/diseno";
import { esquemaNuevaContrasena, esquemaRecuperar, validar } from "@vm/validacion";
import { guardarNuevaContrasena, recuperar } from "../acciones";
import type { EstadoEnvio, EstadoNuevaContrasena } from "../tipos";
import { useCuentaRegresiva } from "./useCuentaRegresiva";

/**
 * Recuperar la contraseña: pedir el link, «Revisá tu email», contraseña nueva, link vencido y éxito.
 * Portado de docs/design/vacamuerta-diseno/pantallas/RecuperarContrasena.dc.html con
 * scripts/diseno/dc2jsx.py (mismo DOM y estilos). El objeto `v` replica el renderVals() del
 * prototipo, pero con las acciones reales del servidor (misma respuesta exista o no la cuenta).
 */
export interface PropsRecuperar {
  vista: "pedir" | "nueva" | "vencido";
  /** Vista «nueva»: email de la cuenta que está recuperando. */
  emailCuenta?: string;
  urlGmail: string;
  mailtoAyuda: string;
  /** Estados iniciales (solo para mostrar estados en pruebas). */
  estadoPedir?: EstadoEnvio;
  estadoNueva?: EstadoNuevaContrasena;
}

const REGEX_GMAIL = /@(gmail|googlemail)\.com$/i;

function rule(ok: boolean, tried: boolean, label: string) {
  const bad = tried && !ok;
  return {
    label,
    mark: ok ? "✓" : bad ? "!" : "•",
    sr: ok ? " (cumplido)" : " (pendiente)",
    style: `display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: ${ok ? "var(--vm-deep-teal)" : bad ? "var(--vm-danger)" : "var(--vm-slate)"};`,
    dot: `flex: 0 0 22px; height: 22px; border-radius: 50%; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; ${ok ? "background: var(--vm-mint); color: var(--vm-deep-teal);" : bad ? "background: var(--vm-danger-bg); color: var(--vm-danger);" : "background: var(--vm-mist); color: var(--vm-slate);"}`,
  };
}

export function RecuperarContrasena(p: PropsRecuperar) {
  const router = useRouter();
  const [pedido, enviarPedido, enviandoPedido] = useActionState<EstadoEnvio, FormData>(
    recuperar,
    p.estadoPedir ?? { estado: "inicial" },
  );
  const [reenvio, enviarReenvio, reenviando] = useActionState<EstadoEnvio, FormData>(recuperar, { estado: "inicial" });
  const [nueva, enviarNueva, guardando] = useActionState<EstadoNuevaContrasena, FormData>(
    guardarNuevaContrasena,
    p.estadoNueva ?? { estado: "inicial" },
  );
  const [email, setEmail] = useState(p.estadoPedir?.email ?? "");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(Boolean(p.estadoPedir?.errores || p.estadoNueva?.errores));
  // «Usar otro email» vuelve a pedir sin perder el estado de la acción: se recuerda cuál se descartó.
  const [descartado, setDescartado] = useState<EstadoEnvio | null>(null);
  const secs = useCuentaRegresiva(reenvio.estado === "enviado" ? reenvio.espera : 0, reenvio);

  const vigente = pedido !== descartado;
  const step =
    p.vista === "pedir"
      ? pedido.estado === "enviado" && vigente
        ? "enviado"
        : "pedir"
      : p.vista === "vencido" || nueva.estado === "vencido"
        ? "vencido"
        : nueva.estado === "exito"
          ? "exito"
          : "nueva";

  const okEmail = validar(esquemaRecuperar, { email }).ok;
  const errEmailServidor = vigente ? pedido.errores?.email : undefined;
  const r1 = pw.length >= 8;
  const r2 = /\d/.test(pw);
  const r3 = /\p{L}/u.test(pw);
  const same = pw.length > 0 && pw === pw2;
  const errPwServidor = nueva.errores?.contrasena;
  const errPw2Servidor = nueva.errores?.repetir;
  const emailEnviado = pedido.email ?? email;
  const isPedir = step === "pedir";

  const v = {
    isPedir,
    isEnviado: step === "enviado",
    isNueva: step === "nueva",
    isVencido: step === "vencido",
    isExito: step === "exito",
    email,
    emailEnviado,
    emailCuenta: p.emailCuenta ?? "",
    onEmail: (e: { target: { value: string } }) => setEmail(e.target.value),
    eEmail: (tried && !okEmail) || Boolean(errEmailServidor),
    aEmail: (tried && !okEmail) || Boolean(errEmailServidor),
    eEmailMsg:
      errEmailServidor ??
      (email ? "Revisá el email: parece incompleto. Ejemplo: nombre@gmail.com" : "Escribí el email de tu cuenta."),
    srvErr: isPedir ? pedido.estado === "error" && vigente : nueva.estado === "error",
    busy: isPedir ? enviandoPedido : guardando,
    sendLabel: enviandoPedido ? "Enviando…" : "Enviar link",
    send: (e: FormEvent<HTMLFormElement>) => {
      if (!okEmail) {
        e.preventDefault();
        setTried(true);
        return;
      }
      setTried(false);
      setDescartado(null);
    },
    gmail: REGEX_GMAIL.test(emailEnviado),
    canResend: secs === 0,
    cooling: secs > 0,
    secs,
    reenviando,
    toPedir: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      setDescartado(pedido);
      setTried(false);
    },
    irAPedir: () => router.push("/cuenta/recuperar"),
    pwType: show ? "text" : "password",
    showLabel: show ? "Ocultar contraseña" : "Mostrar contraseña",
    showPressed: show,
    toggleShow: () => setShow((x) => !x),
    pw,
    pw2,
    onPw: (e: { target: { value: string } }) => setPw(e.target.value),
    onPw2: (e: { target: { value: string } }) => setPw2(e.target.value),
    rules: [
      rule(r1, tried, "Al menos 8 caracteres"),
      rule(r2, tried, "Al menos un número"),
      rule(r3, tried, "Al menos una letra"),
    ],
    aPw: (tried && !(r1 && r2 && r3)) || Boolean(errPwServidor),
    errPwServidor,
    ePw2: (tried && !same) || Boolean(errPw2Servidor),
    aPw2: (tried && !same) || Boolean(errPw2Servidor),
    pwBad: (tried && !(r1 && r2 && r3 && same)) || Boolean(nueva.errores),
    saveLabel: guardando ? "Guardando…" : "Guardar contraseña",
    save: (e: FormEvent<HTMLFormElement>) => {
      if (!validar(esquemaNuevaContrasena, { contrasena: pw, repetir: pw2 }).ok) {
        e.preventDefault();
        setTried(true);
      }
    },
  };

  return (
    <>
      <div
        className="vm"
        data-fondo="niebla"
        style={{
          width: "100%",
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          fontFamily: "var(--vm-font-body)",
          color: "var(--vm-ink)",
          background: "var(--vm-mist)",
        }}
      >
        {" "}
        <header style={{ background: "var(--vm-deep-teal)" }}>
          {" "}
          <div
            style={{
              maxWidth: "1268px",
              margin: "0 auto",
              padding: "0 24px",
              height: "64px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
            }}
            className="vm-sb vm-w1268"
          >
            {" "}
            <Link
              href="/"
              className="logo"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "24px",
                letterSpacing: "-0.02em",
                color: "var(--vm-on-dark)",
                textDecoration: "none",
              }}
            >
              vacamuerta<span style={{ color: "var(--vm-yellow)" }}>.co</span>
            </Link>{" "}
            <Link href="/" className="navl" style={{ fontSize: "15px", fontWeight: "600" }}>
              Volver al sitio
            </Link>{" "}
          </div>{" "}
        </header>{" "}
        <main
          className="amain"
          style={{
            flex: "1 1 auto",
            padding: "48px 20px 64px",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          {" "}
          <div
            style={{
              width: "100%",
              maxWidth: "520px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {" "}
            {v.isPedir && (
              <>
                <section
                  style={{
                    background: "var(--vm-on-dark)",
                    border: "1px solid var(--vm-on-dark-muted)",
                    borderRadius: "16px",
                    boxShadow: "0 10px 40px rgba(4,47,52,.10)",
                    padding: "32px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                  }}
                  aria-labelledby="t-pedir"
                >
                  {" "}
                  <span
                    aria-hidden="true"
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      background: "var(--vm-mist)",
                      color: "var(--vm-deep-teal)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="8" cy="15" r="4"></circle>
                      <path d="M11 12l9-9M16 7l3 3"></path>
                    </svg>
                  </span>
                  <div>
                    <h1
                      id="t-pedir"
                      className="h1"
                      style={{
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "30px",
                        lineHeight: "1.15",
                        letterSpacing: "-0.015em",
                        margin: "0",
                      }}
                    >
                      Recuperá tu contraseña
                    </h1>
                    <p
                      style={{
                        fontSize: "16px",
                        lineHeight: "1.6",
                        margin: "0",
                        marginTop: "8px",
                        color: "var(--vm-slate)",
                      }}
                    >
                      Escribí el email de tu cuenta y te mandamos un link para crear una contraseña nueva.
                    </p>
                  </div>{" "}
                  {v.srvErr && (
                    <>
                      <div
                        role="alert"
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "10px 14px",
                          padding: "14px 16px",
                          borderRadius: "12px",
                          border: "1px solid var(--vm-danger-border)",
                          background: "var(--vm-danger-soft)",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            color: "var(--vm-danger)",
                            display: "inline-flex",
                          }}
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <circle cx="12" cy="12" r="9"></circle>
                            <path d="M12 7v6M12 16.5v.5"></path>
                          </svg>
                        </span>{" "}
                        <div style={{ flex: "1 1 220px", minWidth: "0" }}>
                          <p
                            style={{
                              fontSize: "15px",
                              fontWeight: "700",
                              color: "var(--vm-ink)",
                            }}
                          >
                            No pudimos enviar el link
                          </p>
                          <p
                            style={{
                              fontSize: "14px",
                              lineHeight: "1.5",
                              color: "var(--vm-slate)",
                              marginTop: "2px",
                            }}
                          >
                            Puede ser un problema de conexión. Probá de nuevo en unos segundos.
                          </p>
                        </div>{" "}
                        <button
                          type="submit"
                          form="f-pedir"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            padding: "0 22px",
                            borderRadius: "8px",
                            border: "1.5px solid var(--vm-deep-teal)",
                            background: "var(--vm-on-dark)",
                            font: "inherit",
                            fontSize: "15px",
                            fontWeight: "700",
                            textDecoration: "none",
                            cursor: "pointer",
                            minHeight: "44px",
                            borderColor: "var(--vm-danger)",
                            color: "var(--vm-danger)",
                          }}
                        >
                          Reintentar
                        </button>{" "}
                      </div>
                    </>
                  )}{" "}
                  <form
                    id="f-pedir"
                    action={enviarPedido}
                    onSubmit={v.send}
                    noValidate
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    {" "}
                    <label
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      <span className="lbl">
                        Email{" "}
                        <span className="req" aria-hidden="true">
                          *
                        </span>
                        <span className="sr"> (obligatorio)</span>
                      </span>
                      <input
                        className="fld"
                        name="email"
                        maxLength={254}
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        value={v.email}
                        onChange={v.onEmail}
                        aria-invalid={v.aEmail}
                        aria-describedby="e-email"
                        placeholder="tu@email.com"
                        required
                      />
                      {v.eEmail && (
                        <>
                          <p id="e-email" className="ferr">
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="9"></circle>
                              <path d="M12 7v6M12 16.5v.5"></path>
                            </svg>
                            <span>{v.eEmailMsg}</span>
                          </p>
                        </>
                      )}
                    </label>{" "}
                    <button
                      type="submit"
                      aria-busy={v.busy}
                      style={{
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
                      }}
                    >
                      {v.sendLabel}
                    </button>{" "}
                  </form>{" "}
                  <p
                    style={{
                      fontSize: "14px",
                      color: "var(--vm-slate)",
                      margin: "0",
                    }}
                  >
                    ¿Te acordaste?{" "}
                    <a className="lnk" href="/cuenta/ingresar">
                      Ingresar
                    </a>{" "}
                    · ¿Entrás con Google? Recuperá el acceso desde tu cuenta de Google.
                  </p>{" "}
                </section>
              </>
            )}{" "}
            {v.isEnviado && (
              <>
                <section
                  role="status"
                  style={{
                    background: "var(--vm-on-dark)",
                    border: "1px solid var(--vm-on-dark-muted)",
                    borderRadius: "16px",
                    boxShadow: "0 10px 40px rgba(4,47,52,.10)",
                    padding: "32px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                  }}
                  aria-labelledby="t-env"
                >
                  {" "}
                  <span
                    aria-hidden="true"
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      background: "var(--vm-mint)",
                      color: "var(--vm-deep-teal)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                      <path d="M3 7l9 6 9-6"></path>
                    </svg>
                  </span>
                  <div>
                    <h1
                      id="t-env"
                      className="h1"
                      style={{
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "30px",
                        lineHeight: "1.15",
                        letterSpacing: "-0.015em",
                        margin: "0",
                      }}
                    >
                      Revisá tu email
                    </h1>
                    <p
                      style={{
                        fontSize: "16px",
                        lineHeight: "1.6",
                        margin: "0",
                        marginTop: "8px",
                      }}
                    >
                      Si <strong style={{ overflowWrap: "anywhere" }}>{v.emailEnviado}</strong> tiene una cuenta en
                      vacamuerta.co, te enviamos un link para crear una contraseña nueva. El link vence en 1 hora.
                    </p>
                  </div>{" "}
                  {v.gmail && (
                    <>
                      <a
                        href={p.urlGmail}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          minHeight: "48px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          padding: "0 22px",
                          border: "0",
                          borderRadius: "8px",
                          background: "var(--vm-deep-teal)",
                          color: "var(--vm-on-dark)",
                          font: "inherit",
                          fontSize: "15px",
                          fontWeight: "700",
                          textDecoration: "none",
                          cursor: "pointer",
                          height: "52px",
                        }}
                      >
                        Abrir Gmail
                      </a>{" "}
                    </>
                  )}
                  <form
                    action={enviarReenvio}
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: "4px 12px",
                      fontSize: "14px",
                      color: "var(--vm-slate)",
                    }}
                  >
                    <input type="hidden" name="email" value={v.emailEnviado} />
                    <span>¿No te llegó?</span>
                    {v.canResend && (
                      <>
                        <button type="submit" className="linkbtn" disabled={v.reenviando} aria-busy={v.reenviando}>
                          Reenviar el link
                        </button>
                      </>
                    )}
                    {v.cooling && (
                      <>
                        <span
                          className="num"
                          role="status"
                          style={{
                            minHeight: "44px",
                            display: "inline-flex",
                            alignItems: "center",
                            fontWeight: "600",
                            color: "var(--vm-deep-teal)",
                          }}
                        >
                          Reenviado. Podés pedirlo de nuevo en {v.secs} s.
                        </span>
                      </>
                    )}
                    <a
                      className="linkbtn"
                      href="/cuenta/recuperar"
                      onClick={v.toPedir}
                      style={{ display: "inline-flex", alignItems: "center" }}
                    >
                      Usar otro email
                    </a>
                  </form>{" "}
                  <ul
                    style={{
                      margin: "0",
                      padding: "14px 16px 14px 34px",
                      borderRadius: "10px",
                      background: "var(--vm-surface-alt)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                      fontSize: "14px",
                      lineHeight: "1.5",
                    }}
                  >
                    <li>
                      Buscá en Spam o en Promociones. Llega desde <strong>no-responder@vacamuerta.co</strong>.
                    </li>
                    <li>Puede tardar hasta 5 minutos.</li>
                    <li>Por seguridad, no te decimos si el email tiene cuenta.</li>
                  </ul>{" "}
                </section>
              </>
            )}{" "}
            {v.isNueva && (
              <>
                <section
                  style={{
                    background: "var(--vm-on-dark)",
                    border: "1px solid var(--vm-on-dark-muted)",
                    borderRadius: "16px",
                    boxShadow: "0 10px 40px rgba(4,47,52,.10)",
                    padding: "32px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                  }}
                  aria-labelledby="t-nueva"
                >
                  {" "}
                  <div>
                    <h1
                      id="t-nueva"
                      className="h1"
                      style={{
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "30px",
                        lineHeight: "1.15",
                        letterSpacing: "-0.015em",
                        margin: "0",
                      }}
                    >
                      Creá una contraseña nueva
                    </h1>
                    <p
                      style={{
                        fontSize: "16px",
                        lineHeight: "1.6",
                        margin: "0",
                        marginTop: "8px",
                        color: "var(--vm-slate)",
                      }}
                    >
                      Para la cuenta <strong style={{ color: "var(--vm-ink)" }}>{v.emailCuenta}</strong>.
                    </p>
                  </div>{" "}
                  {v.srvErr && (
                    <>
                      <div
                        role="alert"
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          gap: "10px 14px",
                          padding: "14px 16px",
                          borderRadius: "12px",
                          border: "1px solid var(--vm-danger-border)",
                          background: "var(--vm-danger-soft)",
                        }}
                      >
                        {" "}
                        <span
                          style={{
                            color: "var(--vm-danger)",
                            display: "inline-flex",
                          }}
                        >
                          <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <circle cx="12" cy="12" r="9"></circle>
                            <path d="M12 7v6M12 16.5v.5"></path>
                          </svg>
                        </span>{" "}
                        <div style={{ flex: "1 1 220px", minWidth: "0" }}>
                          <p
                            style={{
                              fontSize: "15px",
                              fontWeight: "700",
                              color: "var(--vm-ink)",
                            }}
                          >
                            No pudimos guardar la contraseña
                          </p>
                          <p
                            style={{
                              fontSize: "14px",
                              lineHeight: "1.5",
                              color: "var(--vm-slate)",
                              marginTop: "2px",
                            }}
                          >
                            Tu link sigue vigente. Probá de nuevo en unos segundos.
                          </p>
                        </div>{" "}
                        <button
                          type="submit"
                          form="f-nueva"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            padding: "0 22px",
                            borderRadius: "8px",
                            border: "1.5px solid var(--vm-deep-teal)",
                            background: "var(--vm-on-dark)",
                            font: "inherit",
                            fontSize: "15px",
                            fontWeight: "700",
                            textDecoration: "none",
                            cursor: "pointer",
                            minHeight: "44px",
                            borderColor: "var(--vm-danger)",
                            color: "var(--vm-danger)",
                          }}
                        >
                          Reintentar
                        </button>{" "}
                      </div>
                    </>
                  )}{" "}
                  {v.pwBad && (
                    <>
                      <p
                        role="alert"
                        style={{
                          margin: "0",
                          padding: "12px 14px",
                          borderRadius: "10px",
                          background: "var(--vm-danger-soft)",
                          border: "1px solid var(--vm-danger-border)",
                          fontSize: "14px",
                          fontWeight: "600",
                          color: "var(--vm-danger)",
                        }}
                      >
                        Revisá los campos marcados.
                      </p>
                    </>
                  )}{" "}
                  <form
                    id="f-nueva"
                    action={enviarNueva}
                    onSubmit={v.save}
                    noValidate
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    {" "}
                    <label
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      <span className="lbl">
                        Contraseña nueva{" "}
                        <span className="req" aria-hidden="true">
                          *
                        </span>
                        <span className="sr"> (obligatorio)</span>
                      </span>
                      <span style={{ position: "relative", display: "block" }}>
                        <input
                          className="fld"
                          name="contrasena"
                          maxLength={72}
                          required
                          type={v.pwType}
                          autoComplete="new-password"
                          value={v.pw}
                          onChange={v.onPw}
                          aria-invalid={v.aPw}
                          aria-describedby={v.errPwServidor ? "reglas e-pw" : "reglas"}
                          style={{ paddingRight: "52px" }}
                        />
                        <button
                          type="button"
                          onClick={v.toggleShow}
                          aria-label={v.showLabel}
                          aria-pressed={v.showPressed}
                          style={{
                            position: "absolute",
                            right: "2px",
                            top: "2px",
                            width: "44px",
                            height: "44px",
                            border: "0",
                            background: "none",
                            color: "var(--vm-teal)",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                          }}
                        >
                          <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                          </svg>
                        </button>
                      </span>
                    </label>{" "}
                    <ul
                      id="reglas"
                      aria-label="Requisitos de la contraseña"
                      style={{
                        listStyle: "none",
                        margin: "-4px 0 0",
                        padding: "0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      {(v.rules ?? []).map((r, i) => (
                        <Fragment key={i}>
                          <li style={css(r.style)}>
                            <span aria-hidden="true" style={css(r.dot)}>
                              {r.mark}
                            </span>
                            {r.label}
                            <span className="sr">{r.sr}</span>
                          </li>
                        </Fragment>
                      ))}
                    </ul>{" "}
                    <ErrorCampo id="e-pw" mensaje={v.errPwServidor} />
                    <label
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px",
                      }}
                    >
                      <span className="lbl">
                        Repetí la contraseña{" "}
                        <span className="req" aria-hidden="true">
                          *
                        </span>
                        <span className="sr"> (obligatorio)</span>
                      </span>
                      <input
                        className="fld"
                        name="repetir"
                        maxLength={72}
                        required
                        type={v.pwType}
                        autoComplete="new-password"
                        value={v.pw2}
                        onChange={v.onPw2}
                        aria-invalid={v.aPw2}
                        aria-describedby="e-pw2"
                      />
                      {v.ePw2 && (
                        <>
                          <p id="e-pw2" className="ferr">
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.9"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="9"></circle>
                              <path d="M12 7v6M12 16.5v.5"></path>
                            </svg>
                            <span>{errPw2Servidor ?? "Las contraseñas no coinciden."}</span>
                          </p>
                        </>
                      )}
                    </label>{" "}
                    <button
                      type="submit"
                      aria-busy={v.busy}
                      style={{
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
                      }}
                    >
                      {v.saveLabel}
                    </button>{" "}
                  </form>{" "}
                </section>
              </>
            )}{" "}
            {v.isVencido && (
              <>
                <section
                  style={{
                    background: "var(--vm-on-dark)",
                    border: "1px solid var(--vm-on-dark-muted)",
                    borderRadius: "16px",
                    boxShadow: "0 10px 40px rgba(4,47,52,.10)",
                    padding: "32px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                  }}
                  aria-labelledby="t-venc"
                >
                  {" "}
                  <span
                    aria-hidden="true"
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      background: "var(--vm-warning-bg)",
                      color: "var(--vm-warning)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="9"></circle>
                      <path d="M12 7v5l3 2"></path>
                    </svg>
                  </span>
                  <div>
                    <h1
                      id="t-venc"
                      className="h1"
                      style={{
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "30px",
                        lineHeight: "1.15",
                        letterSpacing: "-0.015em",
                        margin: "0",
                      }}
                    >
                      Este link venció o no es válido
                    </h1>
                    <p
                      style={{
                        fontSize: "16px",
                        lineHeight: "1.6",
                        margin: "0",
                        marginTop: "8px",
                      }}
                    >
                      Los links para cambiar la contraseña duran 1 hora y sirven una sola vez. Pedí uno nuevo y usalo
                      apenas te llegue.
                    </p>
                  </div>{" "}
                  <button
                    type="button"
                    onClick={v.irAPedir}
                    style={{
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
                    }}
                  >
                    Pedir otro link
                  </button>{" "}
                  <a className="lnk" href="/cuenta/ingresar" style={{ fontSize: "14px", alignSelf: "flex-start" }}>
                    Volver a Ingresar
                  </a>{" "}
                </section>
              </>
            )}{" "}
            {v.isExito && (
              <>
                <section
                  role="status"
                  style={{
                    background: "var(--vm-on-dark)",
                    border: "1px solid var(--vm-on-dark-muted)",
                    borderRadius: "16px",
                    boxShadow: "0 10px 40px rgba(4,47,52,.10)",
                    padding: "32px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                  }}
                  aria-labelledby="t-ok"
                >
                  {" "}
                  <span
                    aria-hidden="true"
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      background: "var(--vm-mint)",
                      color: "var(--vm-deep-teal)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="30"
                      height="30"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7.5"></path>
                    </svg>
                  </span>
                  <div>
                    <h1
                      id="t-ok"
                      className="h1"
                      style={{
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "30px",
                        lineHeight: "1.15",
                        letterSpacing: "-0.015em",
                        margin: "0",
                      }}
                    >
                      Listo, cambiaste tu contraseña
                    </h1>
                    <p
                      style={{
                        fontSize: "16px",
                        lineHeight: "1.6",
                        margin: "0",
                        marginTop: "8px",
                      }}
                    >
                      Ya podés ingresar con la contraseña nueva. Por seguridad, cerramos la sesión en tus otros
                      dispositivos.
                    </p>
                  </div>{" "}
                  <Link
                    href="/cuenta/ingresar"
                    style={{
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
                    }}
                  >
                    Ingresar
                  </Link>{" "}
                </section>
              </>
            )}{" "}
            <p
              style={{
                textAlign: "center",
                fontSize: "14px",
                color: "var(--vm-slate)",
                margin: "0",
              }}
            >
              ¿Necesitás ayuda?{" "}
              <a href={p.mailtoAyuda} className="lnk">
                Escribinos
              </a>
            </p>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
