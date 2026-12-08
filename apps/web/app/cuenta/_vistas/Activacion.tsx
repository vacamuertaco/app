import Link from "next/link";
import { Fragment } from "react";
import { css } from "@vm/ui/diseno";
import type { EstadoEnvio } from "../tipos";
import { ConsultaActivacion, ReenvioActivacion, ReenvioVencido } from "./ReenvioActivacion";

/**
 * Activación de la cuenta: «Activá tu cuenta desde tu email», «El link de activación venció» y
 * «Cuenta activa». Portado de docs/design/vacamuerta-diseno/pantallas/Activacion.dc.html con
 * scripts/diseno/dc2jsx.py (mismo DOM y estilos); las partes interactivas están en
 * ReenvioActivacion.tsx (cliente). Desvíos documentados en el PR.
 */
export interface PropsActivacion {
  paso: "email" | "vencido" | "listo";
  /** Email de la activación pendiente (cookie firmada vm_pend); null si no lo conocemos. */
  email: string | null;
  /** Consultar periódicamente si ya se activó (conocemos el id del usuario). */
  consultar?: boolean;
  /** Paso «listo»: datos de la sesión, si este navegador la tiene. */
  sesion?: { nombre: string; nombreCompleto: string; iniciales: string } | null;
  urlGmail: string | null;
  mailtoAyuda: string;
  /** Estado inicial del reenvío (solo para mostrar estados en pruebas). */
  estadoReenvio?: EstadoEnvio;
}

function pasos(listo: boolean) {
  const defs = [
    { label: "Tus datos", done: true, cur: false },
    { label: "Activar email", done: listo, cur: !listo },
  ];
  return defs.map((d) => {
    const col = d.cur ? "var(--vm-yellow)" : d.done ? "var(--vm-deep-teal)" : "var(--vm-on-dark-muted)";
    return {
      label: d.label,
      current: d.cur ? ("step" as const) : undefined,
      mark: d.done ? "✓" : "2",
      style: `display: flex; align-items: center; gap: 8px; padding-top: 10px; border-top: 4px solid ${col}; font-size: 14px; font-weight: 700; color: var(--vm-deep-teal);`,
      dot: `width: 22px; height: 22px; border-radius: 50%; font-size: 12px; display: inline-flex; align-items: center; justify-content: center; ${d.done ? "background: var(--vm-mint); color: var(--vm-deep-teal);" : "background: var(--vm-yellow); color: var(--vm-ink);"}`,
    };
  });
}

export function Activacion(p: PropsActivacion) {
  const isDone = p.paso === "listo";
  const conSesion = isDone && Boolean(p.sesion);
  const v = {
    steps: pasos(isDone),
    stepOf: isDone ? "Cuenta creada" : "Paso 2 de 2",
    isEmail: p.paso === "email",
    isVencido: p.paso === "vencido",
    isDone,
    // Sin sesión (p. ej. se activó desde otro dispositivo) se muestra la cabecera sin sesión.
    notDone: !conSesion,
    conSesion,
  };
  return (
    <>
      <div
        className="vm p-cuenta"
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
        {/* ENCABEZADO: SIN SESIÓN (pasos 1 y 2) */}{" "}
        {v.notDone && (
          <>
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
                  vacamuerta
                  <span style={{ color: "var(--vm-yellow)" }}>.co</span>
                </Link>{" "}
                <Link href="/" className="navl" style={{ fontSize: "15px", fontWeight: "600" }}>
                  Volver al sitio
                </Link>{" "}
              </div>{" "}
            </header>
          </>
        )}{" "}
        {/* ENCABEZADO: CON SESIÓN (paso 3) */}{" "}
        {v.conSesion && p.sesion && (
          <>
            <header
              style={{
                background: "var(--vm-deep-teal)",
                borderBottom: "1px solid rgba(255,255,255,.08)",
              }}
            >
              {" "}
              <div
                style={{
                  maxWidth: "1268px",
                  margin: "0 auto",
                  padding: "0 24px",
                  height: "72px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "24px",
                }}
                className="vm-sb vm-w1268"
              >
                {" "}
                <div style={{ display: "flex", alignItems: "center", gap: "48px" }}>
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
                    vacamuerta
                    <span style={{ color: "var(--vm-yellow)" }}>.co</span>
                  </Link>{" "}
                  <nav
                    aria-label="Categorías"
                    className="nav-links"
                    style={{
                      display: "flex",
                      gap: "28px",
                      fontSize: "15px",
                      fontWeight: "500",
                    }}
                  >
                    {" "}
                    <Link className="navl" href="/empleo/ofertas/">
                      Empleos
                    </Link>{" "}
                    <a className="navl" href="/inmuebles">
                      Inmuebles
                    </a>{" "}
                    <a className="navl" href="/vehiculos">
                      Vehículos
                    </a>{" "}
                    <a className="navl" href="/servicios">
                      Servicios
                    </a>{" "}
                  </nav>{" "}
                </div>{" "}
                <div className="hdr-r" style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  {" "}
                  <details className="umenu">
                    {" "}
                    <summary
                      aria-label="Menú de tu cuenta"
                      style={{
                        height: "44px",
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "0 10px 0 4px",
                        borderRadius: "999px",
                        border: "1px solid rgba(255,255,255,.3)",
                        color: "var(--vm-on-dark)",
                        cursor: "pointer",
                      }}
                    >
                      {" "}
                      <span
                        aria-hidden="true"
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: "var(--vm-mint)",
                          color: "var(--vm-deep-teal)",
                          fontFamily: "var(--vm-font-display)",
                          fontWeight: "800",
                          fontSize: "14px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {p.sesion.iniciales}
                      </span>{" "}
                      <span className="hide-mob" style={{ fontSize: "15px", fontWeight: "600" }}>
                        {p.sesion.nombre}
                      </span>{" "}
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M6 9l6 6 6-6"></path>
                      </svg>{" "}
                    </summary>{" "}
                    <nav className="mnav-panel" aria-label="Tu cuenta">
                      {" "}
                      <p
                        style={{
                          padding: "10px 14px 12px",
                          color: "rgba(255,255,255,.85)",
                          fontSize: "13px",
                          borderBottom: "1px solid rgba(255,255,255,.14)",
                          marginBottom: "4px",
                        }}
                      >
                        {p.sesion.nombreCompleto}
                        <br />
                        <span style={{ color: "var(--vm-mint)", fontWeight: "700" }}>Cuenta validada</span>
                      </p>{" "}
                      <Link href="/cuenta">Mi panel</Link>{" "}
                      <form action="/auth/salir" method="post">
                        <button
                          type="submit"
                          className="vm-boton-menu"
                          style={{
                            borderTop: "1px solid rgba(255,255,255,.14)",
                            borderRadius: "0",
                            marginTop: "4px",
                            width: "100%",
                          }}
                        >
                          Salir
                        </button>
                      </form>{" "}
                    </nav>{" "}
                  </details>{" "}
                  <a
                    className="btn-y"
                    href="/publicar"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      height: "44px",
                      padding: "0 18px",
                      borderRadius: "8px",
                      background: "var(--vm-yellow)",
                      color: "var(--vm-ink)",
                      fontWeight: "700",
                      fontSize: "15px",
                      textDecoration: "none",
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M12 5v14M5 12h14"></path>
                    </svg>
                    Publicar<span className="hide-mob"> aviso</span>
                  </a>{" "}
                </div>{" "}
              </div>{" "}
            </header>
          </>
        )}{" "}
        <main
          className="amain"
          style={{
            flex: "1 1 auto",
            padding: "48px 24px 64px",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          {" "}
          <div
            style={{
              width: "100%",
              maxWidth: "560px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {" "}
            <div
              style={{
                background: "var(--vm-on-dark)",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "16px",
                boxShadow: "0 10px 40px rgba(4,47,52,.10)",
                overflow: "hidden",
              }}
            >
              {" "}
              {/* PASOS */}{" "}
              <div style={{ padding: "20px 32px 0" }} className="vm-p2032">
                {" "}
                <p
                  className="num"
                  style={{
                    fontSize: "12px",
                    fontWeight: "700",
                    letterSpacing: ".05em",
                    textTransform: "uppercase",
                    color: "var(--vm-slate)",
                  }}
                >
                  {v.stepOf}
                </p>{" "}
                <ol
                  aria-label="Pasos"
                  className="num"
                  style={{
                    listStyle: "none",
                    margin: "10px 0 0",
                    padding: "0",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "8px",
                  }}
                >
                  {" "}
                  {(v.steps ?? []).map((s, i) => (
                    <Fragment key={i}>
                      <li aria-current={s.current} style={css(s.style)}>
                        <span aria-hidden="true" style={css(s.dot)}>
                          {s.mark}
                        </span>
                        {s.label}
                      </li>
                    </Fragment>
                  ))}{" "}
                </ol>{" "}
              </div>{" "}
              {/* REVISÁ TU EMAIL */}{" "}
              {v.isEmail && (
                <>
                  <div
                    style={{
                      padding: "28px 32px 32px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "18px",
                    }}
                    className="vm-p2832"
                  >
                    {" "}
                    <div
                      aria-hidden="true"
                      style={{
                        position: "relative",
                        width: "72px",
                        height: "72px",
                      }}
                    >
                      {" "}
                      <span
                        style={{
                          position: "absolute",
                          inset: "0",
                          borderRadius: "18px",
                          background: "var(--vm-mist)",
                          color: "var(--vm-deep-teal)",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <svg
                          width="36"
                          height="36"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect x="3" y="5" width="18" height="14" rx="2"></rect>
                          <path d="M3 7l9 6 9-6"></path>
                        </svg>
                      </span>{" "}
                      <span
                        style={{
                          position: "absolute",
                          right: "-6px",
                          top: "-6px",
                          width: "26px",
                          height: "26px",
                          borderRadius: "50%",
                          background: "var(--vm-yellow)",
                          border: "3px solid var(--vm-on-dark)",
                          color: "var(--vm-ink)",
                          fontSize: "13px",
                          fontWeight: "800",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        1
                      </span>{" "}
                    </div>{" "}
                    <div>
                      {" "}
                      <h1
                        className="h1"
                        style={{
                          fontFamily: "var(--vm-font-display)",
                          fontWeight: "800",
                          fontSize: "32px",
                          letterSpacing: "-0.015em",
                        }}
                      >
                        Activá tu cuenta desde tu email
                      </h1>{" "}
                      <p
                        style={{
                          fontSize: "16px",
                          lineHeight: "1.6",
                          color: "var(--vm-ink)",
                          marginTop: "8px",
                        }}
                      >
                        Te mandamos un link de activación. Abrilo desde el mismo dispositivo o desde otro: esta página
                        se actualiza sola cuando actives la cuenta.
                      </p>{" "}
                    </div>{" "}
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        padding: "14px 16px",
                        borderRadius: "12px",
                        border: "1px solid var(--vm-on-dark-muted)",
                        background: "var(--vm-surface-alt)",
                      }}
                      className="vm-sb"
                    >
                      {" "}
                      <div style={{ minWidth: "0" }}>
                        {" "}
                        <p
                          style={{
                            fontSize: "12px",
                            fontWeight: "700",
                            letterSpacing: ".05em",
                            textTransform: "uppercase",
                            color: "var(--vm-slate)",
                          }}
                        >
                          Lo enviamos a
                        </p>{" "}
                        <p
                          style={{
                            fontSize: "16px",
                            fontWeight: "700",
                            marginTop: "2px",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {p.email}
                        </p>{" "}
                      </div>{" "}
                      <Link
                        href="/cuenta/crear"
                        className="lnk"
                        style={{
                          fontSize: "14px",
                          minHeight: "44px",
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        Corregir email
                      </Link>{" "}
                    </div>{" "}
                    {p.urlGmail && (
                      <>
                        <a
                          href={p.urlGmail}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-d"
                          style={{
                            height: "52px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "10px",
                            borderRadius: "8px",
                            background: "var(--vm-deep-teal)",
                            color: "var(--vm-on-dark)",
                            fontWeight: "700",
                            fontSize: "16px",
                            textDecoration: "none",
                          }}
                        >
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
                            <path d="M14 3h7v7M10 14L21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"></path>
                          </svg>
                          Abrir Gmail
                        </a>{" "}
                      </>
                    )}
                    <ReenvioActivacion email={p.email} estadoInicial={p.estadoReenvio} />{" "}
                    {p.consultar && <ConsultaActivacion />}
                    <details
                      style={{
                        borderTop: "1px solid var(--vm-on-dark-muted)",
                        paddingTop: "14px",
                      }}
                    >
                      {" "}
                      <summary
                        style={{
                          minHeight: "44px",
                          display: "flex",
                          alignItems: "center",
                          fontSize: "15px",
                          fontWeight: "700",
                          color: "var(--vm-deep-teal)",
                          cursor: "pointer",
                        }}
                      >
                        ¿No lo encontrás? Revisá esto
                      </summary>{" "}
                      <ul
                        style={{
                          margin: "6px 0 0",
                          padding: "0 0 0 20px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                          fontSize: "14px",
                          lineHeight: "1.5",
                          color: "var(--vm-ink)",
                        }}
                      >
                        {" "}
                        <li>Buscá en Spam o en la pestaña Promociones.</li>{" "}
                        <li>
                          Llega desde <strong>no-responder@vacamuerta.co</strong>. Agregalo a tus contactos.
                        </li>{" "}
                        <li>Puede tardar hasta 5 minutos.</li>{" "}
                        <li>
                          El link vence en 24 horas. Si venció, pedí uno nuevo con «Reenviar el email» (podés pedirlo
                          cada 60 segundos).
                        </li>{" "}
                      </ul>{" "}
                    </details>{" "}
                  </div>
                </>
              )}{" "}
              {/* LINK DE ACTIVACIÓN VENCIDO */}{" "}
              {v.isVencido && (
                <>
                  <div
                    style={{
                      padding: "28px 32px 32px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "18px",
                    }}
                    className="vm-p2832"
                  >
                    {" "}
                    <span
                      aria-hidden="true"
                      style={{
                        width: "72px",
                        height: "72px",
                        borderRadius: "18px",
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
                    </span>{" "}
                    <div>
                      <h1
                        className="h1"
                        style={{
                          fontFamily: "var(--vm-font-display)",
                          fontWeight: "800",
                          fontSize: "32px",
                          letterSpacing: "-0.015em",
                        }}
                      >
                        El link de activación venció
                      </h1>
                      <p
                        style={{
                          fontSize: "16px",
                          lineHeight: "1.6",
                          marginTop: "8px",
                        }}
                      >
                        Los links de activación duran 24 horas. Pedí uno nuevo: te lo mandamos al mismo email y tu
                        borrador sigue guardado.
                      </p>
                    </div>{" "}
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        padding: "14px 16px",
                        borderRadius: "12px",
                        border: "1px solid var(--vm-on-dark-muted)",
                        background: "var(--vm-surface-alt)",
                      }}
                      className="vm-sb"
                    >
                      <div style={{ minWidth: "0" }}>
                        <p
                          style={{
                            fontSize: "12px",
                            fontWeight: "700",
                            letterSpacing: ".05em",
                            textTransform: "uppercase",
                            color: "var(--vm-slate)",
                          }}
                        >
                          Tu email
                        </p>
                        <p
                          style={{
                            fontSize: "16px",
                            fontWeight: "700",
                            marginTop: "2px",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {p.email}
                        </p>
                      </div>
                      <Link
                        href="/cuenta/crear"
                        className="lnk"
                        style={{
                          fontSize: "14px",
                          minHeight: "44px",
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        Corregir email
                      </Link>
                    </div>{" "}
                    <ReenvioVencido email={p.email} estadoInicial={p.estadoReenvio} />{" "}
                    {p.urlGmail && (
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
                            borderRadius: "8px",
                            border: "1.5px solid var(--vm-deep-teal)",
                            background: "var(--vm-on-dark)",
                            color: "var(--vm-deep-teal)",
                            font: "inherit",
                            fontSize: "15px",
                            fontWeight: "700",
                            textDecoration: "none",
                            cursor: "pointer",
                            height: "48px",
                          }}
                        >
                          Abrir Gmail
                        </a>{" "}
                      </>
                    )}
                    <p style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
                      ¿Ya activaste la cuenta?{" "}
                      <a className="lnk" href="/cuenta/ingresar">
                        Ingresar
                      </a>
                    </p>{" "}
                  </div>
                </>
              )}{" "}
              {/* CUENTA ACTIVADA */}{" "}
              {v.isDone && (
                <>
                  <div
                    style={{
                      padding: "28px 32px 32px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                    className="vm-p2832"
                  >
                    {" "}
                    <span
                      aria-hidden="true"
                      style={{
                        width: "72px",
                        height: "72px",
                        borderRadius: "50%",
                        background: "var(--vm-mint)",
                        color: "var(--vm-deep-teal)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <svg
                        width="36"
                        height="36"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 12l4 4 10-10"></path>
                      </svg>
                    </span>{" "}
                    <h1
                      className="h1"
                      style={{
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "32px",
                        letterSpacing: "-0.015em",
                      }}
                    >
                      {p.sesion ? `¡Listo, ${p.sesion.nombre}! Tu cuenta está activa` : "¡Listo! Tu cuenta está activa"}
                    </h1>{" "}
                    <p style={{ fontSize: "16px", lineHeight: "1.6" }}>
                      Ya podés publicar en todas las categorías. Las consultas de los interesados te llegan por email y
                      las ves en tu panel.
                    </p>{" "}
                    <a
                      className="btn-g"
                      href={v.conSesion ? "/cuenta" : "/cuenta/ingresar"}
                      style={{
                        height: "48px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: "8px",
                        border: "1.5px solid var(--vm-deep-teal)",
                        color: "var(--vm-deep-teal)",
                        fontWeight: "700",
                        fontSize: "15px",
                        textDecoration: "none",
                      }}
                    >
                      {v.conSesion ? "Ir a mi panel" : "Ingresar"}
                    </a>{" "}
                  </div>
                </>
              )}{" "}
            </div>{" "}
            <p
              style={{
                textAlign: "center",
                fontSize: "14px",
                color: "var(--vm-slate)",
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
