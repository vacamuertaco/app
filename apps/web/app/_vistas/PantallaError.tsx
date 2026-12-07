import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { css } from "@vm/ui/diseno";

/**
 * Pantallas de error (404, 500, mantenimiento, sesión vencida). Portado de
 * docs/design/vacamuerta-diseno/pantallas/Error.dc.html con scripts/diseno/dc2jsx.py: mismo DOM y
 * estilos. Sin hooks: sirve en Server Components y dentro de los error boundaries (cliente).
 */
export type TipoError = "404" | "500" | "mantenimiento" | "sesion-expirada";

const DATOS: Record<
  TipoError,
  {
    code: string;
    title: string;
    text: string;
    icon: string;
    bg: string;
    fg: string;
  }
> = {
  "404": {
    code: "Error 404",
    title: "No encontramos esta página",
    text: "Puede que el aviso se haya eliminado o que el enlace esté mal escrito. Probá buscando desde el inicio.",
    icon: "?",
    bg: "var(--vm-mist)",
    fg: "var(--vm-deep-teal)",
  },
  "500": {
    code: "Error 500",
    title: "Algo falló de nuestro lado",
    text: "No es tu culpa. Ya nos llegó el aviso del error. Probá de nuevo en unos segundos.",
    icon: "!",
    bg: "var(--vm-danger-bg)",
    fg: "var(--vm-danger)",
  },
  mantenimiento: {
    code: "Mantenimiento programado",
    title: "Estamos haciendo mejoras",
    // El texto real sale de textosMantenimiento() (lib/mantenimiento.ts), sin hora de ejemplo.
    text: "",
    icon: "⚙",
    bg: "var(--vm-warning-bg)",
    fg: "var(--vm-warning)",
  },
  "sesion-expirada": {
    code: "Sesión vencida",
    title: "Tu sesión se cerró",
    text: "Por seguridad, cerramos la sesión después de un tiempo sin actividad. Volvé a ingresar para seguir donde estabas.",
    icon: "⏱",
    bg: "var(--vm-info-bg)",
    fg: "var(--vm-info)",
  },
};

const sBoton: CSSProperties = {
  minHeight: "48px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "0 22px",
  border: "0",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "15px",
  fontWeight: "700",
  textDecoration: "none",
  cursor: "pointer",
};
/** Botón principal (amarillo). */
export const sBotonAmarillo: CSSProperties = {
  ...sBoton,
  background: "var(--vm-yellow)",
  color: "var(--vm-ink)",
};
/** Botón oscuro. */
export const sBotonOscuro: CSSProperties = {
  ...sBoton,
  background: "var(--vm-deep-teal)",
  color: "var(--vm-on-dark)",
};
/** Botón secundario (contorno). */
export const sBotonContorno: CSSProperties = {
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
};
const sAcciones: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "center",
  gap: "10px",
};

export function PantallaError({
  tipo,
  rutaIngresar = "/cuenta/ingresar",
  mailtoEnlaceRoto,
  acciones500,
  mantenimiento,
}: {
  tipo: TipoError;
  rutaIngresar?: string;
  mailtoEnlaceRoto?: string;
  /** 500: el aviso «Sigue sin responder» y el botón Reintentar (componente de cliente). */
  acciones500?: ReactNode;
  /** Mantenimiento: textos con la hora de vuelta real (lib/mantenimiento.ts). */
  mantenimiento?: { texto: string; pildora: string | null };
}) {
  const D = DATOS[tipo];
  const eIconStyle = `width: 72px; height: 72px; border-radius: 50%; background: ${D.bg}; color: ${D.fg}; display: inline-flex; align-items: center; justify-content: center; font-size: 30px; font-weight: 800`;
  return (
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
          {tipo !== "mantenimiento" && (
            <Link href="/" className="navl" style={{ fontSize: "15px", fontWeight: "600" }}>
              Volver al sitio
            </Link>
          )}{" "}
        </div>{" "}
      </header>{" "}
      <main
        id="contenido"
        className="amain"
        style={{
          flex: "1 1 auto",
          padding: "56px 20px 72px",
          display: "flex",
          justifyContent: "center",
          alignItems: "flex-start",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "600px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <section
            aria-labelledby="t-error"
            style={{
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "16px",
              boxShadow: "0 10px 40px rgba(4,47,52,.08)",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              alignItems: "center",
              textAlign: "center",
              padding: "48px 32px",
            }}
          >
            <span aria-hidden="true" style={css(eIconStyle)}>
              {D.icon}
            </span>
            <p
              style={{
                fontFamily: "var(--vm-font-mono)",
                fontSize: "13px",
                letterSpacing: ".06em",
                textTransform: "uppercase",
                color: "var(--vm-slate)",
                margin: "0",
              }}
            >
              {D.code}
            </p>
            <h1
              id="t-error"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "34px",
                letterSpacing: "-0.02em",
                margin: "0",
              }}
              className="vm-fs34"
            >
              {D.title}
            </h1>
            <p
              style={{
                fontSize: "17px",
                lineHeight: "1.55",
                color: "var(--vm-ink)",
                maxWidth: "460px",
                margin: "0",
              }}
            >
              {tipo === "mantenimiento" ? mantenimiento?.texto : D.text}
            </p>{" "}
            {tipo === "404" && (
              <>
                {/* Todavía no hay buscador (fases siguientes): la búsqueda lleva al inicio con ?q=. */}
                <form
                  role="search"
                  action="/"
                  style={{
                    width: "100%",
                    maxWidth: "440px",
                    display: "flex",
                    gap: "8px",
                  }}
                >
                  <label className="sr" htmlFor="q404">
                    Buscar en vacamuerta.co
                  </label>
                  <input
                    id="q404"
                    name="q"
                    className="fld"
                    type="search"
                    maxLength={120}
                    placeholder="Buscá empleos, inmuebles, vehículos o servicios"
                    style={{ flex: "1" }}
                  />
                  <button type="submit" style={sBotonOscuro}>
                    Buscar
                  </button>
                </form>
                <div style={sAcciones}>
                  <Link href="/" style={sBotonAmarillo}>
                    Ir al inicio
                  </Link>
                  <a href={mailtoEnlaceRoto} style={sBotonContorno}>
                    Avisar de un enlace roto
                  </a>
                </div>
              </>
            )}{" "}
            {tipo === "500" && acciones500}{" "}
            {tipo === "mantenimiento" && (
              <>
                {mantenimiento?.pildora && (
                  <p
                    className="num"
                    style={{
                      margin: "0",
                      padding: "10px 16px",
                      borderRadius: "999px",
                      background: "var(--vm-surface-alt)",
                      fontSize: "14px",
                      fontWeight: "700",
                      color: "var(--vm-deep-teal)",
                    }}
                  >
                    {mantenimiento.pildora}
                  </p>
                )}
                <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "0" }}>
                  Si recargás la página cuando volvamos, seguís donde estabas.
                </p>
              </>
            )}{" "}
            {tipo === "sesion-expirada" && (
              <>
                <div style={sAcciones}>
                  <a href={rutaIngresar} style={sBotonAmarillo}>
                    Volver a ingresar
                  </a>
                  <Link href="/" style={sBotonContorno}>
                    Ir al inicio
                  </Link>
                </div>
                <p
                  style={{
                    fontSize: "14px",
                    color: "var(--vm-slate)",
                    margin: "0",
                  }}
                >
                  Si estabas publicando, guardamos el aviso como borrador.
                </p>
              </>
            )}{" "}
          </section>{" "}
        </div>{" "}
      </main>{" "}
    </div>
  );
}
