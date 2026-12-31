"use client";

import Link from "next/link";
import { Fragment, startTransition, useActionState, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { css } from "@vm/ui/diseno";
import { msg, msgCon } from "@vm/validacion";
import type { AccionAviso } from "@vm/reglas";
import { cambiarEstadoAviso, type EstadoAccion } from "../(panel)/avisos/acciones";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";

/**
 * Mis avisos (MisAvisos.dc.html): filtros, vista Lista/Tarjetas, detalle en panel lateral
 * (slide-over, F-12: sin modales), acciones con confirmación en línea y toast con «Deshacer».
 * T109: el Simple vence (días de `configuracion`) y se renueva gratis en los 7 días previos con
 * «Renovar», en el lugar y con el estilo del «Renovar destaque» del diseño (texto propio).
 * Mismo DOM y estilos que el diseño. Fuera de esta fase (declarado en el PR): «Ver» (la ficha es
 * Fase 4), «Destacar» y «Renovar destaque» (sin pago, Fase 6), estadísticas (vistas, interesados,
 * guardados), «Importar avisos» y la campana de notificaciones.
 */

export interface AvisoLista {
  id: number;
  codigo: string;
  titulo: string;
  categoria: string;
  /** «Añelo (NQ)», «Remoto» o vacío. */
  lugar: string;
  estado: "borrador" | "activa" | "pausada" | "vencida" | "eliminada";
  pausadaPor: string | null;
  /** Motivo que cargó el SuperAdmin al pausarlo o eliminarlo (T76). Nunca trae datos de quien denunció. */
  motivoModeracion: string | null;
  /** Código del tipo vigente (simple, destacado, premium). */
  tipo: string;
  diasDestaque: number | null;
  publicado: string;
  guardado: string;
  eliminado: string;
  editar: string;
  acciones: AccionAviso[];
  /** Fecha de vencimiento («27/06/2027») o vacío si no tiene (borrador). */
  venceEl: string;
  /** T109: se puede renovar gratis ahora (Simple activo en los 7 días previos al vencimiento). */
  renovable: boolean;
}

export interface PropsMisAvisos {
  barra: Omit<PropsEstructuraPanel, "children" | "actual" | "pantalla">;
  avisos: AvisoLista[] | null;
  /** Días que dura el Simple (BackOffice › Configuración). */
  diasSimple: number;
  inicial?: { categoria?: string; abrir?: number; toast?: string };
}

type Tono = "danger" | "warning" | "info" | "neutral" | "success" | "premium" | "dest";
const TONE: Record<Tono, [string, string]> = {
  danger: ["#a3261b", "#fde6e3"],
  warning: ["#6b4e00", "#fdf3cf"],
  info: ["#0b4a7a", "#e1effa"],
  neutral: ["#41565e", "#e4eef0"],
  success: ["#042f34", "#b3f0d9"],
  premium: ["#16232b", "#fdc732"],
  dest: ["#ffffff", "#042f34"],
};
function chip(t: Tono, label: string) {
  return {
    label,
    style: `height: 24px; padding: 0 9px; border-radius: 4px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; white-space: nowrap; color: ${TONE[t][0]}; background: ${TONE[t][1]};`,
  };
}
const CAT_C: Record<string, string> = { Empleos: "#0b555f", Inmuebles: "#41565e", Vehículos: "#5c7780", Servicios: "#042f34" };
const CATEGORIAS = ["Empleos", "Inmuebles", "Vehículos", "Servicios"];
const ESTADOS: Record<string, AvisoLista["estado"]> = {
  Activa: "activa",
  Pausada: "pausada",
  Borrador: "borrador",
  Vencida: "vencida",
  Eliminada: "eliminada",
};
const TODOS = "Todos (sin eliminados)";

function iniciales(t: string) {
  return (
    t
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "VM"
  );
}

interface Deco extends AvisoLista {
  title: string;
  code: string;
  cat: string;
  place: string;
  stLabel: string;
  stStyle: string;
  plLabel: string;
  plStyle: string;
  ini: string;
  thumb: string;
  cover: string;
  border: string;
  dateTxt: string;
  statsTxt: string;
  planTxt: string;
  form: string;
  canEdit: boolean;
  canPause: boolean;
  canResume: boolean;
  canRepublish: boolean;
  canRenew: boolean;
  canDelete: boolean;
  confirming: boolean;
  pause: () => void;
  resume: () => void;
  republish: () => void;
  renew: () => void;
  askDel: () => void;
  cancelDel: () => void;
  doDel: () => void;
  open: () => void;
  hist: { t: string }[];
}
interface Grupo {
  name: string;
  count: string;
  items: Deco[];
}

export function VistaMisAvisos({ barra, avisos, diasSimple, inicial }: PropsMisAvisos) {
  const [fCat, setCat] = useState(
    CATEGORIAS.find((c) => c.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "") === inicial?.categoria) ?? "Todas",
  );
  const [fSt, setSt] = useState(TODOS);
  const [fQ, setQ] = useState("");
  const [view, setView] = useState<"list" | "cards">("list");
  const [confirm, setConfirm] = useState<number | null>(null);
  const [detId, setDet] = useState<number | null>(inicial?.abrir ?? null);
  const [toast, setToast] = useState<{ text: string; undo: EstadoAccion["deshacer"] } | null>(
    inicial?.toast ? { text: inicial.toast, undo: null } : null,
  );
  const [estado, ejecutar, enCurso] = useActionState(cambiarEstadoAviso, null);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  // Elemento que abrió el panel lateral (el foco vuelve ahí al cerrarlo).
  const [origen, setOrigen] = useState<HTMLElement | null>(null);

  // Resultado de una acción: se muestra el toast (patrón «ajustar estado al cambiar una prop»).
  const [ultimo, setUltimo] = useState(estado);
  if (estado !== ultimo) {
    setUltimo(estado);
    if (estado) {
      setToast({ text: estado.mensaje, undo: estado.ok ? estado.deshacer : null });
      if (estado.ok) setConfirm(null);
    }
  }

  function hacer(id: number, accion: AccionAviso | "renovar") {
    if (enCurso) return;
    const fd = new FormData();
    fd.set("aviso", String(id));
    fd.set("accion", accion);
    startTransition(() => ejecutar(fd));
  }

  // Panel lateral: foco al botón de cerrar al abrir, Escape cierra y el foco vuelve a donde estaba.
  useEffect(() => {
    if (detId === null) return;
    cerrarRef.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDet(null);
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [detId]);
  function cerrarDetalle() {
    setDet(null);
    origen?.focus();
  }

  const lista = useMemo(() => avisos ?? [], [avisos]);

  function deco(a: AvisoLista): Deco {
    const st: Record<AvisoLista["estado"], { label: string; style: string }> = {
      activa: chip("success", "Activa"),
      pausada: chip(
        "warning",
        a.pausadaPor === "reportes"
          ? "Pausada por denuncias"
          : a.pausadaPor === "moderacion"
            ? "Pausada por moderación"
            : "Pausada",
      ),
      borrador: chip("neutral", "Borrador"),
      vencida: chip("neutral", "Vencida"),
      eliminada: chip("danger", a.motivoModeracion ? "Eliminada por moderación" : "Eliminada"),
    };
    const stC = st[a.estado];
    const paid = a.tipo !== "simple" && a.diasDestaque !== null;
    const alive = a.estado !== "eliminada";
    const plan = a.tipo === "premium" ? "Premium" : a.tipo === "destacado" ? "Destacado" : "Simple";
    const pl = !paid
      ? chip("neutral", a.venceEl ? msgCon("simpleChipVence", { fecha: a.venceEl }) : msg("simpleChipGratis"))
      : chip(a.tipo === "premium" ? "premium" : "dest", `${plan} · vence en ${a.diasDestaque} días`);
    const titulo = a.titulo || "Aviso sin título";
    const hist =
      a.estado === "borrador"
        ? [{ t: `Guardado como borrador el ${a.guardado}` }]
        : [{ t: `Publicado el ${a.publicado}` }]
            .concat(a.pausadaPor === "reportes" ? [{ t: "Pausado automáticamente por denuncias" }] : [])
            .concat(a.pausadaPor === "moderacion" ? [{ t: "Pausado por la moderación" }] : [])
            .concat(
              a.estado === "eliminada"
                ? [{ t: a.motivoModeracion ? `Eliminado por la moderación el ${a.eliminado}` : `Eliminado el ${a.eliminado}` }]
                : [],
            );
    return {
      ...a,
      title: titulo,
      code: a.codigo,
      cat: a.categoria,
      place: a.lugar,
      stLabel: stC.label,
      stStyle: stC.style,
      plLabel: pl.label,
      plStyle: pl.style,
      ini: iniciales(titulo),
      thumb: `flex: 0 0 64px; height: 64px; border-radius: 10px; background: ${CAT_C[a.categoria] ?? "#042f34"}; color: #ffffff; font-family: Archivo, sans-serif; font-weight: 800; font-size: 20px; display: inline-flex; align-items: center; justify-content: center`,
      cover: `height: 120px; background: linear-gradient(135deg, ${CAT_C[a.categoria] ?? "#042f34"}, #042f34); display: flex; align-items: center; justify-content: center`,
      border:
        plan === "Premium" && paid && alive
          ? "border: 1.5px solid #fdc732;"
          : plan === "Destacado" && paid && alive
            ? "border-color: #9fb8be;"
            : "",
      dateTxt:
        a.estado === "borrador"
          ? "Sin publicar"
          : a.estado === "eliminada"
            ? `Eliminada el ${a.eliminado}`
            : `Publicado el ${a.publicado}`,
      statsTxt:
        a.estado === "borrador"
          ? "Completá el aviso y publicalo: es gratis."
          : a.motivoModeracion
            ? msgCon("moderacionMotivoLinea", { motivo: a.motivoModeracion })
            : "",
      planTxt: paid
        ? `${plan} · vence en ${a.diasDestaque} días; después sigue como Simple`
        : a.venceEl
          ? msgCon("simplePlanVence", { fecha: a.venceEl })
          : msgCon("simplePlanDura", { n: diasSimple }),
      form: a.editar,
      canEdit: alive,
      canPause: a.acciones.includes("pausar"),
      canResume: a.acciones.includes("reactivar"),
      canRepublish: a.acciones.includes("republicar"),
      canRenew: a.renovable,
      canDelete: a.acciones.includes("eliminar"),
      confirming: confirm === a.id,
      pause: () => hacer(a.id, "pausar"),
      resume: () => hacer(a.id, "reactivar"),
      republish: () => hacer(a.id, "republicar"),
      renew: () => hacer(a.id, "renovar"),
      askDel: () => setConfirm(a.id),
      cancelDel: () => setConfirm(null),
      doDel: () => hacer(a.id, "eliminar"),
      open: () => {
        setOrigen(document.activeElement as HTMLElement | null);
        setDet(a.id);
      },
      hist,
    };
  }

  const q = fQ.toLowerCase().trim();
  const vis = lista
    .filter((a) => {
      if (fCat !== "Todas" && a.categoria !== fCat) return false;
      if (fSt === TODOS) {
        if (a.estado === "eliminada") return false;
      } else if (a.estado !== ESTADOS[fSt]) return false;
      if (q && !a.titulo.toLowerCase().includes(q) && !a.codigo.toLowerCase().includes(q)) return false;
      return true;
    })
    .map(deco);
  const groups: Grupo[] = CATEGORIAS.map((c) => {
    const it = vis.filter((a) => a.cat === c);
    return { name: c, count: it.length + (it.length === 1 ? " aviso" : " avisos"), items: it };
  }).filter((g) => g.items.length);
  const filtered = fCat !== "Todas" || fSt !== TODOS || !!q;
  const det = lista.filter((a) => a.id === detId).map(deco);
  const seg = (on: boolean) =>
    `min-height: 46px; padding: 0 16px; border: 0; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; ${on ? "background: #042f34; color: #ffffff;" : "background: #ffffff; color: #042f34;"}`;
  const srv = avisos === null;
  const vacio = !srv && lista.length === 0;

  const v = {
    srvErr: srv,
    retry: () => window.location.reload(),
    isLoading: false,
    isEmpty: vacio,
    showFilters: !srv && !vacio,
    isNoRes: !srv && !vacio && vis.length === 0,
    showList: !srv && vis.length > 0,
    fCat,
    fSt,
    fQ,
    onCat: (e: ChangeEvent<HTMLSelectElement>) => setCat(e.target.value),
    onSt: (e: ChangeEvent<HTMLSelectElement>) => setSt(e.target.value),
    onQ: (e: ChangeEvent<HTMLInputElement>) => setQ(e.target.value),
    noSubmit: (e: { preventDefault: () => void }) => e.preventDefault(),
    clearF: () => {
      setCat("Todas");
      setSt(TODOS);
      setQ("");
    },
    filtered,
    countTxt:
      vis.length === 1 ? "1 aviso" : `${vis.length} avisos${filtered ? " con estos filtros" : " publicados y borradores"}`,
    isList: view === "list",
    isCards: view === "cards",
    listOn: view === "list",
    cardsOn: view === "cards",
    listStyle: seg(view === "list"),
    cardsStyle: seg(view === "cards"),
    toList: () => setView("list"),
    toCards: () => setView("cards"),
    groups,
    hasToast: !!toast,
    toastText: toast?.text ?? "",
    canUndo: !!toast?.undo,
    undo: () => {
      const u = toast?.undo;
      if (u) hacer(u.aviso, u.accion);
    },
    closeToast: () => setToast(null),
    detOpen: det.length > 0,
    det,
    detSub: det.length ? `Publicación #${det[0]!.code}` : "",
    closeDet: cerrarDetalle,
  };

  return (
    <EstructuraPanel
      {...barra}
      pantalla="p-mis-avisos"
      actual="avisos"
      superpuesto={
        <>
          {v.detOpen && (
            <>
              <div style={{ position: "sticky", top: "0", height: "0", zIndex: "90" }}>
                {" "}
                <button
                  type="button"
                  className="scrim"
                  tabIndex={-1}
                  aria-label="Cerrar panel"
                  onClick={v.closeDet}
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
                ></button>{" "}
                <section
                  className="so"
                  role="dialog"
                  aria-labelledby="so-det"
                  style={{
                    position: "absolute",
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
                  }}
                >
                  {" "}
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
                    className="vm-sb"
                  >
                    {" "}
                    <div style={{ minWidth: "0" }}>
                      <h2
                        id="so-det"
                        style={{
                          fontFamily: "var(--vm-font-display)",
                          fontWeight: "700",
                          fontSize: "21px",
                          lineHeight: "1.25",
                          margin: "0",
                        }}
                      >
                        Detalle del aviso
                      </h2>
                      <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
                        {v.detSub}
                      </p>
                    </div>{" "}
                    <button
                      type="button"
                      aria-label="Cerrar"
                      ref={cerrarRef}
                      onClick={v.closeDet}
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
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M6 6l12 12M18 6L6 18"></path>
                      </svg>
                    </button>{" "}
                  </header>{" "}
                  <div style={{ flex: "1 1 auto", overflowY: "auto", padding: "20px" }}>
                    {" "}
                    {(v.det ?? []).map((d: Deco, i: number) => (
                      <Fragment key={i}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                            <span style={css(d.stStyle)}>{d.stLabel}</span>
                            <span style={css(d.plStyle)}>{d.plLabel}</span>
                          </div>
                          <h3
                            style={{
                              fontFamily: "var(--vm-font-display)",
                              fontWeight: "700",
                              fontSize: "22px",
                              lineHeight: "1.25",
                              margin: "0",
                            }}
                          >
                            {d.title}
                          </h3>
                          {d.motivoModeracion && (
                            <div
                              style={{
                                padding: "12px 14px",
                                borderRadius: "10px",
                                border: "1px solid var(--vm-danger-border)",
                                background: "var(--vm-danger-bg)",
                                fontSize: "15px",
                                lineHeight: "1.5",
                              }}
                            >
                              <p style={{ margin: "0", fontWeight: "700", color: "var(--vm-danger)" }}>
                                {msg(d.estado === "eliminada" ? "moderacionTituloEliminado" : "moderacionTituloPausado")}
                              </p>
                              <p style={{ margin: "4px 0 0", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                                {d.motivoModeracion}
                              </p>
                              <p style={{ margin: "8px 0 0", fontSize: "14px", color: "var(--vm-slate)" }}>
                                {msg(d.estado === "eliminada" ? "moderacionAyudaEliminado" : "avisoPausadoModeracion")}
                              </p>
                            </div>
                          )}
                          <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "10px", fontSize: "15px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                              <dt style={{ color: "var(--vm-slate)" }}>Publicación</dt>
                              <dd style={{ margin: "0", fontFamily: "var(--vm-font-mono)", color: "var(--vm-deep-teal)" }}>
                                #{d.code}
                              </dd>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                              <dt style={{ color: "var(--vm-slate)" }}>Categoría</dt>
                              <dd style={{ margin: "0" }}>{d.cat}</dd>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                              <dt style={{ color: "var(--vm-slate)" }}>Localidad</dt>
                              <dd style={{ margin: "0" }}>{d.place}</dd>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                              <dt style={{ color: "var(--vm-slate)" }}>Tipo de aviso</dt>
                              <dd style={{ margin: "0", textAlign: "right" }}>{d.planTxt}</dd>
                            </div>
                            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
                              <dt style={{ color: "var(--vm-slate)" }}>Fechas</dt>
                              <dd className="num" style={{ margin: "0", textAlign: "right" }}>
                                {d.dateTxt}
                              </dd>
                            </div>
                          </dl>
                          <div>
                            <p className="lbl" style={{ margin: "0 0 8px" }}>
                              Historial
                            </p>
                            <ol
                              style={{
                                margin: "0",
                                paddingLeft: "20px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "6px",
                                fontSize: "14px",
                                color: "var(--vm-slate)",
                              }}
                            >
                              {(d.hist ?? []).map((h: { t: string }, i: number) => (
                                <Fragment key={i}>
                                  <li>{h.t}</li>
                                </Fragment>
                              ))}
                            </ol>
                          </div>
                        </div>
                      </Fragment>
                    ))}{" "}
                  </div>{" "}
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
                    {" "}
                    {(v.det ?? []).map((a: Deco, i: number) => (
                      <Fragment key={i}>
                        <div style={{ flex: "1 1 100%" }}>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                            {a.canEdit && (
                              <>
                                <a
                                  href={a.form}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    borderRadius: "8px",
                                    border: "1.5px solid var(--vm-deep-teal)",
                                    background: "var(--vm-on-dark)",
                                    color: "var(--vm-deep-teal)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  Editar
                                </a>
                              </>
                            )}
                            {a.canPause && (
                              <>
                                <button
                                  type="button"
                                  onClick={a.pause}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    borderRadius: "8px",
                                    border: "1.5px solid var(--vm-deep-teal)",
                                    background: "var(--vm-on-dark)",
                                    color: "var(--vm-deep-teal)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  Pausar
                                </button>
                              </>
                            )}
                            {a.canResume && (
                              <>
                                <button
                                  type="button"
                                  onClick={a.resume}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    borderRadius: "8px",
                                    border: "1.5px solid var(--vm-deep-teal)",
                                    background: "var(--vm-on-dark)",
                                    color: "var(--vm-deep-teal)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  Reactivar
                                </button>
                              </>
                            )}
                            {a.canRepublish && (
                              <>
                                <button
                                  type="button"
                                  onClick={a.republish}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    borderRadius: "8px",
                                    border: "1.5px solid var(--vm-deep-teal)",
                                    background: "var(--vm-on-dark)",
                                    color: "var(--vm-deep-teal)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  Republicar
                                </button>
                              </>
                            )}

                            {a.canRenew && (
                              <>
                                <button
                                  type="button"
                                  onClick={a.renew}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    border: "0",
                                    borderRadius: "8px",
                                    background: "var(--vm-yellow)",
                                    color: "var(--vm-ink)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  {msg("avisoRenovar")}
                                </button>
                              </>
                            )}
                            {a.canDelete && (
                              <>
                                <button
                                  type="button"
                                  onClick={a.askDel}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    borderRadius: "8px",
                                    border: "1.5px solid var(--vm-deep-teal)",
                                    background: "var(--vm-on-dark)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                    borderColor: "var(--vm-danger)",
                                    color: "var(--vm-danger)",
                                  }}
                                >
                                  Eliminar
                                </button>
                              </>
                            )}
                          </div>{" "}
                          {a.confirming && (
                            <>
                              <div
                                role="group"
                                aria-label="Confirmar eliminación"
                                style={{
                                  marginTop: "10px",
                                  display: "flex",
                                  flexWrap: "wrap",
                                  alignItems: "center",
                                  gap: "8px 12px",
                                  padding: "12px 14px",
                                  borderRadius: "10px",
                                  background: "var(--vm-danger-soft)",
                                  border: "1px solid var(--vm-danger-border)",
                                }}
                              >
                                <p
                                  style={{
                                    flex: "1 1 240px",
                                    margin: "0",
                                    fontSize: "14px",
                                    fontWeight: "600",
                                    color: "var(--vm-danger)",
                                  }}
                                >
                                  ¿Eliminar «{a.title}»? Deja de verse al instante y no se puede deshacer.
                                </p>
                                <button
                                  type="button"
                                  onClick={a.doDel}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    border: "0",
                                    borderRadius: "8px",
                                    background: "var(--vm-danger)",
                                    color: "var(--vm-on-dark)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  Sí, eliminar
                                </button>
                                <button
                                  type="button"
                                  onClick={a.cancelDel}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "8px",
                                    borderRadius: "8px",
                                    border: "1.5px solid var(--vm-deep-teal)",
                                    background: "var(--vm-on-dark)",
                                    color: "var(--vm-deep-teal)",
                                    font: "inherit",
                                    fontWeight: "700",
                                    textDecoration: "none",
                                    cursor: "pointer",
                                    minHeight: "40px",
                                    padding: "0 14px",
                                    fontSize: "14px",
                                  }}
                                >
                                  Cancelar
                                </button>
                              </div>
                            </>
                          )}{" "}
                        </div>
                      </Fragment>
                    ))}{" "}
                  </footer>{" "}
                </section>{" "}
              </div>
            </>
          )}
        </>
      }
    >
      <div
        style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "16px" }}
        className="vm-sb"
      >
        {" "}
        <div style={{ minWidth: "0" }}>
          <h1
            className="h1"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "38px",
              letterSpacing: "-0.02em",
              margin: "0",
            }}
          >
            Mis avisos
          </h1>
          <p style={{ fontSize: "16px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
            Publicá, pausá, destacá y seguí cada uno de tus avisos.
          </p>
        </div>{" "}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {" "}
          <Link
            className="btn-y"
            href="/cuenta/publicar"
            style={{
              minHeight: "48px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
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
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 5v14M5 12h14"></path>
            </svg>
            Publicar aviso
          </Link>{" "}
        </div>{" "}
      </div>{" "}
      {v.srvErr && (
        <>
          <div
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
              <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--vm-ink)" }}>No pudimos cargar tus avisos</p>
              <p style={{ fontSize: "14px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "2px" }}>
                Puede ser un problema de conexión. Probá de nuevo en unos segundos.
              </p>
            </div>{" "}
            <button
              type="button"
              onClick={v.retry}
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
      {v.hasToast && (
        <>
          <div
            role="status"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "8px 14px",
              padding: "12px 16px",
              borderRadius: "12px",
              background: "var(--vm-deep-teal)",
              color: "var(--vm-on-dark)",
              fontSize: "15px",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "26px",
                height: "26px",
                borderRadius: "50%",
                background: "var(--vm-mint)",
                color: "var(--vm-deep-teal)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "800",
              }}
            >
              ✓
            </span>
            <span style={{ flex: "1 1 240px", fontWeight: "600" }}>{v.toastText}</span>
            {v.canUndo && (
              <>
                <button
                  type="button"
                  onClick={v.undo}
                  style={{
                    minHeight: "40px",
                    padding: "0 14px",
                    borderRadius: "8px",
                    border: "1px solid rgba(255,255,255,.5)",
                    background: "transparent",
                    color: "var(--vm-on-dark)",
                    font: "inherit",
                    fontSize: "14px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  Deshacer
                </button>
              </>
            )}
            <button
              type="button"
              onClick={v.closeToast}
              aria-label="Cerrar aviso"
              style={{
                width: "40px",
                height: "40px",
                border: "0",
                borderRadius: "8px",
                background: "transparent",
                color: "var(--vm-on-dark)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18"></path>
              </svg>
            </button>
          </div>
        </>
      )}{" "}
      {v.showFilters && (
        <>
          <form
            role="search"
            aria-label="Filtrar avisos"
            onSubmit={v.noSubmit}
            style={{
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              padding: "16px",
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              alignItems: "flex-end",
            }}
          >
            {" "}
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", flex: "1 1 180px", minWidth: "0" }}>
              <span className="lbl">Categoría</span>
              <select className="fld" value={v.fCat} onChange={v.onCat}>
                <option>Todas</option>
                <option>Empleos</option>
                <option>Inmuebles</option>
                <option>Vehículos</option>
                <option>Servicios</option>
              </select>
            </label>{" "}
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", flex: "1 1 180px", minWidth: "0" }}>
              <span className="lbl">Estado</span>
              <select className="fld" value={v.fSt} onChange={v.onSt}>
                <option>Todos (sin eliminados)</option>
                <option>Activa</option>
                <option>Pausada</option>
                <option>Borrador</option>
                <option>Eliminada</option>
              </select>
            </label>{" "}
            <label style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "0", flex: "2 1 260px" }}>
              <span className="lbl">Buscar</span>
              <input
                className="fld"
                type="search"
                value={v.fQ}
                onChange={v.onQ}
                placeholder="Título o código, por ejemplo VM-2045"
              />
            </label>{" "}
            <div
              role="group"
              aria-label="Vista"
              style={{
                display: "inline-flex",
                border: "1px solid var(--vm-line-strong)",
                borderRadius: "8px",
                overflow: "hidden",
              }}
            >
              <button type="button" aria-pressed={v.listOn} onClick={v.toList} style={css(v.listStyle)}>
                Lista
              </button>
              <button type="button" aria-pressed={v.cardsOn} onClick={v.toCards} style={css(v.cardsStyle)}>
                Tarjetas
              </button>
            </div>{" "}
          </form>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px" }}>
            <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "0" }}>
              {v.countTxt}
            </p>
            {v.filtered && (
              <>
                <button type="button" className="linkbtn" onClick={v.clearF}>
                  Borrar filtros
                </button>
              </>
            )}
          </div>
        </>
      )}{" "}
      {v.isLoading && (
        <>
          <div aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <p className="sr" role="status">
              Cargando tus avisos…
            </p>{" "}
            <div
              style={{
                padding: "18px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                display: "grid",
                gridTemplateColumns: "56px minmax(0, 1fr)",
                gap: "16px",
              }}
            >
              <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "10px" }}></span>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <span className="sk" style={{ width: "55%", height: "18px" }}></span>
                <span className="sk" style={{ width: "35%", height: "14px" }}></span>
                <span className="sk" style={{ width: "70%", height: "14px" }}></span>
              </div>
            </div>{" "}
            <div
              style={{
                padding: "18px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                display: "grid",
                gridTemplateColumns: "56px minmax(0, 1fr)",
                gap: "16px",
              }}
            >
              <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "10px" }}></span>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <span className="sk" style={{ width: "55%", height: "18px" }}></span>
                <span className="sk" style={{ width: "35%", height: "14px" }}></span>
                <span className="sk" style={{ width: "70%", height: "14px" }}></span>
              </div>
            </div>{" "}
            <div
              style={{
                padding: "18px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                display: "grid",
                gridTemplateColumns: "56px minmax(0, 1fr)",
                gap: "16px",
              }}
            >
              <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "10px" }}></span>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <span className="sk" style={{ width: "55%", height: "18px" }}></span>
                <span className="sk" style={{ width: "35%", height: "14px" }}></span>
                <span className="sk" style={{ width: "70%", height: "14px" }}></span>
              </div>
            </div>{" "}
            <div
              style={{
                padding: "18px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                display: "grid",
                gridTemplateColumns: "56px minmax(0, 1fr)",
                gap: "16px",
              }}
            >
              <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "10px" }}></span>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <span className="sk" style={{ width: "55%", height: "18px" }}></span>
                <span className="sk" style={{ width: "35%", height: "14px" }}></span>
                <span className="sk" style={{ width: "70%", height: "14px" }}></span>
              </div>
            </div>{" "}
          </div>
        </>
      )}{" "}
      {v.isEmpty && (
        <>
          <div
            role="status"
            style={{
              padding: "48px 24px",
              border: "1px dashed var(--vm-line-strong)",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
              textAlign: "center",
            }}
          >
            {" "}
            <span
              aria-hidden="true"
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                background: "var(--vm-mist)",
                color: "var(--vm-deep-teal)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "26px",
                fontWeight: "800",
              }}
            >
              +
            </span>{" "}
            <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", margin: "0" }}>
              Todavía no publicaste avisos
            </h2>{" "}
            <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "480px", margin: "0" }}>
              {msgCon("simpleMisAvisosVacio", { n: diasSimple })}
            </p>{" "}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "4px" }}>
              <Link
                href="/cuenta/publicar"
                style={{
                  minHeight: "48px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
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
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14M5 12h14"></path>
                </svg>
                Publicar aviso
              </Link>
            </div>{" "}
          </div>
        </>
      )}{" "}
      {v.isNoRes && (
        <>
          <div
            role="status"
            style={{
              padding: "48px 24px",
              border: "1px dashed var(--vm-line-strong)",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
              textAlign: "center",
            }}
          >
            {" "}
            <span
              aria-hidden="true"
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                background: "var(--vm-mist)",
                color: "var(--vm-deep-teal)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "26px",
                fontWeight: "800",
              }}
            >
              ?
            </span>{" "}
            <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", margin: "0" }}>
              No hay avisos con estos filtros
            </h2>{" "}
            <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "480px", margin: "0" }}>
              Probá con otra categoría, otro estado o borrá la búsqueda.
            </p>{" "}
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "4px" }}>
              <button
                type="button"
                onClick={v.clearF}
                style={{
                  minHeight: "48px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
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
            </div>{" "}
          </div>
        </>
      )}{" "}
      {v.showList && (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
            {" "}
            {(v.groups ?? []).map((g: Grupo, i: number) => (
              <Fragment key={i}>
                <section aria-label={g.name} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", margin: "0" }}>
                    {g.name}{" "}
                    <span
                      className="num"
                      style={{
                        fontFamily: "'Public Sans', sans-serif",
                        fontWeight: "600",
                        fontSize: "15px",
                        color: "var(--vm-slate)",
                      }}
                    >
                      · {g.count}
                    </span>
                  </h2>{" "}
                  {v.isList && (
                    <>
                      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        {" "}
                        {(g.items ?? []).map((a: Deco, i: number) => (
                          <Fragment key={i}>
                            <article
                              style={{
                                background: "var(--vm-on-dark)",
                                border: "1px solid var(--vm-on-dark-muted)",
                                borderRadius: "12px",
                                padding: "16px 18px",
                                ...css(a.border),
                              }}
                            >
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "14px 18px", alignItems: "flex-start" }}>
                                <span aria-hidden="true" style={css(a.thumb)}>
                                  {a.ini}
                                </span>
                                <div
                                  style={{
                                    minWidth: "0",
                                    flex: "1 1 280px",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "6px",
                                  }}
                                >
                                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                    <span style={css(a.stStyle)}>{a.stLabel}</span>
                                    <span style={css(a.plStyle)}>{a.plLabel}</span>
                                  </div>
                                  <h3
                                    style={{
                                      fontFamily: "var(--vm-font-display)",
                                      fontWeight: "700",
                                      fontSize: "18px",
                                      lineHeight: "1.3",
                                      margin: "0",
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={a.open}
                                      style={{
                                        border: "0",
                                        background: "none",
                                        padding: "0",
                                        font: "inherit",
                                        color: "var(--vm-deep-teal)",
                                        textAlign: "left",
                                        cursor: "pointer",
                                        textDecoration: "underline",
                                        textDecorationColor: "var(--vm-line-accent)",
                                        textUnderlineOffset: "4px",
                                      }}
                                    >
                                      {a.title}
                                    </button>
                                  </h3>
                                  <p className="num" style={{ fontSize: "13px", color: "var(--vm-slate)", margin: "0" }}>
                                    <code style={{ fontFamily: "var(--vm-font-mono)", color: "var(--vm-deep-teal)" }}>
                                      #{a.code}
                                    </code>{" "}
                                    · {a.cat} · {a.place} · {a.dateTxt}
                                  </p>
                                  {a.statsTxt && (
                                    <>
                                      <p className="num" style={{ fontSize: "14px", color: "var(--vm-ink)", margin: "0" }}>
                                        {a.statsTxt}
                                      </p>
                                    </>
                                  )}
                                </div>
                              </div>
                              <div
                                style={{
                                  marginTop: "12px",
                                  paddingTop: "12px",
                                  borderTop: "1px solid var(--vm-line-soft)",
                                }}
                              >
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                  {a.canEdit && (
                                    <>
                                      <a
                                        href={a.form}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid var(--vm-deep-teal)",
                                          background: "var(--vm-on-dark)",
                                          color: "var(--vm-deep-teal)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        Editar
                                      </a>
                                    </>
                                  )}
                                  {a.canPause && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={a.pause}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid var(--vm-deep-teal)",
                                          background: "var(--vm-on-dark)",
                                          color: "var(--vm-deep-teal)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        Pausar
                                      </button>
                                    </>
                                  )}
                                  {a.canResume && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={a.resume}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid var(--vm-deep-teal)",
                                          background: "var(--vm-on-dark)",
                                          color: "var(--vm-deep-teal)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        Reactivar
                                      </button>
                                    </>
                                  )}
                                  {a.canRepublish && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={a.republish}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid var(--vm-deep-teal)",
                                          background: "var(--vm-on-dark)",
                                          color: "var(--vm-deep-teal)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        Republicar
                                      </button>
                                    </>
                                  )}

                                  {a.canRenew && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={a.renew}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          border: "0",
                                          borderRadius: "8px",
                                          background: "var(--vm-yellow)",
                                          color: "var(--vm-ink)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        {msg("avisoRenovar")}
                                      </button>
                                    </>
                                  )}
                                  {a.canDelete && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={a.askDel}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid var(--vm-deep-teal)",
                                          background: "var(--vm-on-dark)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                          borderColor: "var(--vm-danger)",
                                          color: "var(--vm-danger)",
                                        }}
                                      >
                                        Eliminar
                                      </button>
                                    </>
                                  )}
                                </div>{" "}
                                {a.confirming && (
                                  <>
                                    <div
                                      role="group"
                                      aria-label="Confirmar eliminación"
                                      style={{
                                        marginTop: "10px",
                                        display: "flex",
                                        flexWrap: "wrap",
                                        alignItems: "center",
                                        gap: "8px 12px",
                                        padding: "12px 14px",
                                        borderRadius: "10px",
                                        background: "var(--vm-danger-soft)",
                                        border: "1px solid var(--vm-danger-border)",
                                      }}
                                    >
                                      <p
                                        style={{
                                          flex: "1 1 240px",
                                          margin: "0",
                                          fontSize: "14px",
                                          fontWeight: "600",
                                          color: "var(--vm-danger)",
                                        }}
                                      >
                                        ¿Eliminar «{a.title}»? Deja de verse al instante y no se puede deshacer.
                                      </p>
                                      <button
                                        type="button"
                                        onClick={a.doDel}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          border: "0",
                                          borderRadius: "8px",
                                          background: "var(--vm-danger)",
                                          color: "var(--vm-on-dark)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        Sí, eliminar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={a.cancelDel}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          gap: "8px",
                                          borderRadius: "8px",
                                          border: "1.5px solid var(--vm-deep-teal)",
                                          background: "var(--vm-on-dark)",
                                          color: "var(--vm-deep-teal)",
                                          font: "inherit",
                                          fontWeight: "700",
                                          textDecoration: "none",
                                          cursor: "pointer",
                                          minHeight: "40px",
                                          padding: "0 14px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        Cancelar
                                      </button>
                                    </div>
                                  </>
                                )}{" "}
                              </div>
                            </article>
                          </Fragment>
                        ))}{" "}
                      </div>
                    </>
                  )}{" "}
                  {v.isCards && (
                    <>
                      <div
                        className="g3c"
                        style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px" }}
                      >
                        {" "}
                        {(g.items ?? []).map((a: Deco, i: number) => (
                          <Fragment key={i}>
                            <article
                              style={{
                                background: "var(--vm-on-dark)",
                                border: "1px solid var(--vm-on-dark-muted)",
                                borderRadius: "12px",
                                overflow: "hidden",
                                display: "flex",
                                flexDirection: "column",
                                ...css(a.border),
                              }}
                            >
                              <div aria-hidden="true" style={css(a.cover)}>
                                <span
                                  style={{
                                    fontFamily: "var(--vm-font-display)",
                                    fontWeight: "800",
                                    fontSize: "28px",
                                    color: "rgba(255,255,255,.9)",
                                  }}
                                >
                                  {a.ini}
                                </span>
                              </div>
                              <div
                                style={{
                                  padding: "16px",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: "12px",
                                  flex: "1",
                                }}
                              >
                                <div
                                  style={{
                                    minWidth: "0",
                                    flex: "1 1 280px",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "6px",
                                  }}
                                >
                                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                    <span style={css(a.stStyle)}>{a.stLabel}</span>
                                    <span style={css(a.plStyle)}>{a.plLabel}</span>
                                  </div>
                                  <h3
                                    style={{
                                      fontFamily: "var(--vm-font-display)",
                                      fontWeight: "700",
                                      fontSize: "18px",
                                      lineHeight: "1.3",
                                      margin: "0",
                                    }}
                                  >
                                    <button
                                      type="button"
                                      onClick={a.open}
                                      style={{
                                        border: "0",
                                        background: "none",
                                        padding: "0",
                                        font: "inherit",
                                        color: "var(--vm-deep-teal)",
                                        textAlign: "left",
                                        cursor: "pointer",
                                        textDecoration: "underline",
                                        textDecorationColor: "var(--vm-line-accent)",
                                        textUnderlineOffset: "4px",
                                      }}
                                    >
                                      {a.title}
                                    </button>
                                  </h3>
                                  <p className="num" style={{ fontSize: "13px", color: "var(--vm-slate)", margin: "0" }}>
                                    <code style={{ fontFamily: "var(--vm-font-mono)", color: "var(--vm-deep-teal)" }}>
                                      #{a.code}
                                    </code>{" "}
                                    · {a.cat} · {a.place} · {a.dateTxt}
                                  </p>
                                  {a.statsTxt && (
                                    <>
                                      <p className="num" style={{ fontSize: "14px", color: "var(--vm-ink)", margin: "0" }}>
                                        {a.statsTxt}
                                      </p>
                                    </>
                                  )}
                                </div>
                                <div style={{ marginTop: "auto" }}>
                                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                    {a.canEdit && (
                                      <>
                                        <a
                                          href={a.form}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "8px",
                                            border: "1.5px solid var(--vm-deep-teal)",
                                            background: "var(--vm-on-dark)",
                                            color: "var(--vm-deep-teal)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          Editar
                                        </a>
                                      </>
                                    )}
                                    {a.canPause && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={a.pause}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "8px",
                                            border: "1.5px solid var(--vm-deep-teal)",
                                            background: "var(--vm-on-dark)",
                                            color: "var(--vm-deep-teal)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          Pausar
                                        </button>
                                      </>
                                    )}
                                    {a.canResume && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={a.resume}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "8px",
                                            border: "1.5px solid var(--vm-deep-teal)",
                                            background: "var(--vm-on-dark)",
                                            color: "var(--vm-deep-teal)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          Reactivar
                                        </button>
                                      </>
                                    )}
                                    {a.canRepublish && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={a.republish}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "8px",
                                            border: "1.5px solid var(--vm-deep-teal)",
                                            background: "var(--vm-on-dark)",
                                            color: "var(--vm-deep-teal)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          Republicar
                                        </button>
                                      </>
                                    )}

                                    {a.canRenew && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={a.renew}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            border: "0",
                                            borderRadius: "8px",
                                            background: "var(--vm-yellow)",
                                            color: "var(--vm-ink)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          {msg("avisoRenovar")}
                                        </button>
                                      </>
                                    )}
                                    {a.canDelete && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={a.askDel}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "8px",
                                            border: "1.5px solid var(--vm-deep-teal)",
                                            background: "var(--vm-on-dark)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                            borderColor: "var(--vm-danger)",
                                            color: "var(--vm-danger)",
                                          }}
                                        >
                                          Eliminar
                                        </button>
                                      </>
                                    )}
                                  </div>{" "}
                                  {a.confirming && (
                                    <>
                                      <div
                                        role="group"
                                        aria-label="Confirmar eliminación"
                                        style={{
                                          marginTop: "10px",
                                          display: "flex",
                                          flexWrap: "wrap",
                                          alignItems: "center",
                                          gap: "8px 12px",
                                          padding: "12px 14px",
                                          borderRadius: "10px",
                                          background: "var(--vm-danger-soft)",
                                          border: "1px solid var(--vm-danger-border)",
                                        }}
                                      >
                                        <p
                                          style={{
                                            flex: "1 1 240px",
                                            margin: "0",
                                            fontSize: "14px",
                                            fontWeight: "600",
                                            color: "var(--vm-danger)",
                                          }}
                                        >
                                          ¿Eliminar «{a.title}»? Deja de verse al instante y no se puede deshacer.
                                        </p>
                                        <button
                                          type="button"
                                          onClick={a.doDel}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            border: "0",
                                            borderRadius: "8px",
                                            background: "var(--vm-danger)",
                                            color: "var(--vm-on-dark)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          Sí, eliminar
                                        </button>
                                        <button
                                          type="button"
                                          onClick={a.cancelDel}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            gap: "8px",
                                            borderRadius: "8px",
                                            border: "1.5px solid var(--vm-deep-teal)",
                                            background: "var(--vm-on-dark)",
                                            color: "var(--vm-deep-teal)",
                                            font: "inherit",
                                            fontWeight: "700",
                                            textDecoration: "none",
                                            cursor: "pointer",
                                            minHeight: "40px",
                                            padding: "0 14px",
                                            fontSize: "14px",
                                          }}
                                        >
                                          Cancelar
                                        </button>
                                      </div>
                                    </>
                                  )}{" "}
                                </div>
                              </div>
                            </article>
                          </Fragment>
                        ))}{" "}
                      </div>
                    </>
                  )}{" "}
                </section>
              </Fragment>
            ))}{" "}
          </div>
        </>
      )}{" "}
    </EstructuraPanel>
  );
}
