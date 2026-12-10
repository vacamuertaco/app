"use client";

import { Fragment, useState, useTransition, type FormEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { css } from "@vm/ui/diseno";
import { ETIQUETAS_ORDEN, ORDENES, escribirFiltros, type FiltrosEmpleo, type Orden } from "@/lib/listados/filtros";
import { RUTA_EMPLEOS } from "@/lib/listados/rutas";
import type { Chip, GrupoFiltro, TarjetaEmpleo } from "@/lib/listados/vista";
import { CAJA_CON_LOGO, LogoEmpresa } from "../../_componentes/LogoEmpresa";

/**
 * Listado de Empleos (docs/design/vacamuerta-diseno/pantallas/Empleos.dc.html): banda de búsqueda,
 * filtros (columna en escritorio, hoja en celular) y resultados. Mismo DOM y estilos que el diseño.
 * Los filtros viven en la URL: cada cambio navega (sin recargar ni subir el scroll) y, mientras
 * llega la respuesta, se muestra el estado «cargando» del diseño.
 *
 * Desvíos declarados: sin espacio de publicidad (F-13); la tarjeta no tiene «Guardar» (no hay
 * guardados todavía) y su botón dice «Ver aviso» (postularse es la Fase 5).
 */

export interface ProvinciaBusqueda {
  nombre: string;
  localidades: { slug: string; etiqueta: string }[];
}

export interface PropsVistaEmpleos {
  filtros: FiltrosEmpleo;
  provincias: ProvinciaBusqueda[];
  grupos: GrupoFiltro[];
  chips: Chip[];
  total: number;
  mostrando: string;
  tarjetas: TarjetaEmpleo[];
  /** Query de la página siguiente, o null si no hay más. */
  siguiente: string | null;
  /** «cargando» se usa también mientras llega una navegación (useTransition). */
  estado: "lista" | "vacio" | "error" | "cargando";
  hrefPublicar: string;
}

const href = (query: string) => (query ? `${RUTA_EMPLEOS}?${query}` : RUTA_EMPLEOS);

const sLegend = {
  padding: "0",
  fontSize: "13px",
  fontWeight: "700",
  letterSpacing: ".05em",
  textTransform: "uppercase",
  color: "var(--vm-deep-teal)",
  marginBottom: "10px",
  float: "left",
  width: "100%",
} as const;

const sFieldset = {
  border: "0",
  margin: "0",
  padding: "20px 0 0",
  borderTop: "1px solid #c9dade",
  display: "flex",
  flexDirection: "column",
  gap: "2px",
} as const;

const sIconoLi = { display: "inline-flex", alignItems: "center", gap: "7px" } as const;

function Icono({ children, tamano = 16 }: { children: React.ReactNode; tamano?: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--vm-slate)"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function Cruz() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18"></path>
    </svg>
  );
}

function Grupos({
  grupos,
  abiertos,
  abrir,
  ir,
  prefijo,
}: {
  grupos: GrupoFiltro[];
  abiertos: Set<string>;
  abrir: (clave: string) => void;
  ir: (query: string) => void;
  prefijo: string;
}) {
  return (
    <>
      {grupos.map((g) => {
        const todas = g.visibles === 0 || abiertos.has(g.clave);
        const opts = todas ? g.opts : g.opts.slice(0, g.visibles);
        const resto = g.opts.length - opts.length;
        return (
          <Fragment key={g.clave}>
            <fieldset style={sFieldset}>
              {" "}
              <legend style={sLegend}>{g.title}</legend>{" "}
              {opts.map((o) => (
                <Fragment key={o.valor}>
                  <label className="opt" style={css(o.disabled ? "color: #41565e; cursor: default" : "")}>
                    {" "}
                    <input
                      type={g.kind}
                      name={`${prefijo}-${g.clave}`}
                      checked={o.checked}
                      disabled={o.disabled}
                      onChange={() => ir(o.href)}
                    />{" "}
                    <span style={{ flex: "1", lineHeight: "1.35" }}>{o.label}</span>{" "}
                    <span className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
                      {o.count}
                    </span>{" "}
                  </label>
                </Fragment>
              ))}{" "}
              {resto > 0 && (
                <>
                  <a
                    href="#mas"
                    className="lnk"
                    style={{ fontSize: "14px", marginTop: "6px" }}
                    onClick={(e) => {
                      e.preventDefault();
                      abrir(g.clave);
                    }}
                  >
                    {`Ver más (${resto})`}
                  </a>
                </>
              )}{" "}
            </fieldset>
          </Fragment>
        );
      })}
    </>
  );
}

function Esqueleto() {
  return (
    <div
      style={{
        padding: "24px",
        border: "1px solid var(--vm-on-dark-muted)",
        borderRadius: "12px",
        background: "var(--vm-on-dark)",
        display: "grid",
        gridTemplateColumns: "56px minmax(0, 1fr)",
        gap: "20px",
      }}
    >
      <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "12px" }}></span>
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <span className="sk" style={{ width: "30%", height: "14px" }}></span>
        <span className="sk" style={{ width: "70%", height: "22px" }}></span>
        <span className="sk" style={{ width: "45%", height: "14px" }}></span>
        <span className="sk" style={{ width: "60%", height: "14px" }}></span>
      </div>
    </div>
  );
}

function Tarjeta({ j }: { j: TarjetaEmpleo }) {
  return (
    <article className="card jobrow" style={css(j.cardStyle)}>
      {" "}
      {j.confidencial && (
        <>
          <span
            title="Empresa confidencial"
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "12px",
              background: "var(--vm-mist)",
              color: "var(--vm-slate)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg
              width="24"
              height="24"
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
        </>
      )}{" "}
      {!j.confidencial && (
        <>
          <span aria-hidden="true" style={j.logo ? { ...css(j.logoStyle), ...CAJA_CON_LOGO } : css(j.logoStyle)}>
            {j.logo ? <LogoEmpresa src={j.logo} /> : j.iniciales}
          </span>
        </>
      )}{" "}
      <div style={{ minWidth: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
        {" "}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          {" "}
          {j.destaque === "premium" && (
            <>
              <span
                style={{
                  height: "24px",
                  padding: "0 10px",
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
              </span>
            </>
          )}{" "}
          {j.destaque === "destacado" && (
            <>
              <span
                style={{
                  height: "24px",
                  padding: "0 10px",
                  borderRadius: "999px",
                  background: "var(--vm-deep-teal)",
                  color: "var(--vm-on-dark)",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                Destacado
              </span>
            </>
          )}{" "}
          <span className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
            {j.fechas}
          </span>{" "}
        </div>{" "}
        <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "20px", lineHeight: "1.25" }}>
          <Link className="ttl stretch" href={j.href}>
            {j.titulo}
          </Link>
        </h3>{" "}
        <p
          style={{
            fontSize: "15px",
            color: "var(--vm-slate)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "8px",
          }}
        >
          {j.empresa}{" "}
        </p>{" "}
        <ul
          style={{
            listStyle: "none",
            margin: "8px 0 0",
            padding: "0",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 22px",
            fontSize: "14px",
            color: "var(--vm-slate)",
          }}
        >
          {" "}
          <li style={sIconoLi}>
            <Icono>
              <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
              <circle cx="12" cy="10" r="2.5"></circle>
            </Icono>
            <span>{j.lugar}</span>
          </li>{" "}
          <li style={sIconoLi}>
            <Icono>
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M12 7v5l3 2"></path>
            </Icono>
            <span>{j.jornada}</span>
          </li>{" "}
          {j.modo && (
            <li style={sIconoLi}>
              <Icono>
                <rect x="3" y="7" width="18" height="13" rx="2"></rect>
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </Icono>
              <span>{j.modo}</span>
            </li>
          )}{" "}
          {j.nivel && (
            <>
              <li style={sIconoLi}>
                <Icono>
                  <path d="M4 20V14M10 20V9M16 20V4M2 20h20"></path>
                </Icono>
                <span>{j.nivel}</span>
              </li>
            </>
          )}{" "}
        </ul>{" "}
      </div>{" "}
      <div
        className="jobside lift vm-sb"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "14px",
          minHeight: "100%",
        }}
      >
        {" "}
        <div style={{ textAlign: "right" }}>
          {" "}
          <p
            style={{
              fontSize: "12px",
              fontWeight: "600",
              letterSpacing: ".04em",
              textTransform: "uppercase",
              color: "var(--vm-slate)",
            }}
          >
            Salario
          </p>{" "}
          <p className="num" style={css(j.salaryStyle)}>
            {j.salario}
          </p>{" "}
        </div>{" "}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {" "}
          <Link
            className="btn-d"
            href={j.href}
            tabIndex={-1}
            aria-hidden="true"
            style={{
              height: "44px",
              display: "inline-flex",
              alignItems: "center",
              padding: "0 20px",
              borderRadius: "8px",
              background: "var(--vm-deep-teal)",
              color: "var(--vm-on-dark)",
              fontWeight: "700",
              fontSize: "15px",
              textDecoration: "none",
            }}
          >
            Ver aviso
          </Link>{" "}
        </div>{" "}
      </div>{" "}
    </article>
  );
}

export function VistaEmpleos(p: PropsVistaEmpleos) {
  const router = useRouter();
  const [navegando, iniciar] = useTransition();
  const cargando = navegando || p.estado === "cargando";
  const [hoja, setHoja] = useState(false);
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set());
  const [reintento, setReintento] = useState(false);
  const f = p.filtros;
  const unaLocalidad = f.listas.localidad.length === 1 ? f.listas.localidad[0]! : "";

  const ir = (query: string) => iniciar(() => router.push(href(query), { scroll: false }));
  const abrir = (clave: string) => setAbiertos((a) => new Set(a).add(clave));
  const borrar = () => ir("");

  const buscar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const q = String(datos.get("q") ?? "");
    const localidad = String(datos.get("localidad") ?? "");
    // La localidad del buscador reemplaza a las elegidas solo si se tocó (con varias elegidas, el
    // selector muestra «Toda la cuenca» y no las borra).
    const listas = localidad !== unaLocalidad ? { ...f.listas, localidad: localidad ? [localidad] : [] } : f.listas;
    ir(escribirFiltros({ ...f, q, listas, pagina: 1 }));
  };
  const ordenar = (orden: Orden) => ir(escribirFiltros({ ...f, orden, pagina: 1 }));
  const reintentar = () => {
    setReintento(true);
    iniciar(() => {
      router.refresh();
      setReintento(false);
    });
  };

  const n = p.chips.length;
  const verResultados = p.total === 1 ? "Ver 1 resultado" : `Ver ${p.total} resultados`;
  const mostrarLista = p.estado === "lista" && !cargando;
  const mostrarVacio = p.estado === "vacio" && !cargando;
  const mostrarError = p.estado === "error" && !cargando && !reintento;
  const hayFiltros = n > 0;

  return (
    <>
      {hoja &&
        createPortal(
          <div className="only-mob" style={{ position: "sticky", top: "0", zIndex: "60", height: "0" }}>
            {" "}
            <button
              type="button"
              className="scrim"
              aria-label="Cerrar filtros"
              onClick={() => setHoja(false)}
              style={{
                position: "absolute",
                left: "0",
                right: "0",
                top: "0",
                height: "100vh",
                border: "0",
                padding: "0",
                background: "rgba(4,47,52,.55)",
                cursor: "pointer",
              }}
            ></button>{" "}
            <div
              id="hoja-filtros"
              className="so"
              role="dialog"
              aria-labelledby="hoja-tit"
              style={{
                position: "absolute",
                top: "0",
                right: "0",
                height: "100vh",
                width: "min(420px, 100%)",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                background: "var(--vm-on-dark)",
                boxShadow: "-16px 0 48px rgba(4,47,52,.28)",
              }}
            >
              {" "}
              <div style={{ flex: "0 0 auto", padding: "10px 16px 8px", borderBottom: "1px solid var(--vm-on-dark-muted)" }}>
                {" "}
                <div
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
                  className="vm-sb"
                >
                  {" "}
                  <h2 id="hoja-tit" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "20px" }}>
                    Filtros
                  </h2>{" "}
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <button type="button" className="linkbtn" onClick={borrar}>
                      Borrar filtros
                    </button>
                    <button
                      type="button"
                      aria-label="Cerrar filtros"
                      onClick={() => setHoja(false)}
                      style={{
                        width: "44px",
                        height: "44px",
                        border: "0",
                        borderRadius: "8px",
                        background: "var(--vm-mist)",
                        color: "var(--vm-deep-teal)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                      }}
                    >
                      <Cruz />
                    </button>
                  </div>{" "}
                </div>{" "}
              </div>{" "}
              <div
                style={{
                  flex: "1 1 auto",
                  overflowY: "auto",
                  padding: "4px 16px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                {" "}
                <Grupos grupos={p.grupos} abiertos={abiertos} abrir={abrir} ir={ir} prefijo="hoja" />{" "}
              </div>{" "}
              <div style={{ flex: "0 0 auto", padding: "12px 16px 16px", borderTop: "1px solid var(--vm-on-dark-muted)" }}>
                {" "}
                <button
                  type="button"
                  className="btn-y"
                  onClick={() => setHoja(false)}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 22px",
                    border: "0",
                    borderRadius: "8px",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    font: "inherit",
                    fontWeight: "700",
                    textDecoration: "none",
                    cursor: "pointer",
                    width: "100%",
                    height: "52px",
                    fontSize: "16px",
                  }}
                >
                  {verResultados}
                </button>{" "}
              </div>{" "}
            </div>{" "}
          </div>,
          document.getElementById("vm-capa") ?? document.body,
        )}{" "}
      {/* BANDA DE BÚSQUEDA */}{" "}
      <section
        className="hero-bg"
        style={{ position: "relative", color: "var(--vm-on-dark)", padding: "36px 0 40px", overflow: "hidden" }}
      >
        {" "}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0",
            background:
              "linear-gradient(90deg, rgba(4,47,52,.96) 0%, rgba(4,47,52,.9) 45%, rgba(4,47,52,.7) 75%, rgba(4,47,52,.55) 100%)",
          }}
        ></div>{" "}
        <div style={{ position: "relative", maxWidth: "1268px", margin: "0 auto", padding: "0 24px" }} className="vm-w1268">
          {" "}
          <nav
            aria-label="Ruta"
            style={{ fontSize: "14px", color: "rgba(255,255,255,.9)", display: "flex", gap: "8px", alignItems: "center" }}
          >
            {" "}
            <Link href="/" style={{ color: "var(--vm-on-dark)" }}>
              Inicio
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Empleos</span>{" "}
          </nav>{" "}
          <div
            style={{
              marginTop: "14px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "16px",
            }}
            className="vm-sb"
          >
            {" "}
            <div>
              {" "}
              <h1
                className="h1 hero-txt"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "800",
                  fontSize: "40px",
                  lineHeight: "1.08",
                  letterSpacing: "-0.02em",
                }}
              >
                Empleos en Vaca Muerta
              </h1>{" "}
              <p className="hero-txt" style={{ fontSize: "17px", color: "rgba(255,255,255,.94)", marginTop: "8px" }}>
                Buscá empleo en Añelo, Neuquén y toda la cuenca.
              </p>{" "}
            </div>{" "}
          </div>{" "}
          <form
            role="search"
            className="srch"
            action={RUTA_EMPLEOS}
            method="get"
            onSubmit={buscar}
            key={`${f.q}|${unaLocalidad}`}
            style={{
              marginTop: "24px",
              maxWidth: "1000px",
              background: "var(--vm-on-dark)",
              borderRadius: "12px",
              padding: "10px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              boxShadow: "0 18px 48px rgba(0,0,0,.28)",
            }}
          >
            {" "}
            <label
              style={{
                flex: "1 1 auto",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                height: "52px",
                padding: "0 16px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "8px",
                color: "var(--vm-slate-2)",
              }}
            >
              {" "}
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
                <circle cx="11" cy="11" r="7"></circle>
                <path d="M20 20l-4-4"></path>
              </svg>{" "}
              <span className="sr">Puesto, empresa o rubro</span>{" "}
              <input
                type="search"
                name="q"
                defaultValue={f.q}
                maxLength={100}
                placeholder="Qué puesto buscás: soldador, chofer, electricista…"
                style={{
                  flex: "1",
                  border: "0",
                  font: "inherit",
                  fontSize: "16px",
                  color: "var(--vm-ink)",
                  background: "transparent",
                  minWidth: "0",
                }}
              />{" "}
            </label>{" "}
            <label
              style={{
                flex: "0 0 260px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                height: "52px",
                padding: "0 14px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "8px",
                color: "var(--vm-slate-2)",
              }}
            >
              {" "}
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
                <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
                <circle cx="12" cy="10" r="2.5"></circle>
              </svg>{" "}
              <span className="sr">Ubicación</span>{" "}
              <select
                name="localidad"
                defaultValue={unaLocalidad}
                style={{
                  flex: "1",
                  border: "0",
                  font: "inherit",
                  fontSize: "16px",
                  color: "var(--vm-ink)",
                  background: "transparent",
                  minWidth: "0",
                }}
              >
                <option value="">Toda la cuenca</option>
                {p.provincias.map((prov) => (
                  <optgroup key={prov.nombre} label={prov.nombre}>
                    {prov.localidades.map((l) => (
                      <option key={l.slug} value={l.slug}>
                        {l.etiqueta}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>{" "}
            </label>{" "}
            <button
              type="submit"
              className="btn-y"
              style={{
                flex: "0 0 auto",
                height: "52px",
                padding: "0 30px",
                border: "0",
                borderRadius: "8px",
                background: "var(--vm-yellow)",
                color: "var(--vm-ink)",
                font: "inherit",
                fontSize: "16px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              Buscar
            </button>{" "}
          </form>{" "}
        </div>{" "}
      </section>{" "}
      {/* CUERPO: FILTROS + RESULTADOS */}{" "}
      <main
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "40px 24px 80px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          gap: "32px",
        }}
        className="vm-w1268"
      >
        {" "}
        {/* FILTROS */}{" "}
        <button
          type="button"
          className="only-mob"
          onClick={() => setHoja(true)}
          aria-expanded={hoja ? "true" : "false"}
          aria-controls="hoja-filtros"
          style={{
            flex: "1 1 100%",
            height: "48px",
            border: "1.5px solid var(--vm-deep-teal)",
            borderRadius: "8px",
            background: "var(--vm-on-dark)",
            color: "var(--vm-deep-teal)",
            font: "inherit",
            fontSize: "15px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          {n ? `Filtros (${n})` : "Filtros"}
        </button>{" "}
        <aside
          id="filtros"
          className="filters "
          aria-label="Filtrar empleos"
          style={{ flex: "1 1 300px", maxWidth: "300px", display: "flex", flexDirection: "column", gap: "24px" }}
        >
          {" "}
          <div
            style={{
              background: "var(--vm-mist)",
              borderRadius: "12px",
              padding: "24px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            {" "}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }} className="vm-sb">
              {" "}
              <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "20px" }}>Filtrar empleos</h2>{" "}
              <button type="button" className="linkbtn" onClick={borrar}>
                Borrar filtros
              </button>{" "}
            </div>{" "}
            <Grupos grupos={p.grupos} abiertos={abiertos} abrir={abrir} ir={ir} prefijo="col" />{" "}
          </div>{" "}
        </aside>{" "}
        {/* RESULTADOS */}{" "}
        <section
          aria-label="Resultados"
          style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}
        >
          {" "}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
              paddingBottom: "8px",
            }}
            className="vm-sb"
          >
            {" "}
            <div>
              {" "}
              <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "26px", letterSpacing: "-0.01em" }}>
                {p.estado === "error" ? (
                  "Empleos en Vaca Muerta"
                ) : (
                  <>
                    <span className="num">{p.total}</span> {p.total === 1 ? "empleo" : "empleos"} en Vaca Muerta
                  </>
                )}
              </h2>{" "}
              {p.mostrando && p.estado !== "error" && (
                <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "4px" }}>
                  {p.mostrando}
                </p>
              )}{" "}
            </div>{" "}
            <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", color: "var(--vm-slate)" }}>
              Ordenar por{" "}
              <select
                value={f.orden}
                onChange={(e) => ordenar(e.target.value as Orden)}
                style={{
                  height: "44px",
                  padding: "0 12px",
                  border: "1px solid var(--vm-on-dark-muted)",
                  borderRadius: "8px",
                  font: "inherit",
                  fontSize: "14px",
                  fontWeight: "600",
                  color: "var(--vm-ink)",
                  background: "var(--vm-on-dark)",
                }}
              >
                {ORDENES.map((o) => (
                  <option key={o} value={o}>
                    {ETIQUETAS_ORDEN[o]}
                  </option>
                ))}
              </select>{" "}
            </label>{" "}
          </div>{" "}
          {hayFiltros && p.estado !== "error" && (
            <>
              <div aria-label="Filtros activos" role="group" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                {" "}
                {p.chips.map((c) => (
                  <Fragment key={c.href + c.label}>
                    <button type="button" className="chipx" onClick={() => ir(c.href)} aria-label={`Quitar filtro ${c.label}`}>
                      {c.label}
                      <span>
                        <Cruz />
                      </span>
                    </button>
                  </Fragment>
                ))}{" "}
                <button type="button" className="linkbtn" onClick={borrar}>
                  Borrar filtros
                </button>{" "}
              </div>
            </>
          )}{" "}
          {mostrarLista && (
            <>
              {p.tarjetas.map((j) => (
                <Fragment key={j.id}>
                  <Tarjeta j={j} />
                </Fragment>
              ))}
              <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                {" "}
                {p.siguiente !== null && (
                  <Link
                    className="btn-g"
                    href={href(p.siguiente)}
                    scroll={false}
                    onClick={(e) => {
                      e.preventDefault();
                      ir(p.siguiente!);
                    }}
                    style={{
                      height: "48px",
                      display: "inline-flex",
                      alignItems: "center",
                      padding: "0 28px",
                      borderRadius: "8px",
                      border: "1.5px solid var(--vm-deep-teal)",
                      color: "var(--vm-deep-teal)",
                      fontWeight: "700",
                      fontSize: "15px",
                      textDecoration: "none",
                    }}
                  >
                    Mostrar más avisos
                  </Link>
                )}{" "}
                <p className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
                  {`Viste ${p.tarjetas.length} de ${p.total} avisos`}
                </p>{" "}
              </div>
            </>
          )}{" "}
          {mostrarVacio && (
            <>
              <div
                role="status"
                style={{
                  padding: "48px 24px",
                  border: "1px dashed var(--vm-line-strong)",
                  borderRadius: "12px",
                  background: "var(--vm-surface-alt)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                  textAlign: "center",
                }}
              >
                {" "}
                <span
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    background: "var(--vm-mist)",
                    color: "var(--vm-deep-teal)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7"></circle>
                    <path d="M20 20l-4-4"></path>
                    <path d="M8 11h6"></path>
                  </svg>
                </span>{" "}
                <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", color: "var(--vm-ink)" }}>
                  {hayFiltros ? "No encontramos empleos con estos filtros" : "Todavía no hay empleos publicados"}
                </h3>{" "}
                <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "480px" }}>
                  {hayFiltros
                    ? "Probá quitar algún filtro o buscar en toda la cuenca. Si ofrecés lo que buscás, publicalo y que te encuentren."
                    : "Volvé en unos días. Si ofrecés empleo, publicalo y que te encuentren."}
                </p>{" "}
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "4px" }}>
                  {" "}
                  {hayFiltros && (
                    <button
                      type="button"
                      className="btn-g"
                      onClick={borrar}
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
                      Borrar filtros
                    </button>
                  )}{" "}
                  <Link
                    className="btn-y"
                    href={p.hrefPublicar}
                    style={{
                      height: "48px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "0 22px",
                      border: "0",
                      borderRadius: "8px",
                      background: "var(--vm-yellow)",
                      color: "var(--vm-ink)",
                      font: "inherit",
                      fontSize: "15px",
                      fontWeight: "700",
                      textDecoration: "none",
                      cursor: "pointer",
                    }}
                  >
                    Publicar un aviso
                  </Link>{" "}
                </div>{" "}
              </div>
            </>
          )}{" "}
          {cargando && (
            <>
              <div aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {" "}
                <p className="sr" role="status">
                  Cargando avisos…
                </p>{" "}
                <Esqueleto /> <Esqueleto /> <Esqueleto />{" "}
              </div>
            </>
          )}{" "}
          {mostrarError && (
            <>
              <div
                role="alert"
                style={{
                  padding: "40px 24px",
                  borderRadius: "12px",
                  border: "1px solid var(--vm-danger-border)",
                  background: "var(--vm-danger-soft)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                  textAlign: "center",
                }}
              >
                {" "}
                <span
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    background: "var(--vm-danger-bg)",
                    color: "var(--vm-danger)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9"></circle>
                    <path d="M12 7v6M12 16.5v.5"></path>
                  </svg>
                </span>{" "}
                <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", color: "var(--vm-ink)" }}>
                  No pudimos cargar los avisos
                </h3>{" "}
                <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "460px" }}>
                  Revisá tu conexión y probá de nuevo. Tus filtros se mantienen.
                </p>{" "}
                <button
                  type="button"
                  className="btn-y"
                  onClick={reintentar}
                  style={{
                    height: "48px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 22px",
                    border: "0",
                    borderRadius: "8px",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    font: "inherit",
                    fontSize: "15px",
                    fontWeight: "700",
                    textDecoration: "none",
                    cursor: "pointer",
                  }}
                >
                  Reintentar
                </button>{" "}
              </div>
            </>
          )}{" "}
        </section>{" "}
      </main>
    </>
  );
}
