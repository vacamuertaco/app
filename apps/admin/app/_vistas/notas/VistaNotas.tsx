"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import { msg } from "@vm/validacion";
import type { ResultadoAccionNota } from "../../_acciones/tipos";
import { BS, apagado, estiloChip, type TonoBoton } from "./estilos";

/*
 * Listado de notas del BackOffice. Portado de BONotas.dc.html (mismo DOM y estilos, tokens en vez de
 * colores sueltos) y conectado a los datos reales: los filtros y la paginación viajan en la URL
 * (la página los resuelve en el servidor), y Publicar / Despublicar / Eliminar son server actions.
 * Sin modales: el detalle es un panel lateral y las confirmaciones van en línea.
 * Sin imports con alias «@/»: la verificación de píxeles las usa desde otra app.
 */

export interface FilaVista {
  id: number;
  titulo: string;
  /** Etiqueta del tema (Empleo, Vivienda…). */
  tema: string;
  estado: "publicada" | "borrador";
  destacada: boolean;
  orden: number | null;
  /** `dd/mm/aaaa` en hora de Argentina. */
  fecha: string;
  /** Publicada con fecha futura: todavía no se ve en el sitio. */
  programada: boolean;
  fuente: string | null;
}

/** Las server actions que usa el listado; la pantalla conectada pasa las reales (y la verificación de píxeles, unas falsas). */
export interface AccionesListado {
  publicar: (id: number) => Promise<ResultadoAccionNota>;
  despublicar: (id: number) => Promise<ResultadoAccionNota>;
  eliminar: (id: number) => Promise<ResultadoAccionNota>;
}

export interface PropsVistaNotas {
  acciones: AccionesListado;
  filas: FilaVista[];
  /** Notas que cumplen los filtros (todas las páginas). */
  total: number;
  /** Cuántas hay antes de la primera de esta página. */
  antes: number;
  filtros: { estado: string; tema: string; q: string };
  temas: { slug: string; etiqueta: string }[];
  /** Direcciones de «Anterior» y «Siguiente»; null si no hay. */
  hrefAnterior: string | null;
  hrefSiguiente: string | null;
}

type Accion = {
  etiqueta: string;
  tono: TonoBoton;
  /** Texto de la confirmación en línea; sin él, la acción corre directo. */
  confirmar?: string;
  confirmarEtiqueta?: string;
  peligrosa?: boolean;
  ejecutar: () => void;
};

const RUTA = "/bo/notas";

function urlConFiltros(f: { estado: string; tema: string; q: string }): string {
  const p = new URLSearchParams();
  if (f.estado) p.set("estado", f.estado);
  if (f.tema) p.set("tema", f.tema);
  if (f.q.trim()) p.set("q", f.q.trim());
  const s = p.toString();
  return s ? `${RUTA}?${s}` : RUTA;
}

export function VistaNotas(props: PropsVistaNotas) {
  const { filas, total, antes, filtros, temas, hrefAnterior, hrefSiguiente, acciones: servidor } = props;
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const [q, setQ] = useState(filtros.q);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<{ texto?: string; reintentar?: () => void } | null>(null);
  const [conf, setConf] = useState<{ id: number; i: number } | null>(null);
  const [detId, setDetId] = useState<number | null>(null);
  const [detConf, setDetConf] = useState<number | null>(null);
  const [ocupada, setOcupada] = useState(false);
  const abrio = useRef<HTMLElement | null>(null);
  const cerrarRef = useRef<HTMLButtonElement | null>(null);

  // La búsqueda de la URL manda (atrás/adelante del navegador, «Borrar filtros»).
  const [qUrl, setQUrl] = useState(filtros.q);
  if (qUrl !== filtros.q) {
    setQUrl(filtros.q);
    setQ(filtros.q);
  }

  const filtrado = Boolean(filtros.estado || filtros.tema || filtros.q.trim());
  const vacio = total === 0 && !filtrado;
  const sinResultados = total === 0 && filtrado;
  const detalle = filas.find((f) => f.id === detId) ?? null;

  const ir = (f: { estado: string; tema: string; q: string }) => empezar(() => router.push(urlConFiltros(f)));
  const borrarFiltros = () => {
    setQ("");
    ir({ estado: "", tema: "", q: "" });
  };

  // Panel de detalle: foco al abrir, Escape lo cierra y el foco vuelve al botón que lo abrió.
  useEffect(() => {
    if (!detalle) return;
    cerrarRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrarDetalle();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detalle?.id]);

  function cerrarDetalle() {
    setDetId(null);
    setDetConf(null);
    abrio.current?.focus();
  }

  /** Corre una acción del servidor y muestra el resultado como en el diseño. */
  function correr(fn: () => Promise<ResultadoAccionNota>, ok: (titulo: string) => string, cerrarPanel = false) {
    setConf(null);
    setDetConf(null);
    setError(null);
    setOcupada(true);
    fn()
      .then((r) => {
        if (r.tipo === "ok") {
          setToast(ok(r.titulo));
          if (cerrarPanel) setDetId(null);
        } else if (r.tipo === "faltan") {
          setToast(r.mensaje);
        } else if (r.tipo === "no_existe") {
          setError({ texto: msg("notaNoExiste") });
          if (cerrarPanel) setDetId(null);
        } else {
          setError({ reintentar: () => correr(fn, ok, cerrarPanel) });
        }
        empezar(() => router.refresh());
      })
      .catch(() => setError({ reintentar: () => correr(fn, ok, cerrarPanel) }))
      .finally(() => setOcupada(false));
  }

  function acciones(f: FilaVista): Accion[] {
    const lista: Accion[] = [];
    if (f.estado === "borrador") {
      lista.push({
        etiqueta: "Publicar",
        tono: "d",
        ejecutar: () => correr(() => servidor.publicar(f.id), (t) => `Publicaste «${t}».`),
      });
    } else {
      lista.push({
        etiqueta: "Despublicar",
        tono: "g",
        confirmar: `¿Despublicar «${f.titulo}»? Deja de verse en el sitio y vuelve a borrador.`,
        confirmarEtiqueta: "Sí, despublicar",
        ejecutar: () => correr(() => servidor.despublicar(f.id), (t) => `Despublicaste «${t}».`),
      });
    }
    lista.push({
      etiqueta: "Eliminar",
      tono: "r",
      peligrosa: true,
      confirmar: `¿Eliminar «${f.titulo}»? No se puede deshacer.`,
      confirmarEtiqueta: "Sí, eliminar",
      ejecutar: () => correr(() => servidor.eliminar(f.id), (t) => `Eliminaste «${t}».`, true),
    });
    return lista;
  }

  const ocupado = ocupada || pendiente;
  const estadoFiltros = [
    { clave: "estado" as const, etiqueta: "Estado", valor: filtros.estado, opciones: [["", "Todos"], ["publicada", "Publicada"], ["borrador", "Borrador"]] },
    { clave: "tema" as const, etiqueta: "Tema", valor: filtros.tema, opciones: [["", "Todos"], ...temas.map((t) => [t.slug, t.etiqueta])] },
  ];

  const enviarBusqueda = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim() !== filtros.q.trim()) ir({ ...filtros, q });
  };

  return (
    <>
      {detalle && (
        <>
          <button
            type="button"
            className="scrim"
            tabIndex={-1}
            aria-label="Cerrar panel"
            onClick={cerrarDetalle}
            style={{ position: "fixed", left: "0", right: "0", top: "0", height: "100vh", border: "0", padding: "0", background: "rgba(4,47,52,.5)", cursor: "pointer", zIndex: "90" }}
          ></button>
          <section
            className="so"
            role="dialog"
            aria-labelledby="so-bo"
            style={{
              position: "fixed",
              top: "0",
              right: "0",
              height: "100vh",
              width: "min(480px, 100%)",
              boxSizing: "border-box",
              display: "flex",
              flexDirection: "column",
              background: "var(--vm-on-dark)",
              boxShadow: "-16px 0 48px rgba(4,47,52,.28)",
              fontFamily: "var(--vm-font-body)",
              color: "var(--vm-ink)",
              zIndex: "91",
            }}
          >
            <header
              style={{ flex: "0 0 auto", padding: "16px 20px", borderBottom: "1px solid var(--vm-on-dark-muted)", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}
              className="vm-sb"
            >
              <div style={{ minWidth: "0" }}>
                <h2 id="so-bo" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px", lineHeight: "1.25", margin: "0" }}>
                  {detalle.titulo}
                </h2>
                <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
                  {detalle.estado === "publicada" ? "Publicada" : "Borrador"} · {detalle.fecha}
                </p>
              </div>
              <button
                type="button"
                ref={cerrarRef}
                aria-label="Cerrar"
                onClick={cerrarDetalle}
                style={{ flex: "0 0 44px", width: "44px", height: "44px", border: "0", borderRadius: "8px", background: "var(--vm-mist)", color: "var(--vm-deep-teal)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18"></path>
                </svg>
              </button>
            </header>
            <div style={{ flex: "1 1 auto", overflowY: "auto", padding: "20px" }}>
              <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "8px", fontSize: "14px" }}>
                {[
                  { k: "Tema", v: detalle.tema },
                  { k: "Destacada", v: detalle.destacada ? `Sí, orden ${detalle.orden}` : "No" },
                  { k: "Fuente", v: detalle.fuente || "Falta" },
                ].map((x) => (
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
            </div>
            <footer style={{ flex: "0 0 auto", padding: "14px 20px 18px", borderTop: "1px solid var(--vm-on-dark-muted)", display: "flex", flexWrap: "wrap", gap: "10px" }}>
              {(() => {
                const lista = acciones(detalle);
                const enConf = detConf !== null ? lista[detConf] : null;
                if (enConf) {
                  return (
                    <div role="group" aria-label="Confirmar acción" style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px" }}>
                      <p style={{ margin: "0", fontSize: "14px", fontWeight: "600", color: "var(--vm-danger)" }}>{enConf.confirmar}</p>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button type="button" disabled={ocupado} onClick={enConf.ejecutar} style={BS[enConf.peligrosa ? "rf" : "d"]}>
                          {enConf.confirmarEtiqueta ?? "Confirmar"}
                        </button>
                        <button type="button" onClick={() => setDetConf(null)} style={BS.g}>
                          Cancelar
                        </button>
                      </div>
                    </div>
                  );
                }
                return (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    <a href={`${RUTA}/${detalle.id}`} style={BS.g}>
                      Editar
                    </a>
                    {lista.map((a, i) => (
                      <button
                        key={a.etiqueta}
                        type="button"
                        disabled={ocupado}
                        onClick={() => (a.confirmar ? setDetConf(i) : a.ejecutar())}
                        style={{ ...BS[a.tono], ...(ocupado ? apagado : null) }}
                      >
                        {a.etiqueta}
                      </button>
                    ))}
                    <button type="button" onClick={cerrarDetalle} style={BS.g}>
                      Cerrar
                    </button>
                  </div>
                );
              })()}
            </footer>
          </section>
        </>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
        <div style={{ minWidth: "0" }}>
          <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>Notas</h1>
          <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>
            Artículos de la sección Notas. Las destacadas se muestran en la Home por orden.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <a href={`${RUTA}/nueva`} style={BS.y}>
            Nueva nota
          </a>
        </div>
      </div>
      {error && (
        <AlertaError
          titulo={msg("notaAccionErrorTitulo")}
          texto={error.texto ?? msg("notaAccionErrorTexto")}
          accion={
            error.reintentar ? (
              <button type="button" onClick={error.reintentar} style={estiloReintentar}>
                Reintentar
              </button>
            ) : undefined
          }
        />
      )}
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
            style={{ width: "40px", height: "40px", border: "0", background: "transparent", color: "var(--vm-on-dark)", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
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
            {estadoFiltros.map((f) => (
              <label key={f.clave} style={{ display: "flex", flexDirection: "column", gap: "4px", flex: "1 1 150px", minWidth: "0" }}>
                <span className="lbl">{f.etiqueta}</span>
                <select className="fld" value={f.valor} onChange={(e) => ir({ ...filtros, q, [f.clave]: e.target.value })}>
                  {f.opciones.map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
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
                onBlur={() => q.trim() !== filtros.q.trim() && ir({ ...filtros, q })}
                placeholder="Título de la nota"
              />
            </label>
          </form>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px" }}>
            <p className="num" style={{ margin: "0", fontSize: "13px", color: "var(--vm-slate)" }}>
              {total} {total === 1 ? "nota" : "notas"}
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
        <div
          role="status"
          style={{ background: "var(--vm-on-dark)", border: "1px solid var(--vm-on-dark-muted)", borderRadius: "10px", padding: "40px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}
        >
          <h2 style={{ fontFamily: "var(--vm-font-display)", fontSize: "19px", fontWeight: "700", margin: "0" }}>Todavía no hay notas</h2>
          <p style={{ margin: "0", fontSize: "14px", color: "var(--vm-slate)", maxWidth: "460px" }}>
            Escribí la primera: aparecen en la sección Notas del sitio.
          </p>
        </div>
      )}
      {sinResultados && (
        <div
          role="status"
          style={{ background: "var(--vm-on-dark)", border: "1px solid var(--vm-on-dark-muted)", borderRadius: "10px", padding: "40px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px" }}
        >
          <h2 style={{ fontFamily: "var(--vm-font-display)", fontSize: "19px", fontWeight: "700", margin: "0" }}>No hay resultados con estos filtros</h2>
          <p style={{ margin: "0", fontSize: "14px", color: "var(--vm-slate)", maxWidth: "460px" }}>Probá con otros filtros o borrá la búsqueda.</p>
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
              <caption className="sr">Notas</caption>
              <thead>
                <tr>
                  {["Nota", "Tema", "Estado", "Destacada", "Fecha", "Fuente"].map((c) => (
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
                  const lista = acciones(f);
                  const enConf = conf && conf.id === f.id ? lista[conf.i] : null;
                  return (
                    <tr key={f.id} style={enConf ? { background: "var(--vm-danger-row)" } : undefined}>
                      <td>
                        <button
                          type="button"
                          className="cellbtn"
                          onClick={(e) => {
                            abrio.current = e.currentTarget;
                            setDetConf(null);
                            setDetId(f.id);
                          }}
                        >
                          {f.titulo}
                        </button>
                      </td>
                      <td>
                        <span>{f.tema}</span>
                      </td>
                      <td>
                        <span style={estiloChip(f.estado === "publicada" ? "success" : "neutral")}>{f.estado === "publicada" ? "Publicada" : "Borrador"}</span>
                      </td>
                      <td>
                        <span>{f.destacada ? `Sí · orden ${f.orden}` : "—"}</span>
                      </td>
                      <td>
                        <span>{f.fecha}</span>
                        {f.programada && <span style={{ display: "block", marginTop: "2px", fontSize: "12px", color: "var(--vm-slate)" }}>{msg("notaProgramada")}</span>}
                      </td>
                      <td>
                        <span>{f.fuente || "Falta la fuente"}</span>
                        {!f.fuente && <span style={{ display: "block", marginTop: "2px", fontSize: "12px", color: "var(--vm-slate)" }}>Obligatoria para publicar</span>}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        {!enConf && (
                          <div style={{ display: "inline-flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "6px" }}>
                            <a href={`${RUTA}/${f.id}`} style={BS.g}>
                              Editar
                            </a>
                            {lista.map((a, i) => (
                              <button
                                key={a.etiqueta}
                                type="button"
                                disabled={ocupado}
                                onClick={() => (a.confirmar ? setConf({ id: f.id, i }) : a.ejecutar())}
                                style={{ ...BS[a.tono], ...(ocupado ? apagado : null) }}
                              >
                                {a.etiqueta}
                              </button>
                            ))}
                          </div>
                        )}
                        {enConf && (
                          <div role="group" aria-label="Confirmar acción" style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-end", gap: "6px", maxWidth: "320px", textAlign: "right" }}>
                            <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--vm-danger)" }}>{enConf.confirmar}</span>
                            <span style={{ display: "inline-flex", gap: "6px" }}>
                              <button type="button" disabled={ocupado} onClick={enConf.ejecutar} style={BS[enConf.peligrosa ? "rf" : "d"]}>
                                {enConf.confirmarEtiqueta ?? "Confirmar"}
                              </button>
                              <button type="button" onClick={() => setConf(null)} style={BS.g}>
                                Cancelar
                              </button>
                            </span>
                          </div>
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
              Mostrando {antes + 1}–{antes + filas.length} de {total}
            </p>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                disabled={!hrefAnterior}
                onClick={() => hrefAnterior && empezar(() => router.push(hrefAnterior))}
                style={{ ...BS.g, ...(hrefAnterior ? null : apagado) }}
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={!hrefSiguiente}
                onClick={() => hrefSiguiente && empezar(() => router.push(hrefSiguiente))}
                style={{ ...BS.g, ...(hrefSiguiente ? null : apagado) }}
              >
                Siguiente
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
