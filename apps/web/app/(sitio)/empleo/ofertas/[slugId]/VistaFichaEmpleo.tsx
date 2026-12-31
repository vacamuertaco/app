import { Fragment, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { RUTA_EMPLEOS } from "@/lib/listados/rutas";
import type { FichaPublica, Relacionado } from "@/lib/listados/vista";
import { BotonCompartir, RegistrarVista } from "./Interacciones";
import { CAJA_CON_LOGO, LogoEmpresa } from "../../../_componentes/LogoEmpresa";
import { BotonPostularme, ProveedorPostulacion, SeccionPostulacion, TextoEstadoPostulacion } from "../../../_contactos/PostulacionEmpleo";
import { EnlaceDenunciar, PieAviso, ProveedorDenuncia } from "../../../_denuncias/Denunciar";
import type { ConfigRecaptcha } from "../../../_contactos/recaptcha-cliente";

/**
 * Ficha de un aviso de Empleos (docs/design/vacamuerta-diseno/pantallas/FichaEmpleo.dc.html, T51).
 * Mismo DOM y estilos que el diseño, con los datos del aviso (solo columnas públicas: nunca mail ni
 * teléfono, DA-25).
 *
 * Desvíos declarados:
 * - Postularse (T62): «Postularme» lleva a `#postular`, donde se abre el formulario (el diseño no lo
 *   dibuja: se arma con los campos de PRD §5.4.1 y el patrón de campos del diseño). Si el aviso tiene
 *   postulación en la web de la empresa, el botón lleva ahí, como antes.
 * - «Guardar» deshabilitado (no hay guardados todavía). «Compartir» funciona.
 * - Sin publicidad (F-13). «Denunciar» (T82) está en `_denuncias/Denunciar.tsx`, con sus desvíos.
 * - Sin el nivel «Categoría» (la taxonomía de Empleos tiene un solo nivel, el rubro: DA-06).
 * - Empresa con nombre: sin enlace al perfil ni descripción (el perfil público es de otra fase).
 */

const OFF: CSSProperties = { opacity: ".5", cursor: "not-allowed" };

const sDt: CSSProperties = {
  fontSize: "12px",
  fontWeight: "700",
  letterSpacing: ".05em",
  textTransform: "uppercase",
  color: "var(--vm-slate)",
};
const sH2: CSSProperties = { fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "26px", letterSpacing: "-0.01em" };
const sH3: CSSProperties = { fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "19px", marginTop: "32px" };
const sEtiqueta: CSSProperties = {
  fontSize: "12px",
  fontWeight: "700",
  letterSpacing: ".05em",
  textTransform: "uppercase",
  color: "var(--vm-slate)",
};

function Svg({ children, tamano = 20, ancho = "1.75", estilo }: { children: ReactNode; tamano?: number; ancho?: string; estilo?: CSSProperties }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={ancho}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={estilo}
    >
      {children}
    </svg>
  );
}

const ESCUDO = <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>;
const PIN = (
  <>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
    <circle cx="12" cy="10" r="2.5"></circle>
  </>
);

const ICONOS_RESUMEN: Record<FichaPublica["resumen"][number]["clave"], ReactNode> = {
  ubicacion: PIN,
  sector: (
    <>
      <path d="M12 3l9 5-9 5-9-5z"></path>
      <path d="M3 13l9 5 9-5"></path>
    </>
  ),
  experiencia: <path d="M4 20V14M10 20V9M16 20V4M2 20h20"></path>,
  carga: (
    <>
      <circle cx="12" cy="12" r="9"></circle>
      <path d="M12 7v5l3 2"></path>
    </>
  ),
  presencialidad: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2"></rect>
      <path d="M9 7h6M9 11h6M10 21v-4h4v4"></path>
    </>
  ),
  vacantes: (
    <>
      <circle cx="9" cy="8" r="3.5"></circle>
      <path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"></path>
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"></path>
    </>
  ),
};

// Íconos de los beneficios del diseño; el resto, un tilde.
const ICONOS_BENEFICIO: Record<string, ReactNode> = {
  Alojamiento: <path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-8v3"></path>,
  "Seguro médico": (
    <>
      {ESCUDO}
      <path d="M12 9v6M9 12h6"></path>
    </>
  ),
  Viáticos: (
    <>
      <rect x="3" y="6" width="18" height="12" rx="2"></rect>
      <circle cx="12" cy="12" r="2.5"></circle>
    </>
  ),
  Capacitación: (
    <>
      <path d="M2 9l10-5 10 5-10 5z"></path>
      <path d="M6 11v5c3 2 9 2 12 0v-5"></path>
    </>
  ),
};
const TILDE = <path d="M5 12.5l4.5 4.5L19 7.5"></path>;

function Lista({ items }: { items: string[] }) {
  return (
    <ul>
      {" "}
      {items.map((t, i) => (
        <Fragment key={i}>
          <li>{t}</li>{" "}
        </Fragment>
      ))}
    </ul>
  );
}

export interface PropsFicha {
  ficha: FichaPublica;
  relacionados: Relacionado[];
  /** Ruta de la ficha (para «Compartir»). */
  url: string;
  /** Página de prueba local: sin contador de vistas. */
  sinVista?: boolean;
  /** Claves públicas de reCAPTCHA para el formulario de postulación (null: sin claves). */
  recaptcha: ConfigRecaptcha | null;
}

function Postularme({ ficha, style, className }: { ficha: FichaPublica; style: CSSProperties; className: string }) {
  if (ficha.redireccion) {
    return (
      <a className={className} href={ficha.redireccion} target="_blank" rel="noopener noreferrer nofollow" style={style}>
        Postularme
      </a>
    );
  }
  return <BotonPostularme className={className} style={style} />;
}

export function VistaFichaEmpleo({ ficha: f, relacionados, url, sinVista, recaptcha }: PropsFicha) {
  const salarioLinea = [f.salario ? (/ a /.test(f.salario) ? "Rango bruto" : "Bruto") : "", f.jornada].filter(Boolean).join(" · ");
  return (
    <ProveedorPostulacion avisoId={f.id}>
      <ProveedorDenuncia aviso={{ id: f.id, codigo: f.codigo, titulo: f.titulo }} recaptcha={recaptcha}>
      {!sinVista && <RegistrarVista id={f.id} />}
      {/* CABECERA DEL AVISO */}
      <section className="hero-bg" style={{ position: "relative", color: "var(--vm-on-dark)", padding: "32px 0 44px", overflow: "hidden" }}>
        {" "}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0",
            background:
              "linear-gradient(90deg, rgba(4,47,52,.96) 0%, rgba(4,47,52,.9) 50%, rgba(4,47,52,.72) 80%, rgba(4,47,52,.6) 100%)",
          }}
        ></div>{" "}
        <div style={{ position: "relative", maxWidth: "1268px", margin: "0 auto", padding: "0 24px" }} className="vm-w1268">
          {" "}
          <nav
            aria-label="Ruta"
            style={{
              fontSize: "14px",
              color: "rgba(255,255,255,.9)",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              alignItems: "center",
            }}
          >
            {" "}
            <Link href="/" style={{ color: "var(--vm-on-dark)" }}>
              Inicio
            </Link>
            <span aria-hidden="true">›</span>{" "}
            <Link href={RUTA_EMPLEOS} style={{ color: "var(--vm-on-dark)" }}>
              Empleos
            </Link>
            <span aria-hidden="true">›</span> <span aria-current="page">{f.rubro?.nombre ?? f.titulo}</span>{" "}
          </nav>{" "}
          <div
            style={{
              marginTop: "28px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "28px",
            }}
            className="vm-sb"
          >
            {" "}
            <div style={{ display: "flex", gap: "24px", alignItems: "flex-start", maxWidth: "820px" }}>
              {" "}
              <span
                title={f.confidencial ? "Empresa confidencial" : undefined}
                style={{
                  flex: "0 0 80px",
                  height: "80px",
                  borderRadius: "16px",
                  background: "var(--vm-on-dark)",
                  color: "var(--vm-slate)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 8px 24px rgba(0,0,0,.2)",
                  ...(f.logo ? { overflow: "hidden", padding: "6px" } : {}),
                }}
              >
                {f.logo ? (
                  <LogoEmpresa src={f.logo} />
                ) : (
                  <Svg tamano={34} ancho="1.6">
                    {ESCUDO}
                  </Svg>
                )}
              </span>{" "}
              <div>
                {" "}
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                  {" "}
                  {f.destaque === "premium" && (
                    <>
                      <span
                        style={{
                          height: "26px",
                          padding: "0 11px",
                          borderRadius: "999px",
                          background: "var(--vm-yellow)",
                          color: "var(--vm-ink)",
                          fontSize: "12px",
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M12 2l3 7 7 .6-5.3 4.6L18.4 22 12 18l-6.4 4 1.7-7.8L2 9.6 9 9z"></path>
                        </svg>
                        Premium
                      </span>{" "}
                    </>
                  )}
                  {f.destaque === "destacado" && (
                    <>
                      <span
                        style={{
                          height: "26px",
                          padding: "0 11px",
                          borderRadius: "999px",
                          background: "var(--vm-deep-teal)",
                          color: "var(--vm-on-dark)",
                          border: "1px solid rgba(255,255,255,.4)",
                          fontSize: "12px",
                          fontWeight: "700",
                          display: "inline-flex",
                          alignItems: "center",
                        }}
                      >
                        Destacado
                      </span>{" "}
                    </>
                  )}
                  <span
                    style={{
                      height: "26px",
                      padding: "0 11px",
                      borderRadius: "999px",
                      background: "var(--vm-mint)",
                      color: "var(--vm-deep-teal)",
                      fontSize: "12px",
                      fontWeight: "700",
                      display: "inline-flex",
                      alignItems: "center",
                    }}
                  >
                    Activa
                  </span>{" "}
                </div>{" "}
                <h1
                  className="h1 hero-txt"
                  style={{
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "46px",
                    lineHeight: "1.06",
                    letterSpacing: "-0.02em",
                    marginTop: "14px",
                  }}
                >
                  {f.titulo}
                </h1>{" "}
                <p
                  className="hero-txt"
                  style={{
                    fontSize: "17px",
                    color: "var(--vm-on-dark)",
                    marginTop: "12px",
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: "6px 14px",
                  }}
                >
                  {" "}
                  <span style={{ fontWeight: "700" }}>{f.empresa}</span>{" "}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="var(--vm-mint)"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {PIN}
                    </svg>
                    {f.lugar}
                  </span>{" "}
                </p>{" "}
                <p
                  style={{
                    fontSize: "14px",
                    color: "rgba(255,255,255,.9)",
                    marginTop: "10px",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  {`Publicado el ${f.fechas.publicado} `}
                  <span aria-hidden="true">·</span>
                  {` Actualizado el ${f.fechas.actualizado} `}
                  <span aria-hidden="true">·</span> Aviso{" "}
                  <code
                    style={{
                      fontFamily: "var(--vm-font-mono)",
                      fontSize: "13px",
                      padding: "2px 7px",
                      borderRadius: "4px",
                      background: "rgba(255,255,255,.14)",
                      color: "var(--vm-on-dark)",
                    }}
                  >
                    {f.codigo}
                  </code>
                </p>{" "}
              </div>{" "}
            </div>{" "}
            <div style={{ display: "flex", gap: "10px" }}>
              {" "}
              <button
                type="button"
                className="btn-o hide-mob"
                disabled
                aria-disabled="true"
                title="Guardar avisos todavía no está disponible."
                style={{
                  height: "52px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "0 20px",
                  borderRadius: "8px",
                  border: "1.5px solid var(--vm-on-dark)",
                  background: "transparent",
                  color: "var(--vm-on-dark)",
                  font: "inherit",
                  fontWeight: "600",
                  fontSize: "15px",
                  textDecoration: "none",
                  ...OFF,
                }}
              >
                <Svg tamano={18}>
                  <path d="M6 3h12v18l-6-4-6 4z"></path>
                </Svg>
                Guardar aviso
              </button>{" "}
              <Postularme
                ficha={f}
                className="btn-y"
                style={{
                  height: "52px",
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0 30px",
                  borderRadius: "8px",
                  background: "var(--vm-yellow)",
                  color: "var(--vm-ink)",
                  fontWeight: "700",
                  fontSize: "16px",
                  textDecoration: "none",
                }}
              />{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>
      {/* CUERPO */}
      <main
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "48px 24px 88px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: "48px",
        }}
        className="vm-w1268"
      >
        {" "}
        {/* COLUMNA PRINCIPAL */}{" "}
        <article style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "48px" }}>
          {" "}
          <section>
            {" "}
            <h2 style={sH2}>Resumen del puesto</h2>{" "}
            <dl
              className="g3"
              style={{ margin: "20px 0 0", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "12px" }}
            >
              {" "}
              {f.resumen.map((r) => (
                <Fragment key={r.clave}>
                  <div style={{ display: "flex", gap: "14px", padding: "18px", borderRadius: "12px", background: "var(--vm-mist)" }}>
                    {" "}
                    <span
                      style={{
                        flex: "0 0 40px",
                        height: "40px",
                        borderRadius: "10px",
                        background: "var(--vm-on-dark)",
                        color: "var(--vm-deep-teal)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Svg>{ICONOS_RESUMEN[r.clave]}</Svg>
                    </span>{" "}
                    <div>
                      <dt style={sDt}>{r.dt}</dt>
                      <dd style={{ margin: "4px 0 0", fontSize: "16px", fontWeight: "600" }}>{r.dd}</dd>
                    </div>{" "}
                  </div>{" "}
                </Fragment>
              ))}
            </dl>{" "}
          </section>{" "}
          <section className="prose" style={{ maxWidth: "720px" }}>
            {" "}
            <h2 style={sH2}>Descripción del puesto</h2>{" "}
            {f.descripcionHtml && (
              <div
                className="vm-ficha-desc"
                style={{ fontSize: "17px", lineHeight: "1.65", color: "var(--vm-ink)", marginTop: "16px" }}
                dangerouslySetInnerHTML={{ __html: f.descripcionHtml }}
              />
            )}{" "}
            {f.tareas.length > 0 && (
              <>
                <h3 style={sH3}>Qué vas a hacer</h3> <Lista items={f.tareas} />{" "}
              </>
            )}
            {f.requisitos.length > 0 && (
              <>
                <h3 style={sH3}>Qué buscamos</h3> <Lista items={f.requisitos} />{" "}
              </>
            )}
            {f.preguntas.length > 0 && (
              <>
                <h3 style={sH3}>Preguntas para postularte</h3> <Lista items={f.preguntas.map((p) => p.texto)} />{" "}
              </>
            )}
          </section>{" "}
          {f.beneficios.length > 0 && (
            <>
              <section>
                {" "}
                <h2 style={sH2}>Beneficios</h2>{" "}
                <ul
                  className="g4"
                  style={{
                    listStyle: "none",
                    margin: "20px 0 0",
                    padding: "0",
                    display: "grid",
                    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                    gap: "12px",
                  }}
                >
                  {" "}
                  {f.beneficios.map((b, i) => (
                    <Fragment key={i}>
                      <li
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          padding: "18px",
                          border: "1px solid var(--vm-on-dark-muted)",
                          borderRadius: "12px",
                        }}
                      >
                        <span
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "10px",
                            background: "var(--vm-mint)",
                            color: "var(--vm-deep-teal)",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Svg>{ICONOS_BENEFICIO[b] ?? TILDE}</Svg>
                        </span>
                        <span style={{ fontSize: "15px", fontWeight: "600" }}>{b}</span>
                      </li>{" "}
                    </Fragment>
                  ))}
                </ul>{" "}
              </section>{" "}
            </>
          )}
          {!f.redireccion && (
            <SeccionPostulacion
              aviso={{ id: f.id, titulo: f.titulo, codigo: f.codigo }}
              seccion="empleos"
              preguntas={f.preguntas}
              pedirCv={f.pedirCv}
              recaptcha={recaptcha}
              hrefSeguir={RUTA_EMPLEOS}
              estiloTitulo={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", letterSpacing: "-0.01em" }}
            />
          )}
          {relacionados.length > 0 && (
            <>
              <section>
                {" "}
                <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "16px" }} className="vm-sb">
                  {" "}
                  <h2 style={sH2}>Otros empleos que pueden interesarte</h2>{" "}
                  <Link className="lnk" href={RUTA_EMPLEOS} style={{ fontSize: "15px", whiteSpace: "nowrap", textDecoration: "none" }}>
                    Ver todos los empleos →
                  </Link>{" "}
                </div>{" "}
                <div style={{ marginTop: "20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  {" "}
                  {relacionados.map((r) => (
                    <Fragment key={r.href}>
                      <Link
                        className="card"
                        href={r.href}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          gap: "16px",
                          alignItems: "center",
                          padding: "18px 20px",
                          border: "1px solid var(--vm-on-dark-muted)",
                          borderRadius: "12px",
                          textDecoration: "none",
                          color: "var(--vm-ink)",
                        }}
                      >
                        {" "}
                        <div style={{ minWidth: "0" }}>
                          {" "}
                          {r.nuevo ? (
                            <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                              <span className="ttl" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "17px" }}>
                                {r.titulo}
                              </span>
                              <span
                                style={{
                                  height: "22px",
                                  padding: "0 8px",
                                  borderRadius: "999px",
                                  background: "var(--vm-mint)",
                                  color: "var(--vm-deep-teal)",
                                  fontSize: "11px",
                                  fontWeight: "700",
                                  display: "inline-flex",
                                  alignItems: "center",
                                }}
                              >
                                Nuevo
                              </span>
                            </p>
                          ) : (
                            <p>
                              <span className="ttl" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "17px" }}>
                                {r.titulo}
                              </span>
                            </p>
                          )}{" "}
                          <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "4px" }}>{r.linea}</p>{" "}
                        </div>{" "}
                        <span style={{ fontSize: "13px", color: "var(--vm-slate)" }}>{r.antiguedad}</span>{" "}
                      </Link>{" "}
                    </Fragment>
                  ))}
                </div>{" "}
              </section>{" "}
            </>
          )}
        </article>{" "}
        {/* COLUMNA LATERAL */}{" "}
        <aside
          id="form"
          style={{
            flex: "1 1 340px",
            maxWidth: "360px",
            position: "sticky",
            top: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
          className="vm-sticky"
        >
          {" "}
          <div
            style={{
              padding: "24px",
              border: "1.5px solid var(--vm-yellow)",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              boxShadow: "0 4px 20px rgba(4,47,52,.08)",
            }}
          >
            {" "}
            <p style={sEtiqueta}>Salario mensual</p>{" "}
            <p
              className="num"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "32px",
                lineHeight: "1.1",
                color: "var(--vm-deep-teal)",
                marginTop: "6px",
              }}
            >
              {f.salario ?? "No informado"}
            </p>{" "}
            {salarioLinea && <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "4px" }}>{salarioLinea}</p>}{" "}
            <Postularme
              ficha={f}
              className="btn-y"
              style={{
                marginTop: "20px",
                height: "52px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "8px",
                background: "var(--vm-yellow)",
                color: "var(--vm-ink)",
                fontWeight: "700",
                fontSize: "16px",
                textDecoration: "none",
                width: "100%",
                padding: "0",
              }}
            />{" "}
            {!f.redireccion && (
              <TextoEstadoPostulacion
                style={{ fontSize: "13px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "8px", textAlign: "center" }}
              />
            )}{" "}
            <div style={{ marginTop: "10px", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
              {" "}
              <button
                type="button"
                className="btn-l"
                disabled
                aria-disabled="true"
                title="Guardar avisos todavía no está disponible."
                style={{
                  height: "44px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  borderRadius: "8px",
                  border: "1px solid var(--vm-on-dark-muted)",
                  background: "var(--vm-on-dark)",
                  color: "var(--vm-deep-teal)",
                  font: "inherit",
                  fontSize: "14px",
                  fontWeight: "600",
                  ...OFF,
                }}
              >
                <Svg tamano={17}>
                  <path d="M6 3h12v18l-6-4-6 4z"></path>
                </Svg>
                Guardar
              </button>{" "}
              <BotonCompartir
                titulo={f.titulo}
                url={url}
                className="btn-l"
                style={{
                  height: "44px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "7px",
                  borderRadius: "8px",
                  border: "1px solid var(--vm-on-dark-muted)",
                  background: "var(--vm-on-dark)",
                  color: "var(--vm-deep-teal)",
                  font: "inherit",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
                icono={
                  <Svg tamano={17}>
                    <circle cx="18" cy="5" r="2.5"></circle>
                    <circle cx="6" cy="12" r="2.5"></circle>
                    <circle cx="18" cy="19" r="2.5"></circle>
                    <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"></path>
                  </Svg>
                }
              />{" "}
            </div>{" "}
          </div>{" "}
          <div style={{ padding: "24px", border: "1px solid var(--vm-on-dark-muted)", borderRadius: "12px", background: "var(--vm-on-dark)" }}>
            {" "}
            <p style={sEtiqueta}>Empresa</p>{" "}
            <div style={{ marginTop: "14px", display: "flex", gap: "14px", alignItems: "center" }}>
              {" "}
              <span
                style={{
                  flex: "0 0 52px",
                  height: "52px",
                  borderRadius: "12px",
                  background: "var(--vm-mist)",
                  color: "var(--vm-slate)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...(f.logo ? CAJA_CON_LOGO : {}),
                }}
              >
                {f.logo ? <LogoEmpresa src={f.logo} /> : <Svg tamano={24}>{ESCUDO}</Svg>}
              </span>{" "}
              <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px", lineHeight: "1.25" }}>{f.empresa}</h2>{" "}
            </div>{" "}
            {f.confidencial && (
              <>
                <p style={{ fontSize: "14px", lineHeight: "1.55", color: "var(--vm-slate)", marginTop: "12px" }}>
                  La empresa publica este aviso como confidencial, por eso no mostramos su nombre ni su perfil.
                </p>
              </>
            )}{" "}
          </div>{" "}
          <p style={{ fontSize: "13px", lineHeight: "1.5", color: "var(--vm-slate)", display: "flex", gap: "8px" }}>
            <Svg tamano={16} estilo={{ flex: "0 0 auto", marginTop: "2px" }}>
              <path d="M4 21V4h11l-1 4h6v9H9l1-4H4"></path>
            </Svg>
            <span>
              Los avisos vencen solos. Si algo no te cierra,{" "}
              <EnlaceDenunciar style={{ color: "var(--vm-teal)", fontWeight: "600" }}>reportá este aviso</EnlaceDenunciar>.
            </span>
          </p>{" "}
        </aside>{" "}
      </main>
      <div
        className="only-mob"
        style={{
          position: "sticky",
          bottom: "0",
          zIndex: "30",
          background: "var(--vm-on-dark)",
          borderTop: "1px solid var(--vm-on-dark-muted)",
          boxShadow: "0 -6px 20px rgba(4,47,52,.12)",
          padding: "12px 16px",
        }}
      >
        {" "}
        <div
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "nowrap" }}
          className="vm-sb"
        >
          {" "}
          <div style={{ minWidth: "0" }}>
            <p style={{ fontSize: "12px", color: "var(--vm-slate)" }}>Salario mensual</p>
            <p
              className="num"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "20px",
                color: "var(--vm-deep-teal)",
                whiteSpace: "nowrap",
              }}
            >
              {f.salario ?? "No informado"}
              <span
                style={{ fontFamily: "'Public Sans', sans-serif", fontSize: "13px", fontWeight: "500", color: "var(--vm-slate)" }}
              ></span>
            </p>
          </div>{" "}
          <Postularme
            ficha={f}
            className="btn-y"
            style={{
              flex: "0 0 auto",
              height: "48px",
              display: "inline-flex",
              alignItems: "center",
              padding: "0 22px",
              borderRadius: "8px",
              background: "var(--vm-yellow)",
              color: "var(--vm-ink)",
              fontWeight: "700",
              fontSize: "16px",
              textDecoration: "none",
            }}
          />{" "}
        </div>{" "}
      </div>
      <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "8px 24px 40px" }} className="vm-w1268">
        {" "}
        <PieAviso />{" "}
      </div>
      </ProveedorDenuncia>
    </ProveedorPostulacion>
  );
}

const sk = (estilo: CSSProperties) => <span className="sk" style={estilo}></span>;

/** Estado «cargando» del diseño (aria-busy, esqueleto). */
export function FichaCargando() {
  return (
    <div
      aria-busy="true"
      style={{ maxWidth: "1268px", margin: "0 auto", padding: "40px 24px 80px", display: "flex", flexDirection: "column", gap: "20px" }}
      className="vm-w1268"
    >
      {" "}
      <p className="sr" role="status">
        Cargando el aviso…
      </p>{" "}
      {sk({ width: "260px", height: "14px" })} {sk({ width: "62%", height: "40px" })} {sk({ width: "40%", height: "18px" })}{" "}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", marginTop: "12px" }}>
        {" "}
        <div style={{ flex: "999 1 560px", display: "flex", flexDirection: "column", gap: "14px" }}>
          {sk({ height: "320px", borderRadius: "12px" })}
          {sk({ height: "16px" })}
          {sk({ height: "16px", width: "90%" })}
          {sk({ height: "16px", width: "75%" })}
        </div>{" "}
        <div style={{ flex: "1 1 320px", display: "flex", flexDirection: "column", gap: "14px" }}>
          {sk({ height: "220px", borderRadius: "12px" })}
          {sk({ height: "52px", borderRadius: "8px" })}
        </div>{" "}
      </div>{" "}
    </div>
  );
}

const sBoton: CSSProperties = {
  height: "48px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "0 22px",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "15px",
  fontWeight: "700",
  textDecoration: "none",
  cursor: "pointer",
};

/** Estado «no disponible» del diseño: el aviso no existe, no es público o se dio de baja. */
export function FichaNoDisponible() {
  return (
    <main
      style={{
        maxWidth: "760px",
        margin: "0 auto",
        padding: "72px 24px 96px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "16px",
        textAlign: "center",
      }}
    >
      {" "}
      <span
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
        <Svg tamano={28}>
          <circle cx="11" cy="11" r="7"></circle>
          <path d="M20 20l-4-4"></path>
          <path d="M8 11h6"></path>
        </Svg>
      </span>{" "}
      <h1
        className="h1"
        style={{
          fontFamily: "var(--vm-font-display)",
          fontWeight: "800",
          fontSize: "38px",
          letterSpacing: "-0.02em",
          color: "var(--vm-deep-teal)",
        }}
      >
        Ya no está disponible
      </h1>{" "}
      <p style={{ fontSize: "17px", lineHeight: "1.6", color: "var(--vm-slate)" }}>
        El aviso venció, se pausó o el anunciante lo dio de baja. Mirá empleos parecidos en la misma zona.
      </p>{" "}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "8px" }}>
        {" "}
        <Link className="btn-y" href={RUTA_EMPLEOS} style={{ ...sBoton, border: "0", background: "var(--vm-yellow)", color: "var(--vm-ink)" }}>
          Ver empleos similares
        </Link>{" "}
        <Link
          className="btn-g"
          href="/"
          style={{
            ...sBoton,
            border: "1.5px solid var(--vm-deep-teal)",
            background: "var(--vm-on-dark)",
            color: "var(--vm-deep-teal)",
          }}
        >
          Ir al inicio
        </Link>{" "}
      </div>{" "}
    </main>
  );
}
