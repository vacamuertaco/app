"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { AlertaError, ErrorCampo, estiloReintentar } from "@vm/ui/diseno";
import { LARGO_MAXIMO_MOTIVO_MODERACION, msg, validarMotivoModeracion } from "@vm/validacion";
import type { ResultadoModeracion } from "../../_acciones/tipos";
import { BS, apagado, estiloChip, type TonoBoton } from "../notas/estilos";
import { ENCABEZADOS, Encabezado } from "./Encabezado";

/*
 * El listado de BOPublicaciones.dc.html y BOReportes.dc.html (el mismo motor en los dos prototipos):
 * filtros en la URL, tabla, detalle en panel lateral y confirmaciones en línea, con el motivo
 * obligatorio dentro de la confirmación. Cada pantalla le pasa sus columnas, acciones y detalle.
 */

export interface AccionFila {
  etiqueta: string;
  tono: TonoBoton;
  /** Pide confirmación en línea con el motivo; sin esto, la acción corre directo. */
  confirmacion?: { texto: string; etiqueta: string; ayuda: string; peligrosa?: boolean };
  ejecutar: (motivo: string) => Promise<ResultadoModeracion>;
  /** Texto del aviso verde cuando sale bien. */
  exito: (avisoEstado: string) => string;
}

export interface Celda {
  texto?: string;
  chip?: { etiqueta: string; tono: Parameters<typeof estiloChip>[0] };
  secundario?: string;
  negrita?: boolean;
}

export interface Detalle {
  titulo: string;
  subtitulo: string;
  campos: { k: string; v: ReactNode }[];
  textos: { etiqueta: string; texto: string }[];
}

export interface Filtro {
  clave: string;
  etiqueta: string;
  opciones: { valor: string; etiqueta: string }[];
}

export interface DatosListado<F> {
  filas: F[];
  /** Filas que cumplen los filtros, en todas las páginas. */
  total: number;
  /** Cuántas hay antes de la primera de esta página. */
  antes: number;
  /** Valor de cada filtro y de la búsqueda (`q`), como están en la URL. */
  filtros: Record<string, string>;
  hrefAnterior: string | null;
  hrefSiguiente: string | null;
}

interface Props<F> extends DatosListado<F> {
  de: keyof typeof ENCABEZADOS;
  ruta: string;
  sustantivo: [string, string];
  columnas: string[];
  opcionesFiltros: Filtro[];
  buscar: string;
  vacio: [string, string];
  celdas: (f: F) => Celda[];
  acciones: (f: F) => AccionFila[];
  detalle: (f: F) => Detalle;
  /** Enlaces del pie del detalle («Ver aviso», «Ver en el sitio»). */
  enlaces?: (f: F) => { etiqueta: string; href: string; externo?: boolean }[];
  /** Fila cuyo detalle se muestra al entrar. */
  abierta?: number | null;
}

const sTarjetaVacia = {
  background: "var(--vm-on-dark)",
  border: "1px solid var(--vm-on-dark-muted)",
  borderRadius: "10px",
  padding: "40px 20px",
  textAlign: "center",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "8px",
} as const;
const sTituloVacio = { fontFamily: "var(--vm-font-display)", fontSize: "19px", fontWeight: "700", margin: "0" } as const;
const sTextoVacio = { margin: "0", fontSize: "14px", color: "var(--vm-slate)", maxWidth: "460px" } as const;

const sinCambios = () => () => undefined;

function Equis() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18"></path>
    </svg>
  );
}

/** Confirmación en línea con el motivo. El error de la base («el motivo…») se marca en el campo. */
export function Confirmacion({
  accion,
  ocupado,
  errorServidor,
  enFila,
  confirmar,
  cancelar,
}: {
  accion: AccionFila;
  ocupado: boolean;
  errorServidor: string | null;
  enFila: boolean;
  confirmar: (motivo: string) => void;
  cancelar: () => void;
}) {
  const id = useId();
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const c = accion.confirmacion;
  const mensaje = error ?? errorServidor;

  useEffect(() => campo.current?.focus(), []);
  if (!c) return null;

  const enviar = () => {
    const v = validarMotivoModeracion(motivo);
    setError(v.ok ? null : v.mensaje);
    if (v.ok) confirmar(v.motivo);
    else campo.current?.focus();
  };
  return (
    <div
      role="group"
      aria-label="Confirmar acción"
      style={{
        display: enFila ? "inline-flex" : "flex",
        flexDirection: "column",
        gap: "8px",
        width: enFila ? "320px" : "100%",
        textAlign: "left",
        whiteSpace: "normal",
      }}
    >
      <p style={{ margin: "0", fontSize: enFila ? "13px" : "14px", fontWeight: "600", color: "var(--vm-danger)", overflowWrap: "anywhere" }}>{c.texto}</p>
      <label className="lbl" htmlFor={`${id}-motivo`}>
        Motivo{" "}
        <span className="req" aria-hidden="true">
          *
        </span>
        <span className="sr"> (obligatorio)</span>
      </label>
      <textarea
        ref={campo}
        id={`${id}-motivo`}
        className="fld"
        value={motivo}
        maxLength={LARGO_MAXIMO_MOTIVO_MODERACION}
        aria-required="true"
        aria-invalid={mensaje ? true : undefined}
        aria-describedby={mensaje ? `${id}-ayuda ${id}-error` : `${id}-ayuda`}
        onChange={(e) => {
          setMotivo(e.target.value);
          setError(null);
        }}
        style={{ minHeight: "88px" }}
      ></textarea>
      <span id={`${id}-ayuda`} className="hint">
        {c.ayuda}
      </span>
      <ErrorCampo id={`${id}-error`} mensaje={mensaje ?? undefined} />
      <div style={{ display: "flex", gap: "8px" }}>
        <button type="button" disabled={ocupado} onClick={enviar} style={{ ...BS[c.peligrosa ? "rf" : "d"], ...(ocupado ? apagado : null) }}>
          {c.etiqueta}
        </button>
        <button type="button" onClick={cancelar} style={BS.g}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

/** El contenido del detalle: datos, y bloques de texto (Descripción, Historial). */
export function CuerpoDetalle({ detalle }: { detalle: Detalle }) {
  return (
    <>
      <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
        {detalle.campos.map((x) => (
          <div
            key={x.k}
            style={{ display: "flex", justifyContent: "space-between", gap: "12px", paddingBottom: "8px", borderBottom: "1px solid var(--vm-line-soft)" }}
            className="vm-sb"
          >
            <dt style={{ color: "var(--vm-slate)" }}>{x.k}</dt>
            <dd style={{ margin: "0", fontWeight: "600", textAlign: "right", overflowWrap: "anywhere" }}>{x.v}</dd>
          </div>
        ))}
      </dl>
      {detalle.textos.map((t) => (
        <div key={t.etiqueta} style={{ marginTop: "14px" }}>
          <p className="lbl" style={{ margin: "0 0 6px" }}>
            {t.etiqueta}
          </p>
          <p
            style={{
              margin: "0",
              padding: "12px 14px",
              borderRadius: "8px",
              background: "var(--vm-surface-alt)",
              fontSize: "14px",
              lineHeight: "1.55",
              whiteSpace: "pre-line",
              overflowWrap: "anywhere",
            }}
          >
            {t.texto}
          </p>
        </div>
      ))}
    </>
  );
}

export function ListadoModeracion<F extends { id: number }>(props: Props<F>) {
  const { filas, total, antes, filtros, hrefAnterior, hrefSiguiente, ruta, sustantivo, opcionesFiltros } = props;
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const [q, setQ] = useState(filtros.q ?? "");
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<{ texto: string; reintentar?: () => void } | null>(null);
  const [errorMotivo, setErrorMotivo] = useState<string | null>(null);
  // La confirmación abierta: en qué fila, qué acción y si está en la tabla o en el panel.
  const [conf, setConf] = useState<{ id: number; i: number; panel: boolean } | null>(null);
  const [detId, setDetId] = useState<number | null>(props.abierta ?? null);
  const [ocupada, setOcupada] = useState(false);
  const cerrarRef = useRef<HTMLButtonElement | null>(null);
  // El panel se monta en `#vm-capa`, que solo existe en el navegador.
  const enNavegador = useSyncExternalStore(sinCambios, () => true, () => false);

  // La búsqueda de la URL manda (atrás/adelante del navegador, «Borrar filtros»).
  const [qUrl, setQUrl] = useState(filtros.q ?? "");
  if (qUrl !== (filtros.q ?? "")) {
    setQUrl(filtros.q ?? "");
    setQ(filtros.q ?? "");
  }

  const filtrado = Object.values(filtros).some((v) => v.trim());
  const vacio = total === 0 && !filtrado;
  const fila = filas.find((f) => f.id === detId) ?? null;
  const detalle = fila && enNavegador ? props.detalle(fila) : null;
  const ocupado = ocupada || pendiente;

  const ir = (f: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries(f).flatMap(([k, v]) => (v.trim() ? [[k, v.trim()]] : [])));
    const s = p.toString();
    empezar(() => router.push(s ? `${ruta}?${s}` : ruta));
  };
  const borrarFiltros = () => {
    setQ("");
    ir({});
  };

  function cerrarDetalle() {
    setDetId(null);
    setConf(null);
    setErrorMotivo(null);
    document.getElementById(`abrir-${detId}`)?.focus();
  }
  // Panel de detalle: foco al abrir, Escape lo cierra y el foco vuelve al botón de su fila.
  const abiertoId = detalle ? detId : null;
  useEffect(() => {
    if (abiertoId === null) return;
    cerrarRef.current?.focus({ preventScroll: true });
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrarDetalle();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al abrir y cerrar: cerrarDetalle cambia en cada dibujo
  }, [abiertoId]);

  const idBoton = (f: F, i: number, panel: boolean) => `accion-${panel ? "panel" : "fila"}-${f.id}-${i}`;

  function correr(a: AccionFila, motivo: string) {
    setError(null);
    setErrorMotivo(null);
    setToast(null);
    setOcupada(true);
    const falla = () => {
      setConf(null);
      setError({ texto: msg("modErrorTexto"), reintentar: () => correr(a, motivo) });
    };
    a.ejecutar(motivo)
      .then((r) => {
        if (r.tipo === "motivo") return setErrorMotivo(r.mensaje);
        if (r.tipo === "servidor") return falla();
        setConf(null);
        if (r.tipo === "ok") {
          setToast(r.sitio ? a.exito(r.avisoEstado) : `${a.exito(r.avisoEstado)} ${msg("modSitioDemora")}`);
          if (detId !== null) cerrarDetalle();
        } else {
          setError({ texto: r.mensaje });
        }
        empezar(() => router.refresh());
      })
      .catch(falla)
      .finally(() => setOcupada(false));
  }

  function botones(f: F, panel: boolean) {
    const lista = props.acciones(f);
    const abierta = conf && conf.id === f.id && conf.panel === panel ? conf.i : null;
    const accion = abierta === null ? undefined : lista[abierta];
    if (accion?.confirmacion && abierta !== null) {
      return {
        confirmando: true,
        nodo: (
          <Confirmacion
            key={`${f.id}-${abierta}`}
            accion={accion}
            ocupado={ocupado}
            errorServidor={errorMotivo}
            enFila={!panel}
            confirmar={(m) => correr(accion, m)}
            cancelar={() => {
              setConf(null);
              setErrorMotivo(null);
              window.requestAnimationFrame(() => document.getElementById(idBoton(f, abierta, panel))?.focus());
            }}
          />
        ),
      };
    }
    return {
      confirmando: false,
      nodo: lista.map((a, i) => (
        <button
          key={a.etiqueta}
          id={idBoton(f, i, panel)}
          type="button"
          disabled={ocupado}
          onClick={() => {
            setErrorMotivo(null);
            if (a.confirmacion) setConf({ id: f.id, i, panel });
            else correr(a, "");
          }}
          style={{ ...BS[a.tono], ...(ocupado ? apagado : null) }}
        >
          {a.etiqueta}
        </button>
      )),
    };
  }

  const alerta = error && (
    <AlertaError
      titulo={msg("notaAccionErrorTitulo")}
      texto={error.texto}
      accion={
        error.reintentar && (
          <button type="button" onClick={error.reintentar} style={estiloReintentar}>
            Reintentar
          </button>
        )
      }
    />
  );

  const enviarBusqueda = (e?: FormEvent) => {
    e?.preventDefault();
    if (q.trim() !== (filtros.q ?? "").trim()) ir({ ...filtros, q });
  };

  const pie = fila && detalle ? botones(fila, true) : null;

  return (
    <>
      {fila &&
        detalle &&
        pie &&
        createPortal(
          <div style={{ position: "sticky", top: "0", height: "0", zIndex: "90" }}>
            <button
              type="button"
              className="scrim"
              tabIndex={-1}
              aria-label="Cerrar panel"
              onClick={cerrarDetalle}
              style={{ position: "absolute", left: "0", right: "0", top: "0", height: "100vh", border: "0", padding: "0", background: "rgba(4,47,52,.5)", cursor: "pointer" }}
            ></button>
            <section
              className="so"
              role="dialog"
              aria-labelledby="so-bo"
              style={{
                position: "absolute",
                top: "0",
                right: "0",
                height: "100dvh",
                width: "min(480px, 100%)",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                background: "var(--vm-on-dark)",
                boxShadow: "-16px 0 48px rgba(4,47,52,.28)",
                fontFamily: "var(--vm-font-body)",
                color: "var(--vm-ink)",
              }}
            >
              <header
                style={{ flex: "0 0 auto", padding: "16px 20px", borderBottom: "1px solid var(--vm-on-dark-muted)", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}
              >
                <div style={{ minWidth: "0" }}>
                  <h2
                    id="so-bo"
                    style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px", lineHeight: "1.25", margin: "0", overflowWrap: "anywhere" }}
                  >
                    {detalle.titulo}
                  </h2>
                  <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
                    {detalle.subtitulo}
                  </p>
                </div>
                <button
                  type="button"
                  ref={cerrarRef}
                  aria-label="Cerrar"
                  onClick={cerrarDetalle}
                  style={{ flex: "0 0 44px", width: "44px", height: "44px", border: "0", borderRadius: "8px", background: "var(--vm-mist)", color: "var(--vm-deep-teal)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                >
                  <Equis />
                </button>
              </header>
              <div style={{ flex: "1 1 auto", overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {alerta}
                <div>
                  <CuerpoDetalle detalle={detalle} />
                </div>
              </div>
              <footer style={{ flex: "0 0 auto", padding: "14px 20px 18px", borderTop: "1px solid var(--vm-on-dark-muted)", display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {pie.nodo}
                {!pie.confirmando && (
                  <>
                    {props.enlaces?.(fila).map((e) => (
                      <a key={e.href} href={e.href} style={BS.g} {...(e.externo ? { target: "_blank", rel: "noopener" } : null)}>
                        {e.etiqueta}
                        {e.externo && <span className="sr"> (se abre en otra pestaña)</span>}
                      </a>
                    ))}
                    <button type="button" onClick={cerrarDetalle} style={BS.g}>
                      Cerrar
                    </button>
                  </>
                )}
              </footer>
            </section>
          </div>,
          document.getElementById("vm-capa") ?? document.body,
        )}
      <Encabezado de={props.de} />
      {!detalle && alerta}
      {toast && (
        <div
          role="status"
          style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 14px", borderRadius: "8px", background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)", fontSize: "14px" }}
        >
          <span aria-hidden="true" style={{ fontWeight: "800", color: "var(--vm-mint)" }}>
            ✓
          </span>
          <span style={{ flex: "1", fontWeight: "600" }}>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Cerrar aviso"
            style={{ width: "44px", height: "44px", border: "0", background: "transparent", color: "var(--vm-on-dark)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <Equis />
          </button>
        </div>
      )}
      {!vacio && (
        <>
          <form
            role="search"
            aria-label="Filtrar"
            onSubmit={enviarBusqueda}
            style={{ background: "var(--vm-on-dark)", border: "1px solid var(--vm-on-dark-muted)", borderRadius: "10px", padding: "12px", display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "flex-end" }}
          >
            {opcionesFiltros.map((f) => (
              <label key={f.clave} style={{ display: "flex", flexDirection: "column", gap: "4px", flex: "1 1 150px", minWidth: "0" }}>
                <span className="lbl">{f.etiqueta}</span>
                <select className="fld" value={filtros[f.clave] ?? ""} onChange={(e) => ir({ ...filtros, q, [f.clave]: e.target.value })}>
                  <option value="">Todos</option>
                  {f.opciones.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.etiqueta}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label style={{ display: "flex", flexDirection: "column", gap: "4px", flex: "2 1 240px", minWidth: "0" }}>
              <span className="lbl">Buscar</span>
              <input
                className="fld"
                type="search"
                name="q"
                value={q}
                maxLength={120}
                onChange={(e) => setQ(e.target.value)}
                onBlur={() => enviarBusqueda()}
                placeholder={props.buscar}
              />
            </label>
          </form>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px" }}>
            <p className="num" style={{ margin: "0", fontSize: "13px", color: "var(--vm-slate)" }}>
              {total.toLocaleString("es-AR")} {sustantivo[total === 1 ? 0 : 1]}
              {filtrado ? " con estos filtros" : ""}
            </p>
            {filtrado && (
              <button type="button" className="linkbtn" onClick={borrarFiltros}>
                Borrar filtros
              </button>
            )}
          </div>
        </>
      )}
      {vacio && (
        <div role="status" style={sTarjetaVacia}>
          <h2 style={sTituloVacio}>{props.vacio[0]}</h2>
          <p style={sTextoVacio}>{props.vacio[1]}</p>
        </div>
      )}
      {total === 0 && filtrado && (
        <div role="status" style={sTarjetaVacia}>
          <h2 style={sTituloVacio}>No hay resultados con estos filtros</h2>
          <p style={sTextoVacio}>Probá con otros filtros o borrá la búsqueda.</p>
          <button type="button" onClick={borrarFiltros} style={BS.g}>
            Borrar filtros
          </button>
        </div>
      )}
      {filas.length > 0 && (
        <>
          <div
            aria-busy={pendiente ? "true" : "false"}
            style={{ background: "var(--vm-on-dark)", border: "1px solid var(--vm-on-dark-muted)", borderRadius: "10px", overflowX: "auto" }}
          >
            <table className="tbl num" style={{ minWidth: "920px" }}>
              <caption className="sr">{ENCABEZADOS[props.de].titulo}</caption>
              <thead>
                <tr>
                  {props.columnas.map((c) => (
                    <th key={c} scope="col">
                      {c}
                    </th>
                  ))}
                  <th scope="col" style={{ textAlign: "right" }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => {
                  const b = botones(f, false);
                  return (
                    <tr key={f.id} style={b.confirmando ? { background: "var(--vm-danger-row)" } : undefined}>
                      {props.celdas(f).map((c, i) => (
                        <td key={props.columnas[i]}>
                          {i === 0 ? (
                            <button
                              type="button"
                              id={`abrir-${f.id}`}
                              className="cellbtn"
                              onClick={() => {
                                setConf(null);
                                setError(null);
                                setErrorMotivo(null);
                                setDetId(f.id);
                              }}
                            >
                              {c.texto}
                            </button>
                          ) : c.chip ? (
                            <span style={estiloChip(c.chip.tono)}>{c.chip.etiqueta}</span>
                          ) : (
                            <span style={c.negrita ? { fontWeight: "700" } : undefined}>{c.texto}</span>
                          )}
                          {c.secundario && (
                            <span style={{ display: "block", marginTop: "2px", fontSize: "12px", color: "var(--vm-slate)" }}>{c.secundario}</span>
                          )}
                        </td>
                      ))}
                      <td style={{ textAlign: "right" }}>
                        {b.confirmando ? (
                          b.nodo
                        ) : (
                          <div style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "6px" }}>{b.nodo}</div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }} className="vm-sb">
            <p className="num" style={{ margin: "0", fontSize: "13px", color: "var(--vm-slate)" }}>
              Mostrando {antes + 1}–{antes + filas.length} de {total.toLocaleString("es-AR")}
            </p>
            <div style={{ display: "flex", gap: "6px" }}>
              {(
                [
                  ["Anterior", hrefAnterior],
                  ["Siguiente", hrefSiguiente],
                ] as const
              ).map(([etiqueta, href]) => (
                <button
                  key={etiqueta}
                  type="button"
                  disabled={!href}
                  onClick={() => href && empezar(() => router.push(href))}
                  style={{ ...BS.g, ...(href ? null : apagado) }}
                >
                  {etiqueta}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </>
  );
}
