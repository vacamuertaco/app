"use client";

import { Fragment, useState, type KeyboardEvent } from "react";
import { AlertaError, css } from "@vm/ui/diseno";
import { msg, msgCon } from "@vm/validacion";
import { empezarEmpleo } from "../(panel)/publicar/acciones";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";

/**
 * Publicar, paso 1 (Publicar.dc.html): elegir la categoría y, en Empleos, el rubro (DA-06).
 * Mismo DOM y estilos que el diseño. En esta fase solo Empleos se puede publicar: las otras tres
 * tarjetas se ven pero no se eligen ([PROPUESTA] «Muy pronto»). «Continuar» crea el borrador en
 * el servidor y lleva al formulario; si se vuelve con un borrador (`aviso`), se reusa.
 */

export interface PropsPublicar {
  barra: Omit<PropsEstructuraPanel, "children" | "actual" | "pantalla">;
  rubros: { slug: string; nombre: string }[];
  /** Avisos (no eliminados) por categoría. */
  mios: Record<string, number>;
  precios: { destacado: string; premium: string };
  duraciones: { destacado: string; premium: string };
  /** Días que dura el Simple (BackOffice › Configuración). */
  diasSimple: number;
  avisoId?: number;
  rubroInicial?: string | null;
  error?: string | null;
}

interface TarjetaCategoria {
  name: string;
  desc: string;
  examples: string;
  mine: string;
  isJob: boolean;
  isProp: boolean;
  isCar: boolean;
  isProv: boolean;
  sel: boolean;
  disabled: boolean;
  tab: number;
  pick: () => void;
  keys: (e: KeyboardEvent<HTMLButtonElement>) => void;
  style: string;
  iconBox: string;
  radio: string;
}
interface Chip {
  label: string;
  sel: boolean;
  tab: number;
  pick: () => void;
  keys: (e: KeyboardEvent<HTMLButtonElement>) => void;
  style: string;
}

const DEFS = [
  {
    id: "job",
    clave: "empleos",
    name: "Empleos",
    desc: "Buscá personal para tu operación, obra o negocio.",
    examples: "Petróleo y gas · Construcción · Transporte y logística · Administración",
    habilitada: true,
  },
  {
    id: "prop",
    clave: "inmuebles",
    name: "Inmuebles",
    desc: "Ofrecé casas, departamentos, terrenos, locales, oficinas, galpones y más.",
    examples: "Venta · Alquiler · Alquiler temporario",
    habilitada: false,
  },
  {
    id: "car",
    clave: "vehiculos",
    name: "Vehículos",
    desc: "Publicá pick-ups, camiones, combis, autos y motos, para venta o alquiler.",
    examples: "Pick-ups · Camiones · Combis y utilitarios · Autos · Motos",
    habilitada: false,
  },
  {
    id: "prov",
    clave: "servicios",
    name: "Servicios",
    desc: "Ofrecé tu oficio, tu profesión o los servicios de tu empresa.",
    examples: "Plomería · Electricidad · Salud y bienestar · Clases · Servicios para empresas",
    habilitada: false,
  },
] as const;

/** Flechas dentro de un radiogroup: mueven la selección (patrón ARIA de radio). */
function flechas(e: KeyboardEvent<HTMLButtonElement>, mover: (delta: number) => void) {
  if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    e.preventDefault();
    mover(1);
  } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
    e.preventDefault();
    mover(-1);
  }
}
function enfocarSeleccionado(e: KeyboardEvent<HTMLButtonElement>) {
  const grupo = e.currentTarget.closest('[role="radiogroup"]');
  requestAnimationFrame(() => (grupo?.querySelector('[aria-checked="true"]') as HTMLElement | null)?.focus());
}

export function VistaPublicar(p: PropsPublicar) {
  const [cat, setCat] = useState<string | null>(p.avisoId ? "job" : null);
  const [rubro, setRubro] = useState<string | null>(p.rubroInicial ?? null);
  const [enviando, setEnviando] = useState(false);

  const cats: TarjetaCategoria[] = DEFS.map((d) => {
    const sel = cat === d.id;
    const n = p.mios[d.clave] ?? 0;
    return {
      name: d.name,
      desc: d.desc,
      examples: d.examples,
      mine: !d.habilitada
        ? "Muy pronto"
        : n === 0
          ? "Todavía no tenés avisos acá"
          : `Tenés ${n} ${n === 1 ? "aviso" : "avisos"} acá`,
      isJob: d.id === "job",
      isProp: d.id === "prop",
      isCar: d.id === "car",
      isProv: d.id === "prov",
      sel,
      disabled: !d.habilitada,
      tab: d.habilitada && (sel || cat === null) ? 0 : -1,
      pick: () => {
        if (d.habilitada) setCat(d.id);
      },
      keys: (e) => flechas(e, () => setCat("job")),
      style: `text-align: left; font: inherit; color: #16232b; cursor: ${d.habilitada ? "pointer" : "not-allowed"}; padding: 22px; border-radius: 12px; background: ${sel ? "#f2fbf7" : "#ffffff"}; border: ${sel ? "2px solid #042f34" : "1px solid #b9cdd2"}; box-shadow: ${sel ? "0 6px 20px rgba(4,47,52,.12)" : "none"};`,
      iconBox: `width: 52px; height: 52px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; background: ${sel ? "#042f34" : "#e4eef0"}; color: ${sel ? "#b3f0d9" : "#042f34"};`,
      radio: `flex: 0 0 24px; width: 24px; height: 24px; border-radius: 50%; box-sizing: border-box; border: ${sel ? "7px solid #042f34" : "2px solid #9fb8be"}; background: #ffffff;`,
    };
  });

  const subs: Chip[] =
    cat === "job"
      ? p.rubros.map((r, i) => {
          const sel = rubro === r.slug;
          return {
            label: r.nombre,
            sel,
            tab: sel || (rubro === null && i === 0) ? 0 : -1,
            pick: () => setRubro(r.slug),
            keys: (e) =>
              flechas(e, (d) => {
                const k = Math.max(
                  0,
                  p.rubros.findIndex((x) => x.slug === rubro),
                );
                setRubro(p.rubros[(k + d + p.rubros.length) % p.rubros.length]!.slug);
                enfocarSeleccionado(e);
              }),
            style: `min-height: 44px; padding: 0 16px; border-radius: 999px; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; border: 1px solid ${sel ? "#042f34" : "#b9cdd2"}; background: ${sel ? "#042f34" : "#ffffff"}; color: ${sel ? "#ffffff" : "#16232b"};`,
          };
        })
      : [];

  const v = {
    cats,
    hasCat: cat !== null,
    noCat: cat === null,
    subQ: "¿En qué rubro es el puesto?",
    subs,
    ctaLabel: "Continuar con el empleo",
    precios: p.precios,
    duraciones: p.duraciones,
  };
  const avisoId = p.avisoId;

  return (
    <EstructuraPanel
      {...p.barra}
      pantalla="p-publicar"
      actual={null}
      claseMain="pmain vm-p2832"
      estiloMain={{
        padding: "28px 32px 0",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        maxWidth: "1180px",
        width: "100%",
      }}
    >
      <div>
        {" "}
        <nav
          aria-label="Ruta"
          style={{ fontSize: "14px", color: "var(--vm-slate)", display: "flex", gap: "8px", alignItems: "center" }}
        >
          {" "}
          <a href="/cuenta" style={{ color: "var(--vm-teal)" }}>
            Panel de control
          </a>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Publicar un aviso</span>{" "}
        </nav>{" "}
        <h1
          className="h1"
          style={{
            fontFamily: "var(--vm-font-display)",
            fontWeight: "800",
            fontSize: "38px",
            letterSpacing: "-0.02em",
            marginTop: "10px",
          }}
        >
          Publicar un aviso
        </h1>{" "}
        <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "4px" }}>
          {msgCon("simplePublicarIntro", { n: p.diasSimple })}
        </p>{" "}
      </div>{" "}
      {/* PASOS */}{" "}
      <ol
        aria-label="Pasos para publicar"
        className="num psteps"
        style={{
          listStyle: "none",
          margin: "0",
          padding: "0",
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "8px",
        }}
      >
        {" "}
        <li
          aria-current="step"
          style={{
            paddingTop: "10px",
            borderTop: "4px solid var(--vm-deep-teal)",
            fontSize: "14px",
            fontWeight: "700",
            color: "var(--vm-deep-teal)",
          }}
        >
          1 · Categoría
        </li>{" "}
        <li
          style={{
            paddingTop: "10px",
            borderTop: "4px solid var(--vm-line-accent)",
            fontSize: "14px",
            fontWeight: "600",
            color: "var(--vm-slate)",
          }}
        >
          2 · Datos del aviso
        </li>{" "}
        <li
          style={{
            paddingTop: "10px",
            borderTop: "4px solid var(--vm-line-accent)",
            fontSize: "14px",
            fontWeight: "600",
            color: "var(--vm-slate)",
          }}
        >
          3 · Tipo de aviso
        </li>{" "}
        <li
          style={{
            paddingTop: "10px",
            borderTop: "4px solid var(--vm-line-accent)",
            fontSize: "14px",
            fontWeight: "600",
            color: "var(--vm-slate)",
          }}
        >
          4 · Revisar y publicar
        </li>{" "}
      </ol>{" "}
      {p.error && (
        <AlertaError
          titulo="No pudimos empezar el aviso"
          texto={msg(p.error === "limite" ? "demasiadosIntentos" : "errorServidor")}
        />
      )}
      {/* CATEGORÍA */}{" "}
      <section
        id="avisos"
        aria-labelledby="h-cat"
        style={{
          background: "var(--vm-on-dark)",
          border: "1px solid var(--vm-on-dark-muted)",
          borderRadius: "12px",
          padding: "28px",
        }}
      >
        {" "}
        <h2 id="h-cat" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "24px" }}>
          ¿Qué querés publicar?
        </h2>{" "}
        <p style={{ fontSize: "15px", color: "var(--vm-slate)", marginTop: "4px" }}>
          Elegí la categoría. El formulario se adapta a lo que publicás.
        </p>{" "}
        <div
          role="radiogroup"
          aria-labelledby="h-cat"
          className="g2"
          style={{ marginTop: "20px", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" }}
        >
          {" "}
          {(v.cats ?? []).map((c: TarjetaCategoria, i: number) => (
            <Fragment key={i}>
              <button
                type="button"
                role="radio"
                aria-checked={c.sel}
                aria-disabled={c.disabled || undefined}
                onClick={c.pick}
                onKeyDown={c.keys}
                tabIndex={c.tab}
                style={css(c.style)}
              >
                {" "}
                <span
                  style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}
                  className="vm-sb"
                >
                  {" "}
                  <span style={css(c.iconBox)}>
                    {" "}
                    {c.isJob && (
                      <>
                        <svg
                          width="26"
                          height="26"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="3" y="7" width="18" height="13" rx="2"></rect>
                          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"></path>
                        </svg>
                      </>
                    )}{" "}
                    {c.isProp && (
                      <>
                        <svg
                          width="26"
                          height="26"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M3 11l9-7 9 7"></path>
                          <path d="M5 10v10h14V10"></path>
                          <path d="M10 20v-6h4v6"></path>
                        </svg>
                      </>
                    )}{" "}
                    {c.isCar && (
                      <>
                        <svg
                          width="26"
                          height="26"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M2 16v-5h9V7h5l3 4h3v5h-2"></path>
                          <path d="M5 16H2"></path>
                          <circle cx="7" cy="17" r="2"></circle>
                          <circle cx="17" cy="17" r="2"></circle>
                          <path d="M9 17h6"></path>
                        </svg>
                      </>
                    )}{" "}
                    {c.isProv && (
                      <>
                        <svg
                          width="26"
                          height="26"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"></path>
                        </svg>
                      </>
                    )}{" "}
                  </span>{" "}
                  <span aria-hidden="true" style={css(c.radio)}></span>{" "}
                </span>{" "}
                <span
                  style={{
                    display: "block",
                    marginTop: "16px",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "24px",
                    color: "var(--vm-ink)",
                  }}
                >
                  {c.name}
                </span>{" "}
                <span
                  style={{
                    display: "block",
                    marginTop: "6px",
                    fontSize: "15px",
                    lineHeight: "1.5",
                    color: "var(--vm-ink)",
                  }}
                >
                  {c.desc}
                </span>{" "}
                <span
                  style={{
                    display: "block",
                    marginTop: "10px",
                    fontSize: "13px",
                    lineHeight: "1.5",
                    color: "var(--vm-slate)",
                  }}
                >
                  {c.examples}
                </span>{" "}
                <span
                  className="num"
                  style={{
                    display: "block",
                    marginTop: "12px",
                    fontSize: "13px",
                    fontWeight: "700",
                    color: "var(--vm-teal)",
                  }}
                >
                  {c.mine}
                </span>{" "}
              </button>
            </Fragment>
          ))}{" "}
        </div>{" "}
        {/* SUBCATEGORÍA */}{" "}
        {v.hasCat && (
          <>
            <div style={{ marginTop: "24px", paddingTop: "24px", borderTop: "1px solid var(--vm-on-dark-muted)" }}>
              {" "}
              <p id="h-sub" style={{ fontSize: "16px", fontWeight: "700" }}>
                {v.subQ}
              </p>{" "}
              <div
                role="radiogroup"
                aria-labelledby="h-sub"
                style={{ marginTop: "12px", display: "flex", flexWrap: "wrap", gap: "8px" }}
              >
                {" "}
                {(v.subs ?? []).map((s: Chip, i: number) => (
                  <Fragment key={i}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={s.sel}
                      onClick={s.pick}
                      onKeyDown={s.keys}
                      tabIndex={s.tab}
                      style={css(s.style)}
                    >
                      {s.label}
                    </button>
                  </Fragment>
                ))}{" "}
              </div>{" "}
              <p style={{ fontSize: "13px", color: "var(--vm-slate)", marginTop: "10px" }}>
                Lo podés cambiar después en el formulario.
              </p>{" "}
            </div>
          </>
        )}{" "}
      </section>{" "}
      {/* TIPOS DE AVISO: VISTA PREVIA */}{" "}
      <section
        aria-labelledby="h-tipos"
        style={{
          background: "var(--vm-on-dark)",
          border: "1px solid var(--vm-on-dark-muted)",
          borderRadius: "12px",
          padding: "24px 28px",
        }}
      >
        {" "}
        <div
          style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "8px" }}
          className="vm-sb"
        >
          {" "}
          <h2 id="h-tipos" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "20px" }}>
            Tipos de aviso
          </h2>{" "}
          <p style={{ fontSize: "14px", color: "var(--vm-slate)" }}>Lo elegís en el paso 3, después de cargar los datos.</p>{" "}
        </div>{" "}
        <div
          className="g3"
          style={{ marginTop: "14px", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "12px" }}
        >
          {" "}
          <div style={{ padding: "16px 18px", border: "1px solid var(--vm-on-dark-muted)", borderRadius: "12px" }}>
            {" "}
            <p style={{ fontSize: "15px", fontWeight: "700" }}>Simple</p>{" "}
            <p
              className="num"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "22px",
                color: "var(--vm-deep-teal)",
                marginTop: "4px",
              }}
            >
              Gratis
            </p>{" "}
            <p style={{ fontSize: "13px", color: "var(--vm-slate)", marginTop: "2px" }}>{msgCon("simpleDura", { n: p.diasSimple })}</p>{" "}
          </div>{" "}
          <div style={{ padding: "16px 18px", border: "1px solid var(--vm-line-strong)", borderRadius: "12px" }}>
            {" "}
            <p style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "700" }}>
              Destacado{" "}
              <span
                style={{
                  height: "22px",
                  padding: "0 8px",
                  borderRadius: "999px",
                  background: "var(--vm-deep-teal)",
                  color: "var(--vm-on-dark)",
                  fontSize: "11px",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                Arriba de los Simple
              </span>
            </p>{" "}
            <p
              className="num"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "22px",
                color: "var(--vm-deep-teal)",
                marginTop: "4px",
              }}
            >
              {v.precios.destacado}
            </p>{" "}
            <p style={{ fontSize: "13px", color: "var(--vm-slate)", marginTop: "2px" }}>{v.duraciones.destacado}</p>{" "}
          </div>{" "}
          <div style={{ padding: "16px 18px", border: "1.5px solid var(--vm-yellow)", borderRadius: "12px" }}>
            {" "}
            <p style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "15px", fontWeight: "700" }}>
              Premium{" "}
              <span
                style={{
                  height: "22px",
                  padding: "0 8px",
                  borderRadius: "999px",
                  background: "var(--vm-yellow)",
                  color: "var(--vm-ink)",
                  fontSize: "11px",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                Primeros y en la Home
              </span>
            </p>{" "}
            <p
              className="num"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "22px",
                color: "var(--vm-deep-teal)",
                marginTop: "4px",
              }}
            >
              {v.precios.premium}
            </p>{" "}
            <p style={{ fontSize: "13px", color: "var(--vm-slate)", marginTop: "2px" }}>{v.duraciones.premium}</p>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* BARRA DE ACCIÓN */}{" "}
      <div
        className="pbar vm-sb"
        style={{
          position: "sticky",
          bottom: "0",
          zIndex: "20",
          margin: "0 -32px",
          padding: "16px 32px",
          background: "var(--vm-on-dark)",
          borderTop: "1px solid var(--vm-on-dark-muted)",
          boxShadow: "0 -6px 20px rgba(4,47,52,.08)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        {" "}
        <p style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "var(--vm-slate)" }}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--vm-teal)"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <path d="M17 21v-8H7v8M7 3v5h8"></path>
          </svg>
          Guardamos tu borrador automáticamente.
        </p>{" "}
        <form
          action={empezarEmpleo}
          onSubmit={() => setEnviando(true)}
          style={{ display: "flex", alignItems: "center", gap: "12px" }}
        >
          <input type="hidden" name="rubro" value={rubro ?? ""} />
          {avisoId && <input type="hidden" name="aviso" value={avisoId} />}{" "}
          <a href={avisoId ? "/cuenta/avisos" : "/cuenta"} className="lnk" style={{ fontSize: "15px" }}>
            Cancelar
          </a>{" "}
          {v.hasCat && (
            <>
              <button
                type="submit"
                className="btn-y"
                disabled={enviando}
                style={{
                  border: "0",
                  font: "inherit",
                  cursor: "pointer",
                  height: "52px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "0 26px",
                  borderRadius: "8px",
                  background: "var(--vm-yellow)",
                  color: "var(--vm-ink)",
                  fontWeight: "700",
                  fontSize: "16px",
                  textDecoration: "none",
                }}
              >
                {v.ctaLabel}
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6"></path>
                </svg>
              </button>
            </>
          )}{" "}
          {v.noCat && (
            <>
              <button
                type="button"
                disabled
                style={{
                  height: "52px",
                  padding: "0 26px",
                  border: "0",
                  borderRadius: "8px",
                  background: "var(--vm-mist)",
                  color: "var(--vm-slate)",
                  font: "inherit",
                  fontSize: "16px",
                  fontWeight: "700",
                  cursor: "not-allowed",
                }}
              >
                Elegí una categoría para continuar
              </button>
            </>
          )}{" "}
        </form>{" "}
      </div>{" "}
    </EstructuraPanel>
  );
}
