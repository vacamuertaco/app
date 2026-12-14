"use client";

import { useEffect, useRef, useState } from "react";
import { AlertaError, ErrorCampo, estiloReintentar } from "@vm/ui/diseno";
import { msg, validarVigenciaSimple } from "@vm/validacion";
import type { EfectoVigencia, ResultadoGuardarVigencia, ResultadoVistaPreviaVigencia } from "../../_acciones/tipos";
import { BS, apagado } from "../notas/estilos";
import { EncabezadoConfiguracion } from "./EstadoCargando";

/*
 * BackOffice › Configuración. Portado de BOConfiguracion.dc.html (mismo DOM y estilos, tokens en vez
 * de colores sueltos) y conectado a los datos reales. Esta tarea (T109) construye solo la tarjeta
 * «Duración de los avisos» con el aviso Simple; las demás tarjetas del diseño no tienen datos en la
 * base todavía y quedan fuera. Sin modales: la confirmación es un panel lateral (slide-over).
 * Sin imports con alias «@/»: la verificación de píxeles las usa desde otra app.
 */

export interface AccionesConfiguracion {
  vistaPrevia: (dias: string) => Promise<ResultadoVistaPreviaVigencia>;
  guardar: (dias: string) => Promise<ResultadoGuardarVigencia>;
}

export interface PropsVistaConfiguracion {
  acciones: AccionesConfiguracion;
  /** Días guardados hoy. */
  dias: number;
  /** Simple publicados (activos o pausados) que siguen esta duración. */
  simplesVigentes: number;
  /** Último cambio auditado, ya con la fecha escrita (`dd/mm/aaaa`); null si nunca se cambió. */
  ultimoCambio: { fecha: string; por: string; antes: number | null; despues: number | null } | null;
}

type Vista =
  | { tipo: "cargando" }
  | ({ tipo: "ok" } & EfectoVigencia)
  | { tipo: "error" };

const llenar = (texto: string, valores: Record<string, string | number>): string =>
  texto.replace(/\{(\w+)\}/g, (_, k: string) => String(valores[k] ?? ""));

const plural = (n: number, uno: Parameters<typeof msg>[0], varios: Parameters<typeof msg>[0]): string =>
  n === 1 ? msg(uno) : llenar(msg(varios), { n });

export function VistaConfiguracion({ acciones, dias, simplesVigentes, ultimoCambio }: PropsVistaConfiguracion) {
  const [actual, setActual] = useState(dias);
  const [valor, setValor] = useState(String(dias));
  const [intento, setIntento] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [errorGeneral, setErrorGeneral] = useState(false);
  const [guardado, setGuardado] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [vista, setVista] = useState<Vista>({ tipo: "cargando" });
  const [ocupado, setOcupado] = useState(false);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const guardarRef = useRef<HTMLButtonElement>(null);
  const campoRef = useRef<HTMLInputElement>(null);
  const pedido = useRef(0);

  const validacion = validarVigenciaSimple(valor);
  const mensajeCampo = errorServidor ?? (intento && !validacion.ok ? validacion.mensaje : "");
  const invalido = mensajeCampo !== "";
  const limpio = valor.trim() === String(actual);

  const cerrar = () => {
    if (ocupado) return;
    pedido.current += 1;
    setAbierto(false);
    guardarRef.current?.focus();
  };

  useEffect(() => {
    if (!abierto) return;
    cerrarRef.current?.focus();
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !ocupado) {
        pedido.current += 1;
        setAbierto(false);
        guardarRef.current?.focus();
      }
    };
    document.addEventListener("keydown", alTeclear);
    return () => document.removeEventListener("keydown", alTeclear);
  }, [abierto, ocupado]);

  const calcular = async (texto: string) => {
    const mio = ++pedido.current;
    setVista({ tipo: "cargando" });
    let r: ResultadoVistaPreviaVigencia;
    try {
      r = await acciones.vistaPrevia(texto);
    } catch {
      r = { tipo: "servidor" };
    }
    if (mio !== pedido.current) return;
    if (r.tipo === "ok") setVista({ tipo: "ok", dias: r.dias, recalculados: r.recalculados, pasanAVencer: r.pasanAVencer });
    else if (r.tipo === "validacion") {
      setAbierto(false);
      setErrorServidor(r.mensaje);
      setIntento(true);
    } else setVista({ tipo: "error" });
  };

  const iniciar = () => {
    setGuardado(null);
    setErrorGeneral(false);
    setErrorServidor(null);
    setIntento(true);
    const v = validarVigenciaSimple(valor);
    if (!v.ok) {
      campoRef.current?.focus();
      return;
    }
    if (v.dias === actual) {
      setGuardado(llenar(msg("configSinCambiosAviso"), { n: actual }));
      return;
    }
    setAbierto(true);
    void calcular(String(v.dias));
  };

  const confirmar = async () => {
    const v = validarVigenciaSimple(valor);
    if (!v.ok || ocupado) return;
    setOcupado(true);
    let r: ResultadoGuardarVigencia;
    try {
      r = await acciones.guardar(String(v.dias));
    } catch {
      r = { tipo: "servidor" };
    }
    setOcupado(false);
    pedido.current += 1;
    setAbierto(false);
    if (r.tipo === "ok") {
      setActual(r.dias);
      setValor(String(r.dias));
      setIntento(false);
      setGuardado(
        !r.cambio
          ? llenar(msg("configSinCambiosAviso"), { n: r.dias })
          : r.recalculados > 0
            ? msg("configGuardado")
            : llenar(msg("configGuardadoSinRecalculo"), { n: r.dias }),
      );
      guardarRef.current?.focus();
    } else if (r.tipo === "validacion") {
      setErrorServidor(r.mensaje);
      setIntento(true);
      campoRef.current?.focus();
    } else {
      setErrorGeneral(true);
    }
  };

  const descartar = () => {
    setValor(String(actual));
    setIntento(false);
    setErrorServidor(null);
    setGuardado(null);
    setErrorGeneral(false);
  };

  return (
    <>
      <EncabezadoConfiguracion />
      {errorGeneral && (
        <AlertaError
          titulo="No pudimos guardar los cambios"
          texto="Tus valores siguen acá. Probá de nuevo en unos segundos."
          accion={
            <button type="button" onClick={iniciar} style={estiloReintentar}>
              Reintentar
            </button>
          }
        />
      )}
      {guardado && (
        <div role="status" style={{ padding: "12px 14px", borderRadius: "8px", background: "var(--vm-mint)", color: "var(--vm-deep-teal)", fontSize: "14px", fontWeight: "600" }}>
          {guardado}
        </div>
      )}
      {invalido && (
        <div role="alert" style={{ padding: "12px 14px", borderRadius: "8px", background: "var(--vm-danger-bg)", color: "var(--vm-danger)", fontSize: "14px", fontWeight: "600" }}>
          {msg("configRevisarCampos")}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          iniciar();
        }}
        noValidate
        style={{ display: "contents" }}
      >
        <div className="g2b" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px", alignItems: "start" }}>
          <section
            aria-labelledby="h-dur"
            style={{ background: "var(--vm-on-dark)", border: "1px solid var(--vm-line)", borderRadius: "10px", padding: "18px", display: "flex", flexDirection: "column", gap: "16px" }}
          >
            <h2 id="h-dur" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px", margin: "0" }}>
              Duración de los avisos
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <label className="lbl" htmlFor="cf-simple">
                Duración del aviso Simple{" "}
                <span className="req" aria-hidden="true">
                  *
                </span>
                <span className="sr"> (obligatorio)</span>
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  id="cf-simple"
                  ref={campoRef}
                  className="fld num"
                  inputMode="numeric"
                  autoComplete="off"
                  value={valor}
                  onChange={(e) => {
                    setValor(e.target.value);
                    setErrorServidor(null);
                    setGuardado(null);
                  }}
                  aria-invalid={invalido ? "true" : "false"}
                  aria-describedby="h-simple i-simple e-simple"
                  style={{ maxWidth: "140px" }}
                />
                <span style={{ fontSize: "14px", color: "var(--vm-slate)" }}>días</span>
              </div>
              <span id="h-simple" className="hint">
                {msg("configVigenciaAyuda")} {msg("configVigenciaDefecto")}
              </span>
              <span id="i-simple" className="hint">
                {plural(simplesVigentes, "configVigenciaVigentesUno", "configVigenciaVigentes")}{" "}
                {ultimoCambio
                  ? llenar(msg("configUltimoCambio"), {
                      fecha: ultimoCambio.fecha,
                      antes: ultimoCambio.antes ?? "—",
                      despues: ultimoCambio.despues ?? "—",
                      quien: ultimoCambio.por,
                    })
                  : msg("configSinCambios")}
              </span>
              <ErrorCampo id="e-simple" mensaje={invalido ? mensajeCampo : undefined} />
            </div>
          </section>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button type="submit" ref={guardarRef} aria-busy={ocupado ? "true" : "false"} style={BS.d}>
            Guardar cambios
          </button>
          <button type="button" onClick={descartar} disabled={limpio && !guardado && !invalido} style={BS.g}>
            Descartar cambios
          </button>
        </div>
      </form>

      {abierto && (
        <>
          <button
            type="button"
            className="scrim"
            tabIndex={-1}
            aria-label="Cerrar panel"
            onClick={cerrar}
            style={{ position: "fixed", left: "0", right: "0", top: "0", height: "100vh", border: "0", padding: "0", background: "rgba(4,47,52,.5)", cursor: "pointer", zIndex: "90" }}
          ></button>
          <section
            className="so"
            role="dialog"
            aria-labelledby="so-config"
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
                <h2 id="so-config" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px", lineHeight: "1.25", margin: "0" }}>
                  {msg("configConfirmarTitulo")}
                </h2>
                <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "4px 0 0" }}>Duración del aviso Simple</p>
              </div>
              <button
                type="button"
                ref={cerrarRef}
                aria-label="Cerrar"
                onClick={cerrar}
                style={{ flex: "0 0 44px", width: "44px", height: "44px", border: "0", borderRadius: "8px", background: "var(--vm-mist)", color: "var(--vm-deep-teal)", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18"></path>
                </svg>
              </button>
            </header>
            <div style={{ flex: "1 1 auto", overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "14px", fontSize: "15px", lineHeight: "1.5" }}>
              <p style={{ margin: "0", fontWeight: "600" }}>
                {llenar(msg("configConfirmarCambio"), { nuevo: validacion.ok ? validacion.dias : valor, actual })}
              </p>
              <div aria-live="polite" aria-busy={vista.tipo === "cargando" ? "true" : "false"} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {vista.tipo === "cargando" && (
                  <>
                    <p className="sr" role="status">
                      {msg("configVistaPreviaCargando")}
                    </p>
                    <span className="sk" style={{ height: "16px", width: "90%" }}></span>
                    <span className="sk" style={{ height: "16px", width: "60%" }}></span>
                  </>
                )}
                {vista.tipo === "ok" && (
                  <>
                    <p style={{ margin: "0" }}>
                      {vista.recalculados === 0 ? msg("configConfirmarSinRecalculo") : plural(vista.recalculados, "configConfirmarRecalculoUno", "configConfirmarRecalculo")}
                    </p>
                    {vista.recalculados > 0 && (
                      <p style={{ margin: "0", fontWeight: "600", color: vista.pasanAVencer > 0 ? "var(--vm-danger)" : "var(--vm-ink)" }}>
                        {vista.pasanAVencer === 0 ? msg("configConfirmarNadaVence") : plural(vista.pasanAVencer, "configConfirmarVencenUno", "configConfirmarVencen")}
                      </p>
                    )}
                  </>
                )}
                {vista.tipo === "error" && (
                  <p role="alert" style={{ margin: "0", color: "var(--vm-danger)", fontWeight: "600" }}>
                    {msg("configVistaPreviaError")}{" "}
                    <button type="button" className="linkbtn" onClick={() => void calcular(valor)}>
                      Reintentar
                    </button>
                  </p>
                )}
              </div>
              <p style={{ margin: "0", fontSize: "14px", color: "var(--vm-slate)" }}>{msg("configConfirmarAuditoria")}</p>
            </div>
            <footer style={{ flex: "0 0 auto", padding: "14px 20px 18px", borderTop: "1px solid var(--vm-on-dark-muted)", display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                onClick={() => void confirmar()}
                disabled={ocupado || vista.tipo !== "ok"}
                aria-busy={ocupado ? "true" : "false"}
                style={{ ...BS.d, ...(ocupado || vista.tipo !== "ok" ? apagado : null) }}
              >
                {ocupado ? "Guardando…" : msg("configConfirmarBoton")}
              </button>
              <button type="button" onClick={cerrar} disabled={ocupado} style={BS.g}>
                Cancelar
              </button>
            </footer>
          </section>
        </>
      )}
    </>
  );
}
