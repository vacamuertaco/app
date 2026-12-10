import Link from "next/link";
import type { TarjetaInicio } from "@/lib/listados/vista";
import { RUTA_EMPLEOS, RUTA_NOTAS } from "@/lib/listados/rutas";
import type { TarjetaNota } from "@/lib/notas/vista";
import { CarruselNotas } from "./CarruselNotas";
import { TarjetaNotaVista } from "./TarjetaNota";
import { CAJA_CON_LOGO, LogoEmpresa } from "../_componentes/LogoEmpresa";

/**
 * Bloques con datos de la Home (Main.dc.html): «4. EMPLEOS DESTACADOS» y «9. NOTAS». Los avisos
 * Destacado y Premium se publican como Simple hasta la Fase 6: todas las tarjetas son la variante
 * Simple del diseño (sin insignia, borde gris, sin sombra).
 */

const sIcono = {
  width: "16",
  height: "16",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "var(--vm-slate-2)",
  strokeWidth: "1.75",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const sLi = { display: "flex", alignItems: "center", gap: "8px" } as const;

function TarjetaEmpleoInicio({ t }: { t: TarjetaInicio }) {
  return (
    <article
      className="card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        padding: "24px",
        border: "1px solid var(--vm-on-dark-muted)",
        borderRadius: "12px",
        background: "var(--vm-on-dark)",
      }}
    >
      {" "}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }} className="vm-sb">
        {" "}
        {t.confidencial ? (
          <span
            title="Empresa confidencial"
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              background: "var(--vm-mist)",
              color: "var(--vm-slate)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>
            </svg>
          </span>
        ) : (
          <span
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              background: t.logoFondo,
              color: t.logoLetra,
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "17px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              ...(t.logo ? CAJA_CON_LOGO : {}),
            }}
          >
            {t.logo ? <LogoEmpresa src={t.logo} /> : t.iniciales}
          </span>
        )}{" "}
      </div>{" "}
      <div>
        {" "}
        <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "19px", lineHeight: "1.25" }}>
          <Link className="ttl stretch" href={t.href}>
            {t.titulo}
          </Link>
        </h3>{" "}
        <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "6px" }}>{t.subtitulo}</p>{" "}
      </div>{" "}
      <ul
        style={{
          listStyle: "none",
          margin: "0",
          padding: "0",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          fontSize: "14px",
          color: "var(--vm-slate)",
        }}
      >
        {" "}
        {t.condiciones ? (
          <li style={sLi}>
            {t.icono === "diagrama" ? (
              <svg {...sIcono}>
                <rect x="3" y="5" width="18" height="16" rx="2"></rect>
                <path d="M3 10h18M8 3v4M16 3v4"></path>
              </svg>
            ) : (
              <svg {...sIcono}>
                <rect x="3" y="7" width="18" height="13" rx="2"></rect>
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            )}
            {t.condiciones}
          </li>
        ) : null}{" "}
        <li style={sLi}>
          <svg {...sIcono}>
            <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
            <circle cx="12" cy="10" r="2.5"></circle>
          </svg>
          {t.lugar}
        </li>{" "}
      </ul>{" "}
      <div
        style={{
          marginTop: "auto",
          paddingTop: "14px",
          borderTop: "1px solid var(--vm-on-dark-muted)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
        className="vm-sb"
      >
        {" "}
        <span style={{ fontSize: "14px", color: "var(--vm-slate)" }}>{t.publicado}</span>{" "}
        <span className="num" style={{ fontSize: "12px", lineHeight: "1.4", color: "var(--vm-slate)", textAlign: "right" }}>
          {`Publicado el ${t.pub}`}
          <br />
          {`Actualizado el ${t.upd}`}
        </span>{" "}
      </div>{" "}
    </article>
  );
}

export function EmpleosInicio({ tarjetas, estaSemana }: { tarjetas: TarjetaInicio[]; estaSemana: boolean }) {
  return (
    <section id="empleos" style={{ padding: "56px 0 72px" }}>
      {" "}
      <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "0 24px" }} className="vm-w1268">
        {" "}
        <div
          style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "24px" }}
          className="vm-sb"
        >
          {" "}
          <div>
            <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "30px", letterSpacing: "-0.015em" }}>
              Oportunidades laborales destacadas
            </h2>
            <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "6px" }}>
              {estaSemana ? "Puestos publicados esta semana en la cuenca." : "Los últimos puestos publicados en la cuenca."}
            </p>
          </div>{" "}
          <Link className="lnk" href={RUTA_EMPLEOS} style={{ fontSize: "15px", whiteSpace: "nowrap" }}>
            Ver todos los empleos →
          </Link>{" "}
        </div>{" "}
        <div
          className="g4"
          style={{ marginTop: "28px", display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "20px" }}
        >
          {" "}
          {tarjetas.map((t) => (
            <TarjetaEmpleoInicio key={t.id} t={t} />
          ))}{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}

export function NotasInicio({ destacadas, ultimas }: { destacadas: TarjetaNota[]; ultimas: TarjetaNota[] }) {
  return (
    <section id="notas" aria-labelledby="h-notas" style={{ padding: "56px 0 80px", background: "var(--vm-surface-alt)" }}>
      {" "}
      <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "0 24px" }} className="vm-w1268">
        {" "}
        <div
          style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "24px" }}
          className="vm-sb"
        >
          {" "}
          <div>
            <h2
              id="h-notas"
              style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "30px", letterSpacing: "-0.015em" }}
            >
              Notas para la cuenca
            </h2>
            <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "6px" }}>
              Guías y novedades útiles para trabajar, mudarte y moverte en la zona.
            </p>
          </div>{" "}
          <Link className="lnk" href={RUTA_NOTAS} style={{ fontSize: "15px", whiteSpace: "nowrap" }}>
            Ver todas las notas →
          </Link>{" "}
        </div>{" "}
        <CarruselNotas notas={destacadas} />{" "}
        <h3 style={{ marginTop: "48px", fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px" }}>
          Últimas notas
        </h3>{" "}
        <div
          className="g3n"
          style={{ marginTop: "18px", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "20px" }}
        >
          {" "}
          {ultimas.map((n) => (
            <TarjetaNotaVista key={n.id} n={n} />
          ))}{" "}
        </div>{" "}
      </div>{" "}
    </section>
  );
}
