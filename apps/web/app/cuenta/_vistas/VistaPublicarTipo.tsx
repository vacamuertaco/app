"use client";

import Link from "next/link";
import { Fragment, useRef, useState, type KeyboardEvent } from "react";
import { css } from "@vm/ui/diseno";
import { msgCon } from "@vm/validacion";
import { guardarTipo } from "../(panel)/publicar/acciones";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";

/**
 * Publicar, paso 3 (PublicarTipo.dc.html): elegir Simple, Destacado o Premium.
 *
 * Mismo DOM y estilos que el diseño; precios y duraciones salen de `tipo_aviso` y `configuracion`.
 * Sin pagos todavía (Fase 6): se guarda el tipo elegido (`tipo_elegido_id`) y el aviso se publica
 * como Simple. El recuadro «Pagás con Mercado Pago» se reemplaza por un aviso claro de que el
 * destaque se activa cuando haya pagos ([PROPUESTA]); el total es $ 0 y el botón no dice «pagar».
 */

export interface TipoParaElegir {
  codigo: string;
  nombre: string;
  /** «Gratis» o «$ 18.000». */
  precio: string;
  /** Días del destaque; null = sin pago (el Simple: dura `diasSimple`). */
  dias: number | null;
}

export interface PropsPublicarTipo {
  barra: Omit<PropsEstructuraPanel, "children" | "actual" | "pantalla">;
  avisoId: number;
  inicial: string;
  tipos: TipoParaElegir[];
  /** Días que dura el Simple (BackOffice › Configuración). */
  diasSimple: number;
  aviso: { titulo: string; donde: string; linea: string; salario: string; confidencial: boolean; iniciales: string };
}

const BADGE: Record<string, string> = {
  simple:
    "height: 26px; padding: 0 11px; border-radius: 999px; background: var(--vm-mist); color: var(--vm-deep-teal); font-size: 13px; font-weight: 700; display: inline-flex; align-items: center;",
  destacado:
    "height: 26px; padding: 0 11px; border-radius: 999px; background: var(--vm-deep-teal); color: var(--vm-on-dark); font-size: 13px; font-weight: 700; display: inline-flex; align-items: center;",
  premium:
    "height: 26px; padding: 0 11px; border-radius: 999px; background: var(--vm-yellow); color: var(--vm-ink); font-size: 13px; font-weight: 700; display: inline-flex; align-items: center;",
};
const FEATURES: Record<string, [boolean, string][]> = {
  simple: [
    [true, "Aparece en los resultados"],
    [true, "Recibís postulaciones"],
    // T109: el texto con los días configurados lo pone el componente (simpleCaracteristica).
    [true, ""],
    [false, "Ubicación por encima de los Simple"],
    [false, "Lugar en la Home"],
  ],
  destacado: [
    [true, "Aparece en los resultados"],
    [true, "Recibís postulaciones"],
    [true, "Arriba de los avisos Simple, con etiqueta"],
    [false, "Lugar en la Home"],
  ],
  premium: [
    [true, "Aparece en los resultados"],
    [true, "Recibís postulaciones"],
    [true, "Primeros en los resultados, con borde y etiqueta"],
    [true, "Lugar en la Home, en Oportunidades destacadas"],
  ],
};

export function VistaPublicarTipo(props: PropsPublicarTipo) {
  const [plan, setPlan] = useState(
    props.tipos.some((t) => t.codigo === props.inicial) ? props.inicial : (props.tipos[0]?.codigo ?? "simple"),
  );
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const cur = props.tipos.find((t) => t.codigo === plan) ?? props.tipos[0]!;
  const dias = props.tipos.find((t) => t.dias)?.dias ?? 30;
  const plans = props.tipos.map((d) => {
    const sel = d.codigo === plan;
    const border = sel
      ? d.codigo === "premium"
        ? "2px solid var(--vm-yellow)"
        : "2px solid var(--vm-deep-teal)"
      : "1px solid var(--vm-line-accent)";
    return {
      id: d.codigo,
      name: d.nombre,
      price: d.precio,
      duration: d.dias ? `${d.dias} días desde la publicación del destaque · pago único` : msgCon("simpleGratisPorDias", { n: props.diasSimple }),
      badge: BADGE[d.codigo] ?? BADGE.simple!,
      sel,
      pick: () => setPlan(d.codigo),
      style:
        "text-align: left; font: inherit; color: var(--vm-ink); cursor: pointer; padding: 20px; border-radius: 12px; border: " +
        border +
        "; background: " +
        (sel ? "#f7fbfa" : "var(--vm-on-dark)") +
        "; box-shadow: " +
        (sel ? "0 6px 20px rgba(4,47,52,.12)" : "none") +
        ";",
      radio:
        "flex: 0 0 24px; width: 24px; height: 24px; border-radius: 50%; box-sizing: border-box; background: var(--vm-on-dark); border: " +
        (sel ? "7px solid var(--vm-deep-teal)" : "2px solid var(--vm-line-strong)") +
        ";",
      features: (FEATURES[d.codigo] ?? []).map(([ok, label]) => ({
        label: label || msgCon("simpleCaracteristica", { n: props.diasSimple }),
        mark: ok ? "✓" : "–",
        style:
          "display: flex; align-items: flex-start; gap: 8px; margin-top: 8px; font-size: 14px; line-height: 1.4; color: " +
          (ok ? "var(--vm-ink)" : "var(--vm-slate)") +
          ";",
        dot:
          "flex: 0 0 20px; height: 20px; border-radius: 50%; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; " +
          (ok
            ? "background: var(--vm-mint); color: var(--vm-deep-teal);"
            : "background: var(--vm-mist); color: var(--vm-slate);"),
      })),
    };
  });
  const teclas = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = plans.length;
    const d =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % n
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + n) % n
          : -1;
    if (d < 0) return;
    e.preventDefault();
    setPlan(plans[d]!.id);
    refs.current[d]?.focus();
  };
  const paid = cur.codigo !== "simple";
  const cardBorder =
    cur.codigo === "premium"
      ? "border: 1.5px solid var(--vm-yellow); box-shadow: 0 4px 20px rgba(4,47,52,.10);"
      : cur.codigo === "destacado"
        ? "border: 1px solid var(--vm-line-strong); box-shadow: 0 4px 20px rgba(4,47,52,.08);"
        : "border: 1px solid var(--vm-on-dark-muted);";
  const v = {
    plans,
    plan,
    avisoId: props.avisoId,
    pasoUno: `/cuenta/publicar?aviso=${props.avisoId}`,
    datos: `/cuenta/publicar/${props.avisoId}`,
    titulo: props.aviso.titulo,
    donde: ["Empleos", props.aviso.donde].filter(Boolean).join(" · "),
    linea: props.aviso.linea,
    salario: props.aviso.salario,
    confidencial: props.aviso.confidencial,
    iniciales: props.aviso.iniciales,
    planName: "Aviso " + cur.nombre,
    planCorto: cur.nombre,
    until: cur.dias ? `${cur.dias} días` : msgCon("simpleDias", { n: props.diasSimple }),
    // Sin pagos habilitados no se cobra nada: el total es $ 0 (el precio real se ve en la tarjeta).
    total: "$ 0",
    isPaid: paid,
    isFree: !paid,
    isPremium: cur.codigo === "premium",
    isDest: cur.codigo === "destacado",
    showAbove: cur.codigo !== "premium",
    showBelow: true,
    aboveText: cur.codigo === "simple" ? "Avisos Premium y Destacados" : "Avisos Premium",
    previewNote:
      cur.codigo === "premium"
        ? "Primero en la lista"
        : cur.codigo === "destacado"
          ? "Después de los Premium, antes de los Simple"
          : "Debajo de los avisos pagos, por fecha",
    cardStyle:
      "display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-radius: 12px; background: var(--vm-on-dark); " +
      cardBorder,
    ctaLabel: "Continuar: revisar y publicar",
    notaDuracion: `El destaque dura ${dias} días desde que se publica. Después el aviso vuelve a Simple y sigue publicado; te avisamos por email 3 días antes para que lo renueves.`,
  };

  return (
    <EstructuraPanel
      {...props.barra}
      pantalla="p-publicar-tipo"
      actual={null}
      claseMain="pmain vm-p2832"
      estiloMain={{
        padding: "28px 32px 0",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        maxWidth: "1240px",
        width: "100%",
      }}
    >
      <div>
        {" "}
        <nav
          aria-label="Ruta"
          style={{
            fontSize: "14px",
            color: "var(--vm-slate)",
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            alignItems: "center",
          }}
        >
          {" "}
          <Link href="/cuenta" style={{ color: "var(--vm-teal)" }}>
            Panel de control
          </Link>
          <span aria-hidden="true">›</span>
          <Link href={v.pasoUno} style={{ color: "var(--vm-teal)" }}>
            Publicar un aviso
          </Link>
          <span aria-hidden="true">›</span>
          <span aria-current="page">Tipo de aviso</span>{" "}
        </nav>{" "}
        <h1
          className="h1"
          style={{
            fontFamily: "var(--vm-font-display)",
            fontWeight: "800",
            fontSize: "36px",
            letterSpacing: "-0.02em",
            marginTop: "10px",
          }}
        >
          Elegí cómo se muestra tu aviso
        </h1>{" "}
        <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "4px" }}>
          Podés publicarlo gratis o darle más visibilidad. Si después querés cambiarlo, lo hacés desde Mis avisos.
        </p>{" "}
      </div>{" "}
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
        <li style={{ paddingTop: "10px", borderTop: "4px solid var(--vm-deep-teal)", fontSize: "14px", fontWeight: "700" }}>
          <Link href={v.pasoUno} style={{ color: "var(--vm-deep-teal)", textDecoration: "none" }}>
            ✓ Categoría
          </Link>
        </li>{" "}
        <li style={{ paddingTop: "10px", borderTop: "4px solid var(--vm-deep-teal)", fontSize: "14px", fontWeight: "700" }}>
          <Link href={v.datos} style={{ color: "var(--vm-deep-teal)", textDecoration: "none" }}>
            ✓ Datos del aviso
          </Link>
        </li>{" "}
        <li
          aria-current="step"
          style={{
            paddingTop: "10px",
            borderTop: "4px solid var(--vm-yellow)",
            fontSize: "14px",
            fontWeight: "700",
            color: "var(--vm-deep-teal)",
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
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "24px" }}>
        {" "}
        <div style={{ flex: "999 1 600px", minWidth: "0", display: "flex", flexDirection: "column", gap: "20px" }}>
          {" "}
          {/* PLANES */}{" "}
          <section
            aria-labelledby="h-planes"
            style={{
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              padding: "24px 28px",
            }}
          >
            {" "}
            <h2 id="h-planes" className="sr">
              Tipos de aviso
            </h2>{" "}
            <div
              role="radiogroup"
              aria-labelledby="h-planes"
              className="g3"
              style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "14px" }}
            >
              {" "}
              {v.plans.map((p, i) => (
                <Fragment key={p.id}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={p.sel}
                    tabIndex={p.sel ? 0 : -1}
                    onClick={p.pick}
                    onKeyDown={(e) => teclas(e, i)}
                    ref={(el) => {
                      refs.current[i] = el;
                    }}
                    style={css(p.style)}
                  >
                    {" "}
                    <span
                      style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}
                      className="vm-sb"
                    >
                      {" "}
                      <span style={css(p.badge)}>{p.name}</span> <span aria-hidden="true" style={css(p.radio)}></span>{" "}
                    </span>{" "}
                    <span
                      className="num"
                      style={{
                        display: "block",
                        marginTop: "16px",
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "30px",
                        color: "var(--vm-deep-teal)",
                      }}
                    >
                      {p.price}
                    </span>{" "}
                    <span
                      className="num"
                      style={{ display: "block", fontSize: "14px", color: "var(--vm-slate)", marginTop: "2px" }}
                    >
                      {p.duration}
                    </span>{" "}
                    <span
                      style={{
                        display: "block",
                        marginTop: "14px",
                        paddingTop: "14px",
                        borderTop: "1px solid var(--vm-on-dark-muted)",
                      }}
                    >
                      {" "}
                      {p.features.map((f, i) => (
                        <Fragment key={i}>
                          <span style={css(f.style)}>
                            <span aria-hidden="true" style={css(f.dot)}>
                              {f.mark}
                            </span>
                            {f.label}
                          </span>
                        </Fragment>
                      ))}{" "}
                    </span>{" "}
                  </button>
                </Fragment>
              ))}{" "}
            </div>{" "}
            <p style={{ fontSize: "13px", color: "var(--vm-slate)", marginTop: "14px" }}>
              Destacado y Premium se pagan una sola vez por aviso. No es una suscripción y no se renuevan solos.
            </p>{" "}
          </section>{" "}
          {/* VISTA PREVIA */}{" "}
          <section
            aria-labelledby="h-prev"
            style={{
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              padding: "24px 28px",
            }}
          >
            {" "}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: "8px",
              }}
              className="vm-sb"
            >
              {" "}
              <h2 id="h-prev" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "20px" }}>
                Así se ve en los resultados
              </h2>{" "}
              <p style={{ fontSize: "14px", color: "var(--vm-slate)" }}>{v.previewNote}</p>{" "}
            </div>{" "}
            <div
              style={{
                marginTop: "16px",
                padding: "16px",
                borderRadius: "12px",
                background: "var(--vm-mist)",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              {" "}
              {v.showAbove && (
                <>
                  <div
                    aria-hidden="true"
                    style={{
                      height: "64px",
                      borderRadius: "10px",
                      background: "var(--vm-on-dark)",
                      border: "1px dashed var(--vm-line-accent)",
                      display: "flex",
                      alignItems: "center",
                      padding: "0 16px",
                      fontSize: "13px",
                      color: "var(--vm-slate)",
                    }}
                  >
                    {v.aboveText}
                  </div>
                </>
              )}{" "}
              <article style={css(v.cardStyle)}>
                {" "}
                {v.confidencial ? (
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "0 0 52px",
                      height: "52px",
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
                    >
                      <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>
                    </svg>
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "0 0 52px",
                      height: "52px",
                      borderRadius: "12px",
                      background: "var(--vm-deep-teal)",
                      color: "var(--vm-mint)",
                      fontFamily: "var(--vm-font-display)",
                      fontWeight: "800",
                      fontSize: "17px",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {v.iniciales}
                  </span>
                )}{" "}
                <div style={{ flex: "1", minWidth: "0" }}>
                  {" "}
                  <p style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
                    {" "}
                    {v.isPremium && (
                      <>
                        <span
                          style={{
                            height: "24px",
                            padding: "0 9px",
                            borderRadius: "999px",
                            background: "var(--vm-yellow)",
                            color: "var(--vm-ink)",
                            fontSize: "12px",
                            fontWeight: "700",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          Premium
                        </span>
                      </>
                    )}{" "}
                    {v.isDest && (
                      <>
                        <span
                          style={{
                            height: "24px",
                            padding: "0 9px",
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
                    <span style={{ fontSize: "13px", color: "var(--vm-slate)" }}>hoy</span>{" "}
                  </p>{" "}
                  <p
                    style={{
                      fontFamily: "var(--vm-font-display)",
                      fontWeight: "700",
                      fontSize: "19px",
                      color: "var(--vm-deep-teal)",
                      marginTop: "4px",
                    }}
                  >
                    {v.titulo}
                  </p>{" "}
                  <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "2px" }}>{v.linea}</p>{" "}
                </div>{" "}
                <span className="num hide-mob" style={{ fontWeight: "700", fontSize: "16px", whiteSpace: "nowrap" }}>
                  {v.salario}
                </span>{" "}
              </article>{" "}
              {v.showBelow && (
                <>
                  <div
                    aria-hidden="true"
                    style={{
                      height: "64px",
                      borderRadius: "10px",
                      background: "var(--vm-on-dark)",
                      border: "1px dashed var(--vm-line-accent)",
                      display: "flex",
                      alignItems: "center",
                      padding: "0 16px",
                      fontSize: "13px",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Otros avisos
                  </div>
                </>
              )}{" "}
            </div>{" "}
          </section>{" "}
        </div>{" "}
        {/* RESUMEN */}{" "}
        <aside
          className="pvw vm-sticky"
          aria-label="Resumen"
          style={{
            flex: "1 1 340px",
            maxWidth: "380px",
            position: "sticky",
            top: "24px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          {" "}
          <div
            style={{
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              boxShadow: "0 4px 20px rgba(4,47,52,.08)",
              overflow: "hidden",
            }}
          >
            {" "}
            <div style={{ padding: "20px 22px", borderBottom: "1px solid var(--vm-on-dark-muted)" }}>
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
                Tu aviso
              </p>{" "}
              <p style={{ fontSize: "16px", fontWeight: "700", marginTop: "6px" }}>{v.titulo}</p>{" "}
              <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "2px" }}>{v.donde}</p>{" "}
              <Link href={v.datos} className="lnk" style={{ display: "inline-block", marginTop: "8px", fontSize: "14px" }}>
                Editar datos
              </Link>{" "}
            </div>{" "}
            <dl
              className="num"
              style={{
                margin: "0",
                padding: "16px 22px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                fontSize: "15px",
              }}
            >
              {" "}
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                <dt style={{ color: "var(--vm-slate)" }}>Tipo de aviso</dt>
                <dd style={{ margin: "0", fontWeight: "700" }}>{v.planName}</dd>
              </div>{" "}
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                <dt style={{ color: "var(--vm-slate)" }}>Duración</dt>
                <dd style={{ margin: "0", fontWeight: "600", textAlign: "right" }}>{v.until}</dd>
              </div>{" "}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  paddingTop: "12px",
                  borderTop: "1px solid var(--vm-on-dark-muted)",
                  fontSize: "18px",
                }}
                className="vm-sb"
              >
                <dt style={{ fontWeight: "700" }}>Total</dt>
                <dd
                  style={{
                    margin: "0",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    color: "var(--vm-deep-teal)",
                  }}
                >
                  {v.total}
                </dd>
              </div>{" "}
            </dl>{" "}
            {v.isPaid && (
              <>
                <div
                  style={{
                    margin: "0 22px 20px",
                    padding: "14px 16px",
                    borderRadius: "10px",
                    background: "var(--vm-mist)",
                    fontSize: "14px",
                    lineHeight: "1.5",
                  }}
                >
                  {" "}
                  <p style={{ fontWeight: "700" }}>El destaque se activa cuando habilitemos los pagos</p>{" "}
                  <p style={{ color: "var(--vm-slate)", marginTop: "4px" }}>
                    {msgCon("simpleTipoPago", { n: props.diasSimple })}{" "}
                    {v.planCorto}.
                  </p>{" "}
                </div>
              </>
            )}{" "}
            {v.isFree && (
              <>
                <div
                  style={{
                    margin: "0 22px 20px",
                    padding: "14px 16px",
                    borderRadius: "10px",
                    background: "var(--vm-mint)",
                    color: "var(--vm-deep-teal)",
                    fontSize: "14px",
                    lineHeight: "1.5",
                  }}
                >
                  {" "}
                  <p style={{ fontWeight: "700" }}>Se publica al instante</p>{" "}
                  <p style={{ marginTop: "4px" }}>
                    {msgCon("simpleTipoGratis", { n: props.diasSimple })}
                  </p>{" "}
                </div>
              </>
            )}{" "}
          </div>{" "}
          <p style={{ fontSize: "13px", lineHeight: "1.5", color: "var(--vm-slate)", padding: "0 4px" }}>{v.notaDuracion}</p>{" "}
        </aside>{" "}
      </div>{" "}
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
        <p className="num" style={{ fontSize: "15px", color: "var(--vm-ink)" }}>
          <strong>{v.planName}</strong> · {v.total}
        </p>{" "}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {" "}
          <Link
            href={v.datos}
            className="btn-g"
            style={{
              height: "52px",
              display: "inline-flex",
              alignItems: "center",
              padding: "0 20px",
              borderRadius: "8px",
              border: "1.5px solid var(--vm-deep-teal)",
              color: "var(--vm-deep-teal)",
              fontWeight: "700",
              fontSize: "15px",
              textDecoration: "none",
            }}
          >
            Volver
          </Link>{" "}
          <button
            type="submit"
            form="form-tipo"
            className="btn-y"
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
          </button>{" "}
        </div>{" "}
        <form id="form-tipo" action={guardarTipo} hidden>
          <input type="hidden" name="aviso" value={v.avisoId} />
          <input type="hidden" name="tipo" value={v.plan} />
        </form>
      </div>{" "}
    </EstructuraPanel>
  );
}
