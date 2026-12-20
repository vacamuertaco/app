"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { publicar } from "../(panel)/publicar/acciones";
import type { EstadoPaso } from "../(panel)/publicar/tipos";
import { msgCon } from "@vm/validacion";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";

/**
 * Publicar, paso 4 (PublicarRevisar.dc.html, estado «revisar»): el aviso completo, el resumen del
 * tipo y la confirmación de las reglas. «Publicar aviso» llama a la acción `publicar` (instantáneo,
 * F-01). Sin pagos (Fase 6): el aviso sale como Simple aunque se haya elegido Destacado o Premium,
 * y eso se dice con claridad ([PROPUESTA]); no hay checkout ni etiquetas de destaque.
 * La descripción llega saneada desde el servidor (packages/validacion/src/html.ts).
 */

export interface PropsPublicarRevisar {
  barra: Omit<PropsEstructuraPanel, "children" | "actual" | "pantalla">;
  avisoId: number;
  aviso: {
    titulo: string;
    cabecera: string;
    confidencial: boolean;
    iniciales: string;
    nivel: string;
    vacantes: string;
    jornada: string;
    diagrama: string;
    localidad: string;
    salario: string;
    descripcionHtml: string;
    tareas: string[];
    requisitos: string[];
    beneficios: string[];
    postulacion: string;
    preguntas: string;
  };
  /** Tipo elegido en el paso 3 (código y nombre). */
  tipo: { codigo: string; nombre: string };
  /** Días que dura el Simple (BackOffice › Configuración). */
  diasSimple: number;
}

export function VistaPublicarRevisar(props: PropsPublicarRevisar) {
  const [estado, accion, enviando] = useActionState<EstadoPaso, FormData>(publicar, {});
  const [agreed, setAgreed] = useState(false);
  const alerta = useRef<HTMLDivElement>(null);
  const errTerminos = estado.errores?.terminos;
  useEffect(() => {
    if (estado.mensaje) alerta.current?.focus();
    else if (estado.errores?.terminos) document.querySelector<HTMLInputElement>('input[name="terminos"]')?.focus();
  }, [estado]);

  const paid = props.tipo.codigo !== "simple";
  const id = props.avisoId;
  const v = {
    ...props.aviso,
    pasoUno: `/cuenta/publicar?aviso=${id}`,
    datos: `/cuenta/publicar/${id}`,
    tipo: `/cuenta/publicar/${id}/tipo`,
    // Sin pagos no hay destaque: no se muestran etiquetas Premium/Destacado en la vista previa.
    isPremium: false,
    isDest: false,
    isPaid: paid,
    planName: "Aviso " + props.tipo.nombre,
    planCorto: props.tipo.nombre,
    duration: paid ? "Se publica como Simple hasta que habilitemos los pagos" : msgCon("simpleGratisDias", { n: props.diasSimple }),
    total: "$ 0",
    whenText: paid
      ? msgCon("simpleRevisarCuandoPago", { n: props.diasSimple, tipo: props.tipo.nombre })
      : msgCon("simpleRevisarCuando", { n: props.diasSimple }),
    ctaLabel: enviando ? "Publicando…" : "Publicar aviso",
    notaPago: "No te vamos a cobrar nada ahora.",
    enviando,
    isSrvErr: !!estado.mensaje,
    errTitulo: "No pudimos publicar el aviso",
    errTexto: estado.mensaje ?? "",
    agreed,
    invalid: errTerminos && !agreed ? true : undefined,
    showErr: !!errTerminos && !agreed,
    errTerminos,
    toggleAgree: () => setAgreed((x) => !x),
  };

  return (
    <EstructuraPanel
      {...props.barra}
      pantalla="p-publicar-revisar"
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
      <form id="form-publicar" action={accion} hidden>
        <input type="hidden" name="aviso" value={id} />
      </form>
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {" "}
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
            <span aria-current="page">Revisar y publicar</span>{" "}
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
            Revisá tu aviso antes de publicarlo
          </h1>{" "}
          <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "4px" }}>
            Así lo van a ver los candidatos. Si algo no está bien, editalo desde cada sección.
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
          <li
            style={{
              paddingTop: "10px",
              borderTop: "4px solid var(--vm-deep-teal)",
              fontSize: "14px",
              fontWeight: "700",
            }}
          >
            <Link href={v.pasoUno} style={{ color: "var(--vm-deep-teal)", textDecoration: "none" }}>
              ✓ Categoría
            </Link>
          </li>{" "}
          <li
            style={{
              paddingTop: "10px",
              borderTop: "4px solid var(--vm-deep-teal)",
              fontSize: "14px",
              fontWeight: "700",
            }}
          >
            <Link href={v.datos} style={{ color: "var(--vm-deep-teal)", textDecoration: "none" }}>
              ✓ Datos del aviso
            </Link>
          </li>{" "}
          <li
            style={{
              paddingTop: "10px",
              borderTop: "4px solid var(--vm-deep-teal)",
              fontSize: "14px",
              fontWeight: "700",
            }}
          >
            <Link href={v.tipo} style={{ color: "var(--vm-deep-teal)", textDecoration: "none" }}>
              ✓ Tipo de aviso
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
            4 · Revisar y publicar
          </li>{" "}
        </ol>{" "}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "24px" }}>
          {" "}
          {/* AVISO COMPLETO */}{" "}
          <article
            style={{
              flex: "999 1 600px",
              minWidth: "0",
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            {" "}
            <div
              style={{
                padding: "24px 28px",
                background: "var(--vm-deep-teal)",
                color: "var(--vm-on-dark)",
                display: "flex",
                gap: "18px",
                alignItems: "center",
              }}
            >
              {" "}
              {v.confidencial ? (
                <span
                  aria-hidden="true"
                  style={{
                    flex: "0 0 64px",
                    height: "64px",
                    borderRadius: "14px",
                    background: "var(--vm-on-dark)",
                    color: "var(--vm-slate)",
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
                    strokeWidth="1.6"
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
                    flex: "0 0 64px",
                    height: "64px",
                    borderRadius: "14px",
                    background: "var(--vm-on-dark)",
                    color: "var(--vm-deep-teal)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "21px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {v.iniciales}
                </span>
              )}{" "}
              <div style={{ minWidth: "0" }}>
                {" "}
                {v.isPremium && (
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
                        padding: "0 10px",
                        borderRadius: "999px",
                        background: "var(--vm-on-dark)",
                        color: "var(--vm-deep-teal)",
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
                <p
                  style={{
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "28px",
                    lineHeight: "1.15",
                    marginTop: "8px",
                  }}
                >
                  {v.titulo}
                </p>{" "}
                <p style={{ fontSize: "15px", color: "rgba(255,255,255,.92)", marginTop: "4px" }}>{v.cabecera}</p>{" "}
              </div>{" "}
            </div>{" "}
            <div className="rsec" style={{ padding: "22px 28px", borderBottom: "1px solid var(--vm-on-dark-muted)" }}>
              {" "}
              <div
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
                className="vm-sb"
              >
                <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px" }}>
                  El puesto, lugar y salario
                </h2>
                <Link
                  href={v.datos}
                  className="lnk"
                  style={{ fontSize: "14px", minHeight: "44px", display: "inline-flex", alignItems: "center" }}
                >
                  Editar
                </Link>
              </div>{" "}
              <dl
                className="g3 num"
                style={{
                  margin: "10px 0 0",
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "12px 20px",
                  fontSize: "15px",
                }}
              >
                {" "}
                <div>
                  <dt
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Nivel
                  </dt>
                  <dd style={{ margin: "2px 0 0", fontWeight: "600" }}>{v.nivel}</dd>
                </div>{" "}
                <div>
                  <dt
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Vacantes
                  </dt>
                  <dd style={{ margin: "2px 0 0", fontWeight: "600" }}>{v.vacantes}</dd>
                </div>{" "}
                <div>
                  <dt
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Jornada
                  </dt>
                  <dd style={{ margin: "2px 0 0", fontWeight: "600" }}>{v.jornada}</dd>
                </div>{" "}
                <div>
                  <dt
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Diagrama
                  </dt>
                  <dd style={{ margin: "2px 0 0", fontWeight: "600" }}>{v.diagrama}</dd>
                </div>{" "}
                <div>
                  <dt
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Localidad
                  </dt>
                  <dd style={{ margin: "2px 0 0", fontWeight: "600" }}>{v.localidad}</dd>
                </div>{" "}
                <div>
                  <dt
                    style={{
                      fontSize: "12px",
                      fontWeight: "700",
                      letterSpacing: ".05em",
                      textTransform: "uppercase",
                      color: "var(--vm-slate)",
                    }}
                  >
                    Salario
                  </dt>
                  <dd style={{ margin: "2px 0 0", fontWeight: "600" }}>{v.salario}</dd>
                </div>{" "}
              </dl>{" "}
            </div>{" "}
            <div className="rsec" style={{ padding: "22px 28px", borderBottom: "1px solid var(--vm-on-dark-muted)" }}>
              {" "}
              <div
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
                className="vm-sb"
              >
                <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px" }}>Descripción</h2>
                <Link
                  href={v.datos}
                  className="lnk"
                  style={{ fontSize: "14px", minHeight: "44px", display: "inline-flex", alignItems: "center" }}
                >
                  Editar
                </Link>
              </div>{" "}
              <div
                className="vm-desc"
                style={{ fontSize: "15px", lineHeight: "1.6", marginTop: "8px" }}
                dangerouslySetInnerHTML={{ __html: v.descripcionHtml }}
              />{" "}
              {v.tareas.length > 0 && (
                <>
                  <p style={{ fontSize: "14px", fontWeight: "700", marginTop: "14px" }}>Qué va a hacer</p>{" "}
                  <ul style={{ margin: "6px 0 0", paddingLeft: "20px", fontSize: "15px", lineHeight: "1.6" }}>
                    {v.tareas.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </>
              )}{" "}
              <p style={{ fontSize: "14px", fontWeight: "700", marginTop: "14px" }}>Qué buscamos</p>{" "}
              <ul style={{ margin: "6px 0 0", paddingLeft: "20px", fontSize: "15px", lineHeight: "1.6" }}>
                {v.requisitos.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>{" "}
              {v.beneficios.length > 0 && (
                <p style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "14px" }}>
                  {v.beneficios.map((b) => (
                    <span
                      key={b}
                      style={{
                        height: "28px",
                        padding: "0 10px",
                        borderRadius: "999px",
                        background: "var(--vm-mint)",
                        color: "var(--vm-deep-teal)",
                        fontSize: "13px",
                        fontWeight: "600",
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      {b}
                    </span>
                  ))}
                </p>
              )}{" "}
            </div>{" "}
            <div className="rsec" style={{ padding: "22px 28px" }}>
              {" "}
              <div
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
                className="vm-sb"
              >
                <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px" }}>Postulaciones</h2>
                <Link
                  href={v.datos}
                  className="lnk"
                  style={{ fontSize: "14px", minHeight: "44px", display: "inline-flex", alignItems: "center" }}
                >
                  Editar
                </Link>
              </div>{" "}
              <p style={{ fontSize: "15px", lineHeight: "1.6", marginTop: "8px" }}>{v.postulacion}</p>{" "}
              <p style={{ fontSize: "15px", lineHeight: "1.6", marginTop: "4px", color: "var(--vm-slate)" }}>{v.preguntas}</p>{" "}
            </div>{" "}
          </article>{" "}
          {/* RESUMEN Y PAGO */}{" "}
          <aside
            className="pvw vm-sticky"
            aria-label="Resumen y pago"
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
            {v.isSrvErr && (
              <>
                <div
                  ref={alerta}
                  tabIndex={-1}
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
                  <span style={{ color: "var(--vm-danger)", display: "inline-flex" }}>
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
                    <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--vm-ink)" }}>{v.errTitulo}</p>
                    <p style={{ fontSize: "14px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "2px" }}>
                      {v.errTexto}
                    </p>
                  </div>{" "}
                  <button
                    type="submit"
                    form="form-publicar"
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
            <div
              style={{
                background: "var(--vm-on-dark)",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                boxShadow: "0 4px 20px rgba(4,47,52,.08)",
                padding: "22px",
              }}
            >
              {" "}
              <div
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
                className="vm-sb"
              >
                {" "}
                <p style={{ fontSize: "16px", fontWeight: "700" }}>{v.planName}</p>{" "}
                <Link
                  href={v.tipo}
                  className="lnk"
                  style={{ fontSize: "14px", minHeight: "44px", display: "inline-flex", alignItems: "center" }}
                >
                  Cambiar
                </Link>{" "}
              </div>{" "}
              <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
                {v.duration}
              </p>{" "}
              <div
                className="num vm-sb"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "12px",
                  marginTop: "14px",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--vm-on-dark-muted)",
                }}
              >
                {" "}
                <span style={{ fontSize: "17px", fontWeight: "700" }}>Total</span>{" "}
                <span
                  style={{
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "28px",
                    color: "var(--vm-deep-teal)",
                  }}
                >
                  {v.total}
                </span>{" "}
              </div>{" "}
              {v.isPaid && (
                <>
                  <div
                    style={{
                      marginTop: "18px",
                      padding: "14px 16px",
                      borderRadius: "10px",
                      background: "var(--vm-mist)",
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                      fontSize: "14px",
                      lineHeight: "1.5",
                    }}
                  >
                    {" "}
                    <span
                      aria-hidden="true"
                      style={{
                        flex: "0 0 40px",
                        height: "40px",
                        borderRadius: "10px",
                        background: "var(--vm-on-dark)",
                        border: "1px solid var(--vm-line-accent)",
                        color: "var(--vm-deep-teal)",
                        fontFamily: "var(--vm-font-display)",
                        fontWeight: "800",
                        fontSize: "13px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      $
                    </span>{" "}
                    <div>
                      <p style={{ fontWeight: "700" }}>El destaque se activa cuando habilitemos los pagos</p>
                      <p style={{ color: "var(--vm-slate)", marginTop: "2px" }}>
                        Por ahora el aviso se publica como Simple, gratis. Guardamos que elegiste {v.planCorto}.
                      </p>
                    </div>{" "}
                  </div>
                </>
              )}{" "}
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                  marginTop: "16px",
                  fontSize: "14px",
                  lineHeight: "1.45",
                  cursor: "pointer",
                }}
              >
                {" "}
                <input
                  type="checkbox"
                  name="terminos"
                  form="form-publicar"
                  checked={v.agreed}
                  onChange={v.toggleAgree}
                  aria-invalid={v.invalid}
                  aria-describedby={v.showErr ? "err-reglas" : undefined}
                  style={{
                    width: "20px",
                    height: "20px",
                    margin: "1px 0 0",
                    accentColor: "var(--vm-deep-teal)",
                    flex: "0 0 auto",
                  }}
                />{" "}
                <span>
                  Confirmo que el aviso cumple las{" "}
                  <Link href="/reglas-de-publicacion" target="_blank" style={{ color: "var(--vm-teal)", fontWeight: "600" }}>
                    reglas de publicación
                    <span className="sr"> (se abre en otra pestaña)</span>
                  </Link>{" "}
                  y que la búsqueda es real.
                </span>{" "}
              </label>{" "}
              {v.showErr && (
                <>
                  <p
                    id="err-reglas"
                    role="alert"
                    style={{ fontSize: "14px", color: "var(--vm-danger)", marginTop: "8px", paddingLeft: "30px" }}
                  >
                    {v.errTerminos}
                  </p>
                </>
              )}{" "}
              <button
                type="submit"
                form="form-publicar"
                disabled={v.enviando}
                className="btn-y"
                style={{
                  marginTop: "16px",
                  width: "100%",
                  height: "54px",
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
                {v.ctaLabel}
              </button>{" "}
              {v.isPaid && (
                <>
                  <p
                    style={{
                      fontSize: "13px",
                      lineHeight: "1.5",
                      color: "var(--vm-slate)",
                      marginTop: "10px",
                      textAlign: "center",
                    }}
                  >
                    {v.notaPago}
                  </p>
                </>
              )}{" "}
            </div>{" "}
            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "flex-start",
                padding: "14px 16px",
                borderRadius: "12px",
                background: "var(--vm-mist)",
                fontSize: "14px",
                lineHeight: "1.5",
              }}
            >
              {" "}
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
                style={{ flex: "0 0 auto", marginTop: "2px" }}
              >
                <rect x="3" y="5" width="18" height="16" rx="2"></rect>
                <path d="M3 10h18M8 3v4M16 3v4"></path>
              </svg>{" "}
              <span>{v.whenText}</span>{" "}
            </div>{" "}
          </aside>{" "}
        </div>{" "}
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
          <p className="num" style={{ fontSize: "15px" }}>
            <strong>{v.planName}</strong> · {v.total}
          </p>{" "}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {" "}
            <Link
              href={v.tipo}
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
              form="form-publicar"
              disabled={v.enviando}
              className="btn-y"
              style={{
                height: "52px",
                padding: "0 26px",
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
              {v.ctaLabel}
            </button>{" "}
          </div>{" "}
        </div>{" "}
      </div>
    </EstructuraPanel>
  );
}
