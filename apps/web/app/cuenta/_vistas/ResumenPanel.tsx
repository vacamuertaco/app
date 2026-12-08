import Link from "next/link";
import { Fragment } from "react";
import { css } from "@vm/ui/diseno";

/**
 * Contenido del Panel de control (Panel.dc.html) con datos reales de los avisos del anunciante.
 * Mismo DOM y estilos que el diseño. Quedan fuera los bloques de fases posteriores: tarjetas de
 * Interesados, Vistas y Pagos, «Últimos interesados», «Pagos», «Mi empresa» y la campana.
 */

export type Tono = "danger" | "warning" | "info" | "neutral" | "success";

const TONO: Record<Tono, [string, string]> = {
  danger: ["var(--vm-danger)", "var(--vm-danger-bg)"],
  warning: ["var(--vm-warning)", "var(--vm-warning-bg)"],
  info: ["var(--vm-info)", "var(--vm-info-bg)"],
  neutral: ["var(--vm-slate)", "var(--vm-mist)"],
  success: ["var(--vm-deep-teal)", "var(--vm-mint)"],
};

const chip = (t: Tono) =>
  css(
    `height: 22px; padding: 0 8px; border-radius: 4px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; color: ${TONO[t][0]}; background: ${TONO[t][1]};`,
  );

export interface Pendiente {
  tono: Tono;
  marca: string;
  titulo: string;
  chip: string;
  texto: string;
  accion: string;
  href: string;
}

export interface CategoriaResumen {
  nombre: string;
  href: string;
  total: number;
  chips: { tono: Tono; texto: string }[];
}

export interface PropsResumenPanel {
  activos: number;
  total: number;
  pendientes: Pendiente[];
  categorias: CategoriaResumen[];
}

const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString("es-AR")} ${n === 1 ? uno : varios}`;

export function ResumenPanel(p: PropsResumenPanel) {
  return (
    <>
      {/* KPIs */}{" "}
      <section
        aria-label="Resumen"
        className="g4"
        style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "16px" }}
      >
        {" "}
        <Link
          className="card"
          href="/cuenta/avisos"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            padding: "20px",
            borderRadius: "12px",
            background: "var(--vm-on-dark)",
            border: "1px solid var(--vm-on-dark-muted)",
            textDecoration: "none",
            color: "var(--vm-ink)",
          }}
        >
          {" "}
          <span
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "var(--vm-teal)" }}
            className="vm-sb"
          >
            <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--vm-slate)" }}>Avisos activos</span>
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
              <rect x="4" y="4" width="16" height="16" rx="2"></rect>
              <path d="M8 9h8M8 13h8M8 17h5"></path>
            </svg>
          </span>{" "}
          <span
            className="num vm-fs34"
            style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "34px", color: "var(--vm-deep-teal)" }}
          >
            {p.activos.toLocaleString("es-AR")}
          </span>{" "}
          <span style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
            de {plural(p.total, "aviso publicado", "avisos publicados")}
          </span>{" "}
        </Link>{" "}
      </section>{" "}
      {p.pendientes.length > 0 && (
        <>
          <div
            className="pcols"
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 1fr)",
              gap: "24px",
              alignItems: "start",
            }}
          >
            {" "}
            {/* REQUIERE TU ATENCIÓN */}{" "}
            <section
              aria-labelledby="h-atencion"
              style={{
                background: "var(--vm-on-dark)",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                padding: "24px",
              }}
            >
              {" "}
              <div
                style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" }}
                className="vm-sb"
              >
                {" "}
                <h2 id="h-atencion" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px" }}>
                  Requiere tu atención
                </h2>{" "}
                <span className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
                  {plural(p.pendientes.length, "pendiente", "pendientes")}
                </span>{" "}
              </div>{" "}
              <ul style={{ listStyle: "none", margin: "12px 0 0", padding: "0" }}>
                {" "}
                {p.pendientes.map((t, i) => (
                  <Fragment key={i}>
                    <li
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        padding: "14px 0",
                        borderTop: "1px solid var(--vm-on-dark-muted)",
                      }}
                    >
                      {" "}
                      <span
                        aria-hidden="true"
                        style={css(
                          `flex: 0 0 36px; height: 36px; border-radius: 10px; font-weight: 800; font-size: 16px; display: inline-flex; align-items: center; justify-content: center; color: ${TONO[t.tono][0]}; background: ${TONO[t.tono][1]};`,
                        )}
                      >
                        {t.marca}
                      </span>{" "}
                      <div style={{ flex: "1", minWidth: "0" }}>
                        {" "}
                        <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "15px", fontWeight: "700" }}>{t.titulo}</span>
                          <span style={chip(t.tono)}>{t.chip}</span>
                        </p>{" "}
                        <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "2px" }}>{t.texto}</p>{" "}
                      </div>{" "}
                      <Link
                        href={t.href}
                        className="btn-g"
                        style={{
                          flex: "0 0 auto",
                          height: "40px",
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "0 14px",
                          borderRadius: "8px",
                          border: "1.5px solid var(--vm-deep-teal)",
                          color: "var(--vm-deep-teal)",
                          fontWeight: "700",
                          fontSize: "14px",
                          textDecoration: "none",
                        }}
                      >
                        {t.accion}
                      </Link>{" "}
                    </li>
                  </Fragment>
                ))}{" "}
              </ul>{" "}
            </section>{" "}
          </div>{" "}
        </>
      )}
      {/* AVISOS POR CATEGORÍA */}{" "}
      <section
        id="avisos"
        aria-labelledby="h-cat"
        style={{
          background: "var(--vm-on-dark)",
          border: "1px solid var(--vm-on-dark-muted)",
          borderRadius: "12px",
          padding: "24px",
        }}
      >
        {" "}
        <div
          style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "12px" }}
          className="vm-sb"
        >
          {" "}
          <h2 id="h-cat" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px" }}>
            Tus avisos por categoría
          </h2>{" "}
          <Link href="/cuenta/avisos" className="lnk" style={{ fontSize: "14px", textDecoration: "none" }}>
            Ver todos mis avisos →
          </Link>{" "}
        </div>{" "}
        <div
          className="g4"
          style={{ marginTop: "16px", display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "12px" }}
        >
          {" "}
          {p.categorias.map((c, i) => (
            <Fragment key={i}>
              <Link
                className="card"
                href={c.href}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  padding: "18px",
                  border: "1px solid var(--vm-on-dark-muted)",
                  borderRadius: "12px",
                  textDecoration: "none",
                  color: "var(--vm-ink)",
                }}
              >
                {" "}
                <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }} className="vm-sb">
                  <span style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px" }}>{c.nombre}</span>
                  <span className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
                    {plural(c.total, "aviso", "avisos")}
                  </span>
                </span>{" "}
                <span style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {" "}
                  {c.chips.map((x, j) => (
                    <Fragment key={j}>
                      <span style={chip(x.tono)}>{x.texto}</span>
                    </Fragment>
                  ))}{" "}
                </span>{" "}
                <span style={{ marginTop: "auto", fontSize: "14px", fontWeight: "700", color: "var(--vm-teal)" }}>
                  Gestionar →
                </span>{" "}
              </Link>
            </Fragment>
          ))}{" "}
        </div>{" "}
      </section>{" "}
    </>
  );
}
