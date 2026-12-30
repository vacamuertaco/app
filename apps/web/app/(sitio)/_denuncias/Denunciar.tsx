"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AlertaError, ErrorCampo, estiloReintentar } from "@vm/ui/diseno";
import {
  LARGO_MAXIMO_DENUNCIA,
  MOTIVOS_DENUNCIA,
  esquemaDenuncia,
  msg,
  validar,
  type ErroresPorCampo,
} from "@vm/validacion";
import { precargarRecaptcha, tokenRecaptcha, type ConfigRecaptcha } from "../_contactos/recaptcha-cliente";
import { enviarDenuncia } from "./acciones";

/**
 * «Denunciar» (T82; F-10, F-12): el pie «Publicación #código · Denunciar» y el panel lateral con el
 * formulario (FichaEmpleo.dc.html, el mismo contenido de ReportarAviso.dc.html). No sabe nada de la
 * sección: sirve igual para la ficha de Inmuebles, Vehículos y Servicios.
 *
 * Uso: `<ProveedorDenuncia aviso recaptcha>` envuelve la ficha y adentro van `<PieAviso />` y, donde el
 * diseño lo pide, `<EnlaceDenunciar>`.
 *
 * Desvíos declarados (decisiones del 30/12/2026): donde el diseño promete la pausa automática y el
 * email con el resultado, va el texto de lo que pasa hoy (`denRevision`, `denEmailAyuda`).
 */
interface AvisoDenunciado {
  id: number;
  codigo: string;
  titulo: string;
}

interface Contexto {
  aviso: AvisoDenunciado;
  abrir: (e: MouseEvent<HTMLElement>) => void;
}
const Ctx = createContext<Contexto | null>(null);

function useDenuncia(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("Falta ProveedorDenuncia");
  return c;
}

export function ProveedorDenuncia({ aviso, recaptcha, children }: { aviso: AvisoDenunciado; recaptcha: ConfigRecaptcha | null; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  // Quién abrió el panel: el foco vuelve ahí al cerrarlo.
  const origen = useRef<HTMLElement | null>(null);

  const abrir = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      e.preventDefault();
      origen.current = e.currentTarget;
      precargarRecaptcha(recaptcha);
      setAbierto(true);
    },
    [recaptcha],
  );
  const cerrar = useCallback(() => {
    setAbierto(false);
    origen.current?.focus();
  }, []);

  const valor = useMemo(() => ({ aviso, abrir }), [aviso, abrir]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      {abierto &&
        createPortal(
          <PanelDenuncia aviso={aviso} recaptcha={recaptcha} cerrar={cerrar} />,
          document.getElementById("vm-capa") ?? document.body,
        )}
    </Ctx.Provider>
  );
}

function Bandera() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 21V4M5 4h11l-2 4 2 4H5"></path>
    </svg>
  );
}

const sCodigo: CSSProperties = { fontFamily: "var(--vm-font-mono)", color: "var(--vm-deep-teal)" };

/** Pie de toda ficha: «Publicación #VM-1048 · Denunciar». */
export function PieAviso() {
  const { aviso, abrir } = useDenuncia();
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "4px 10px",
        paddingTop: "16px",
        borderTop: "1px solid var(--vm-on-dark-muted)",
        fontSize: "14px",
        color: "var(--vm-slate)",
      }}
    >
      <span className="num">
        Publicación <code style={sCodigo}>{`#${aviso.codigo}`}</code>
      </span>
      <span aria-hidden="true">·</span>
      <button type="button" className="linkbtn" onClick={abrir} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
        <Bandera />
        Denunciar
      </button>
    </div>
  );
}

/** «reportá este aviso» dentro de un texto: el enlace `#denunciar` del diseño. */
export function EnlaceDenunciar({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  const { abrir } = useDenuncia();
  return (
    <a href="#denunciar" role="button" onClick={abrir} style={style}>
      {children}
    </a>
  );
}

const sBoton: CSSProperties = {
  minHeight: "48px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "0 22px",
  border: "0",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "15px",
  fontWeight: "700",
  textDecoration: "none",
  cursor: "pointer",
};
const sColumna: CSSProperties = { display: "flex", flexDirection: "column", gap: "6px" };

function Obligatorio() {
  return (
    <>
      {" "}
      <span className="req" aria-hidden="true">
        *
      </span>
      <span className="sr"> (obligatorio)</span>
    </>
  );
}

function PanelDenuncia({ aviso, recaptcha, cerrar }: { aviso: AvisoDenunciado; recaptcha: ConfigRecaptcha | null; cerrar: () => void }) {
  const base = useId();
  const id = (c: string) => `${base}-${c}`;
  const [motivo, setMotivo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [email, setEmail] = useState("");
  const [errores, setErrores] = useState<ErroresPorCampo>({});
  const [falla, setFalla] = useState<{ mensaje: string; reintentar: boolean } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const botonCerrar = useRef<HTMLButtonElement>(null);
  const tituloExito = useRef<HTMLHeadingElement>(null);
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    botonCerrar.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [cerrar]);
  useEffect(() => {
    if (codigo) tituloExito.current?.focus({ preventScroll: true });
  }, [codigo]);

  /** Al corregir un campo marcado, su error se va. */
  const limpiar = (campo: string) => {
    if (errores[campo]) setErrores((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== campo)));
  };
  const mostrarErrores = (e: ErroresPorCampo) => {
    setErrores(e);
    window.requestAnimationFrame(() => {
      const campo = formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (campo?.matches("fieldset") ? campo.querySelector<HTMLElement>("input") : campo)?.focus();
    });
  };

  async function enviar(e?: FormEvent) {
    e?.preventDefault();
    if (enviando) return;
    setFalla(null);
    const v = validar(esquemaDenuncia, { motivo, descripcion, email });
    if (!v.ok) return mostrarErrores(v.errores);
    setErrores({});
    setEnviando(true);
    try {
      const token = await tokenRecaptcha(recaptcha, "denunciar");
      const r = await enviarDenuncia({ avisoId: aviso.id, ...v.datos, recaptcha: token });
      if (r.estado === "enviada") setCodigo(r.codigo);
      else if (r.estado === "validacion") mostrarErrores(r.errores);
      else setFalla(r);
    } catch {
      setFalla({ mensaje: msg("denErrorTexto"), reintentar: true });
    } finally {
      setEnviando(false);
    }
  }

  const invalido = (c: string) => (errores[c] ? true : undefined);
  const hayErrores = Object.keys(errores).length > 0;

  return (
    <div style={{ position: "sticky", top: "0", height: "0", zIndex: "90" }}>
      <button
        type="button"
        className="scrim"
        tabIndex={-1}
        aria-label="Cerrar panel"
        onClick={cerrar}
        style={{
          position: "absolute",
          left: "0",
          right: "0",
          top: "0",
          height: "100vh",
          border: "0",
          padding: "0",
          background: "rgba(4,47,52,.5)",
          cursor: "pointer",
        }}
      ></button>
      <section
        className="so"
        role="dialog"
        aria-labelledby={id("titulo")}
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
          style={{
            flex: "0 0 auto",
            padding: "16px 20px",
            borderBottom: "1px solid var(--vm-on-dark-muted)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ minWidth: "0" }}>
            <h2
              id={id("titulo")}
              style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px", lineHeight: "1.25", margin: "0" }}
            >
              {msg("denTitulo")}
            </h2>
            <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
              {`Publicación #${aviso.codigo}`}
            </p>
          </div>
          <button
            ref={botonCerrar}
            type="button"
            aria-label="Cerrar"
            onClick={cerrar}
            style={{
              flex: "0 0 44px",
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
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
          </button>
        </header>

        <div style={{ flex: "1 1 auto", overflowY: "auto", padding: "20px" }}>
          {codigo === null ? (
            <form
              ref={formulario}
              id={id("form")}
              noValidate
              onSubmit={(e) => void enviar(e)}
              style={{ display: "flex", flexDirection: "column", gap: "18px" }}
            >
              {falla && (
                <AlertaError
                  titulo={msg("denErrorTitulo")}
                  texto={falla.mensaje}
                  accion={
                    falla.reintentar && (
                      <button type="button" onClick={() => void enviar()} style={estiloReintentar}>
                        Reintentar
                      </button>
                    )
                  }
                />
              )}
              {hayErrores && (
                <p
                  role="alert"
                  style={{
                    padding: "12px 14px",
                    borderRadius: "10px",
                    background: "var(--vm-danger-soft)",
                    border: "1px solid var(--vm-danger-border)",
                    fontSize: "14px",
                    fontWeight: "600",
                    color: "var(--vm-danger)",
                  }}
                >
                  {msg("denRevisar")}
                </p>
              )}
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  alignItems: "center",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  background: "var(--vm-surface-alt)",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    flex: "0 0 40px",
                    height: "40px",
                    borderRadius: "10px",
                    background: "var(--vm-mist)",
                    color: "var(--vm-deep-teal)",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Bandera />
                </span>
                <div style={{ minWidth: "0" }}>
                  <p style={{ fontSize: "15px", fontWeight: "700", lineHeight: "1.35", overflowWrap: "anywhere" }}>{aviso.titulo}</p>
                  <p className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
                    Publicación <code style={sCodigo}>{`#${aviso.codigo}`}</code>
                  </p>
                </div>
              </div>
              <fieldset
                role="radiogroup"
                aria-required="true"
                aria-invalid={invalido("motivo")}
                aria-describedby={errores.motivo ? id("e-motivo") : undefined}
                style={{ border: "0", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "2px" }}
              >
                <legend className="lbl" style={{ float: "left", width: "100%", padding: "0", marginBottom: "8px" }}>
                  Motivo
                  <Obligatorio />
                </legend>
                {MOTIVOS_DENUNCIA.map((m) => (
                  <label
                    key={m.clave}
                    style={{ minHeight: "44px", display: "flex", alignItems: "center", gap: "12px", fontSize: "15px", cursor: "pointer" }}
                  >
                    <input
                      type="radio"
                      name="rep-motivo"
                      value={m.clave}
                      checked={motivo === m.clave}
                      onChange={() => {
                        setMotivo(m.clave);
                        limpiar("motivo");
                      }}
                      style={{ width: "20px", height: "20px", margin: "0", accentColor: "var(--vm-deep-teal)" }}
                    />
                    {m.etiqueta}
                  </label>
                ))}
                <ErrorCampo id={id("e-motivo")} mensaje={errores.motivo} />
              </fieldset>
              <div style={sColumna}>
                <label className="lbl" htmlFor={id("descripcion")}>
                  Descripción
                  <Obligatorio />
                </label>
                <textarea
                  id={id("descripcion")}
                  className="fld"
                  value={descripcion}
                  maxLength={LARGO_MAXIMO_DENUNCIA}
                  aria-required="true"
                  aria-invalid={invalido("descripcion")}
                  aria-describedby={[id("h-descripcion"), errores.descripcion && id("e-descripcion")].filter(Boolean).join(" ")}
                  placeholder={msg("denDescripcionEjemplo")}
                  onChange={(e) => {
                    setDescripcion(e.target.value);
                    limpiar("descripcion");
                  }}
                ></textarea>
                <span style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                  <span id={id("h-descripcion")} className="hint">
                    {msg("denDescripcionAyuda")}
                  </span>
                  <span className="hint num">{`${descripcion.length} / ${LARGO_MAXIMO_DENUNCIA}`}</span>
                </span>
                <ErrorCampo id={id("e-descripcion")} mensaje={errores.descripcion} />
              </div>
              <div style={sColumna}>
                <label className="lbl" htmlFor={id("email")}>
                  Tu email <span style={{ fontWeight: "400", color: "var(--vm-slate)" }}>(opcional)</span>
                </label>
                <input
                  id={id("email")}
                  className="fld"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={invalido("email")}
                  aria-describedby={[id("h-email"), errores.email && id("e-email")].filter(Boolean).join(" ")}
                  placeholder="tu@email.com"
                  onChange={(e) => {
                    setEmail(e.target.value);
                    limpiar("email");
                  }}
                />
                <span id={id("h-email")} className="hint">
                  {msg("denEmailAyuda")}
                </span>
                <ErrorCampo id={id("e-email")} mensaje={errores.email} />
              </div>
              <p
                className="hint"
                style={{ padding: "12px 14px", borderRadius: "10px", background: "var(--vm-mist)", color: "var(--vm-ink)" }}
              >
                {`${msg("denRevision")} ${msg("denCuidado")}`}
              </p>
            </form>
          ) : (
            <div role="status" style={{ display: "flex", flexDirection: "column", gap: "14px", alignItems: "flex-start", paddingTop: "8px" }}>
              <span
                aria-hidden="true"
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  background: "var(--vm-success-bg)",
                  color: "var(--vm-deep-teal)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12.5l4.5 4.5L19 7.5"></path>
                </svg>
              </span>
              <h3
                ref={tituloExito}
                tabIndex={-1}
                style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "24px", margin: "0", outline: "none" }}
              >
                {msg("denExito")}
              </h3>
              <p className="num" style={{ fontSize: "16px", lineHeight: "1.6", margin: "0" }}>
                Número de denuncia: <code style={{ ...sCodigo, fontWeight: "600" }}>{codigo}</code>
              </p>
              <p style={{ fontSize: "15px", lineHeight: "1.6", color: "var(--vm-slate)", margin: "0" }}>{msg("denRevision")}</p>
            </div>
          )}
        </div>

        <footer
          style={{
            flex: "0 0 auto",
            padding: "14px 20px 18px",
            borderTop: "1px solid var(--vm-on-dark-muted)",
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          {codigo === null ? (
            <>
              <button
                type="button"
                onClick={cerrar}
                style={{
                  ...sBoton,
                  border: "1.5px solid var(--vm-deep-teal)",
                  background: "var(--vm-on-dark)",
                  color: "var(--vm-deep-teal)",
                  flex: "1 1 140px",
                }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form={id("form")}
                aria-busy={enviando}
                style={{ ...sBoton, background: "var(--vm-yellow)", color: "var(--vm-ink)", flex: "2 1 200px" }}
              >
                {enviando ? "Enviando…" : "Enviar denuncia"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={cerrar}
              style={{ ...sBoton, background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)", flex: "1 1 100%" }}
            >
              Cerrar
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
