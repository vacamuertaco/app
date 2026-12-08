"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Fragment,
  useActionState,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { css } from "@vm/ui/diseno";
import { guardarDatos } from "../(panel)/publicar/acciones";
import type { EstadoPaso } from "../(panel)/publicar/tipos";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";
import "./editor.css";

/**
 * Publicar, paso 2 (PublicarEmpleo.dc.html): datos del empleo con vista previa en vivo.
 *
 * Mismo DOM y estilos que el diseño. Las listas salen de la base (DA-06): «Sector» = rubro,
 * «Carga laboral» = empleo_jornada, «Diagrama» = empleo_regimen, «Nivel» = empleo_experiencia.
 * Cambios declarados en el informe del PR:
 * - «Sobre el puesto» usa el editor de texto enriquecido (Tiptap, carga diferida) en lugar del
 *   textarea; todo el HTML se sanea en el servidor (packages/validacion/src/html.ts).
 * - Preguntas: hasta 5 (PRD §6.3) y editables.
 * - Remoto: la localidad no se pide (el campo queda deshabilitado).
 * - Postulaciones: canal (email o web de la empresa), teléfono y «Pedir CV» son [PROPUESTA]; el
 *   diseño no los trae. El email y el teléfono de contacto nunca se publican (DA-25).
 */

const EditorDescripcion = dynamic(() => import("./EditorDescripcion"), {
  ssr: false,
  loading: () => <div className="vm-editor" aria-hidden="true" style={{ minHeight: "152px" }} />,
});

export interface Opcion {
  clave: string;
  etiqueta: string;
}

export interface DatosFormularioEmpleo {
  id: number;
  /** Un aviso ya publicado se edita en la misma pantalla, sin los pasos. */
  borrador: boolean;
  titulo: string;
  descripcionHtml: string;
  categoriaId: number | null;
  localidadId: number | null;
  moneda: "ARS" | "USD";
  desde: string;
  hasta: string;
  oculto: boolean;
  confidencial: boolean;
  nombre: string;
  contactoEmail: string;
  contactoTelefono: string;
  redireccionUrl: string | null;
  pedirCv: boolean;
  experiencia: string;
  jornada: string;
  regimen: string;
  presencialidad: string;
  vacantes: string;
  tareas: string;
  requisitos: string;
  beneficios: string[];
  preguntas: string[];
}

export interface PropsPublicarEmpleo {
  barra: Omit<PropsEstructuraPanel, "children" | "actual" | "pantalla">;
  aviso: DatosFormularioEmpleo;
  rubros: { id: number; nombre: string }[];
  provincias: { nombre: string; sigla: string; localidades: { id: number; nombre: string }[] }[];
  listas: { experiencia: Opcion[]; jornada: Opcion[]; regimen: Opcion[]; presencialidad: Opcion[] };
}

/** Beneficios sugeridos del diseño (se guardan como texto; se pueden sumar otros). */
const BENEFICIOS = [
  "Alojamiento",
  "Seguro médico",
  "Viáticos",
  "Capacitación",
  "Transporte a locación",
  "Comida en campamento",
  "Ropa de trabajo",
];
const MAX_PREGUNTAS = 5;
const REMOTO = "remoto";

// Estilos del diseño (baseVals): pills, moneda, ítems de la lista «Antes de continuar», switch.
function pill(sel: boolean): string {
  return (
    "min-height: 44px; padding: 0 16px; border-radius: 999px; font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; border: 1px solid " +
    (sel ? "var(--vm-deep-teal)" : "var(--vm-line-accent)") +
    "; background: " +
    (sel ? "var(--vm-deep-teal)" : "var(--vm-on-dark)") +
    "; color: " +
    (sel ? "var(--vm-on-dark)" : "var(--vm-ink)") +
    ";"
  );
}
function moneda(sel: boolean): string {
  return (
    "height: 38px; padding: 0 14px; border: 0; border-radius: 7px; font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; background: " +
    (sel ? "var(--vm-deep-teal)" : "transparent") +
    "; color: " +
    (sel ? "var(--vm-on-dark)" : "var(--vm-ink)") +
    ";"
  );
}
function itemLista(ok: boolean) {
  return {
    mark: ok ? "✓" : "•",
    style:
      "display: flex; align-items: center; gap: 8px; color: " + (ok ? "var(--vm-deep-teal)" : "var(--vm-slate)") + ";",
    dot:
      "width: 20px; height: 20px; border-radius: 50%; font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; " +
      (ok
        ? "background: var(--vm-mint); color: var(--vm-deep-teal);"
        : "background: var(--vm-mist); color: var(--vm-slate);"),
  };
}

const SECCION: CSSProperties = {
  background: "var(--vm-on-dark)",
  border: "1px solid var(--vm-on-dark-muted)",
  borderRadius: "12px",
  padding: "24px 28px",
  display: "flex",
  flexDirection: "column",
  gap: "18px",
};
const H2: CSSProperties = { fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px" };
const ETIQUETA: CSSProperties = { display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", fontWeight: "600" };
const CAMPO: CSSProperties = {
  height: "48px",
  padding: "0 14px",
  border: "1px solid var(--vm-line-accent)",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "16px",
  fontWeight: "400",
};
const SELECT: CSSProperties = { ...CAMPO, padding: "0 10px", background: "var(--vm-on-dark)" };
const AREA: CSSProperties = {
  resize: "vertical",
  padding: "12px 14px",
  border: "1px solid var(--vm-line-accent)",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "16px",
  fontWeight: "400",
  lineHeight: "1.5",
};
const AYUDA: CSSProperties = { fontSize: "13px", fontWeight: "400", color: "var(--vm-slate)" };
const LEYENDA: CSSProperties = { fontSize: "14px", fontWeight: "600", padding: "0", marginBottom: "8px" };
const FIELDSET: CSSProperties = { border: "0", margin: "0", padding: "0" };
const AGREGAR: CSSProperties = {
  minHeight: "40px",
  padding: "0 14px",
  borderRadius: "999px",
  border: "1px dashed var(--vm-line-strong)",
  background: "var(--vm-on-dark)",
  color: "var(--vm-teal)",
  font: "inherit",
  fontSize: "14px",
  fontWeight: "700",
  cursor: "pointer",
};
const CHECK: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minHeight: "44px",
  fontSize: "15px",
  cursor: "pointer",
};
const CASILLA: CSSProperties = { width: "20px", height: "20px", margin: "0", accentColor: "var(--vm-deep-teal)" };

const Req = () => (
  <>
    {" "}
    <span aria-hidden="true" style={{ color: "var(--vm-danger)" }}>
      *
    </span>
    <span className="sr"> (obligatorio)</span>
  </>
);

/** Mensaje `.ferr` en línea (puede ir dentro de un <label>). */
function ErrorEnLinea({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;
  return (
    <span id={id} className="ferr" style={{ fontWeight: 600 }}>
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flex: "0 0 auto", marginTop: "1px" }}
      >
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 7v6M12 16.5v.5"></path>
      </svg>
      <span>{mensaje}</span>
    </span>
  );
}

/** Grupo de opciones con el patrón ARIA radio (una parada de tabulación, flechas). */
function Pills({
  opciones,
  valor,
  onCambio,
  etiquetadoPor,
  invalido,
  descritoPor,
}: {
  opciones: Opcion[];
  valor: string;
  onCambio: (v: string) => void;
  etiquetadoPor?: string;
  invalido?: boolean;
  descritoPor?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const actual = opciones.findIndex((o) => o.clave === valor);
  const teclas = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = opciones.length;
    const destino =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % n
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (destino < 0) return;
    e.preventDefault();
    onCambio(opciones[destino]!.clave);
    refs.current[destino]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-labelledby={etiquetadoPor}
      aria-invalid={invalido || undefined}
      aria-describedby={descritoPor}
      style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
    >
      {" "}
      {opciones.map((o, i) => {
        const sel = o.clave === valor;
        return (
          <Fragment key={o.clave}>
            <button
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={sel}
              tabIndex={sel || (actual < 0 && i === 0) ? 0 : -1}
              onClick={() => onCambio(o.clave)}
              onKeyDown={(e) => teclas(e, i)}
              style={css(pill(sel))}
            >
              {o.etiqueta}
            </button>
          </Fragment>
        );
      })}{" "}
    </div>
  );
}

const textoPlano = (html: string) =>
  html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function VistaPublicarEmpleo(p: PropsPublicarEmpleo) {
  const a = p.aviso;
  const [estado, accion, enviando] = useActionState<EstadoPaso, FormData>(guardarDatos, {});
  const errores = estado.errores ?? {};
  const alerta = useRef<HTMLDivElement>(null);

  const [titulo, setTitulo] = useState(a.titulo);
  const [categoriaId, setCategoriaId] = useState(a.categoriaId ? String(a.categoriaId) : "");
  const [vacantes, setVacantes] = useState(a.vacantes || "1");
  const [experiencia, setExperiencia] = useState(a.experiencia);
  const [localidadId, setLocalidadId] = useState(a.localidadId ? String(a.localidadId) : "");
  const [jornada, setJornada] = useState(a.jornada);
  const [presencialidad, setPresencialidad] = useState(a.presencialidad);
  const [regimen, setRegimen] = useState(a.regimen);
  const [cur, setCur] = useState<"ARS" | "USD">(a.moneda);
  const [desde, setDesde] = useState(a.desde);
  const [hasta, setHasta] = useState(a.hasta);
  const [oculto, setOculto] = useState(a.oculto);
  const [descripcion, setDescripcion] = useState(a.descripcionHtml);
  const [tareas, setTareas] = useState(a.tareas);
  const [requisitos, setRequisitos] = useState(a.requisitos);
  const [beneficios, setBeneficios] = useState<string[]>(a.beneficios);
  const [nuevoBeneficio, setNuevoBeneficio] = useState<string | null>(null);
  const [conf, setConf] = useState(a.confidencial);
  const [canal, setCanal] = useState<"email" | "web">(a.redireccionUrl !== null ? "web" : "email");
  const [url, setUrl] = useState(a.redireccionUrl ?? "");
  const [preguntas, setPreguntas] = useState<string[]>(a.preguntas);
  const [email, setEmail] = useState(a.contactoEmail);
  const [telefono, setTelefono] = useState(a.contactoTelefono);
  const [pedirCv, setPedirCv] = useState(a.pedirCv);
  const preguntasRef = useRef<(HTMLInputElement | null)[]>([]);
  const enfocarPregunta = useRef<number | null>(null);

  // Con errores, el foco va al resumen (role=alert) para que se anuncie y se pueda recorrer.
  useEffect(() => {
    if (estado.mensaje || estado.errores) alerta.current?.focus();
  }, [estado]);
  useEffect(() => {
    if (enfocarPregunta.current !== null) {
      preguntasRef.current[enfocarPregunta.current]?.focus();
      enfocarPregunta.current = null;
    }
  }, [preguntas.length]);

  const remoto = presencialidad === REMOTO;
  const etiqueta = (lista: Opcion[], clave: string) => lista.find((o) => o.clave === clave)?.etiqueta ?? "";
  const rubro = p.rubros.find((r) => String(r.id) === categoriaId);
  const localidad = (() => {
    for (const pr of p.provincias) {
      const l = pr.localidades.find((x) => String(x.id) === localidadId);
      if (l) return `${l.nombre} (${pr.sigla})`;
    }
    return "";
  })();

  const err = (campo: string) =>
    errores[campo]
      ? { "aria-invalid": true as const, "aria-describedby": `err-${campo.replace(".", "-")}` }
      : {};
  const msgDe = (campo: string) => errores[campo];
  const idErr = (campo: string) => `err-${campo.replace(".", "-")}`;

  // Vista previa y lista «Antes de continuar» (mismas reglas que el diseño).
  const hasTitle = titulo.trim().length >= 5;
  const simbolo = cur === "USD" ? "U$S" : "$";
  const sinSalario = oculto || !desde;
  const salaryText = sinSalario ? "Salario a convenir" : `${simbolo} ${desde}${hasta ? " a " + hasta : ""}`;
  const regimenEtq = etiqueta(p.listas.regimen, regimen);
  const jornadaTexto = [etiqueta(p.listas.jornada, jornada), etiqueta(p.listas.presencialidad, presencialidad)]
    .concat(regimen && regimen !== "otro" ? [regimenEtq] : [])
    .filter(Boolean)
    .join(" · ");
  const empresa = conf ? `Empresa confidencial${rubro ? " · " + rubro.nombre : ""}` : a.nombre;
  const nota = conf ? "Tu nombre y tu logo no se muestran en el aviso." : "Se muestra con tu nombre y tu logo.";
  const iniciales =
    a.nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "VM";
  const lugarOk = (remoto || !!localidadId) && !!jornada && !!presencialidad;
  const descOk = textoPlano(descripcion).length >= 40 && requisitos.trim().length > 0;
  const checklist = [
    { ...itemLista(hasTitle), label: "Título del puesto" },
    { ...itemLista(lugarOk), label: "Lugar y jornada" },
    { ...itemLista(descOk), label: "Descripción y requisitos" },
    { ...itemLista(!oculto && !!desde), label: "Salario (recomendado)" },
  ];

  const sugeridos = [...BENEFICIOS, ...beneficios.filter((b) => !BENEFICIOS.includes(b))];
  const alternarBeneficio = (b: string) =>
    setBeneficios((xs) => (xs.includes(b) ? xs.filter((x) => x !== b) : [...xs, b]));
  const confirmarBeneficio = () => {
    const b = (nuevoBeneficio ?? "").trim().slice(0, 200);
    if (b && !beneficios.includes(b)) setBeneficios((xs) => [...xs, b]);
    setNuevoBeneficio(null);
  };

  const cantErrores = Object.keys(errores).length;
  const volver = a.borrador ? `/cuenta/publicar?aviso=${a.id}` : "/cuenta/avisos";
  const pasoUno = `/cuenta/publicar?aviso=${a.id}`;

  let aviso: ReactNode = null;
  if (estado.mensaje || cantErrores > 0) {
    const tituloAlerta = estado.mensaje
      ? "No pudimos guardar los cambios"
      : estado.guardado
        ? "Guardamos el borrador, pero faltan datos"
        : "Revisá los datos marcados";
    const texto =
      estado.mensaje ??
      (cantErrores === 1
        ? "Hay 1 campo para corregir antes de continuar."
        : `Hay ${cantErrores} campos para corregir antes de continuar.`);
    aviso = (
      <div
        ref={alerta}
        role="alert"
        tabIndex={-1}
        style={{
          flex: "1 1 100%",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "12px 16px",
          padding: "14px 16px",
          borderRadius: "12px",
          border: "1px solid var(--vm-danger-border)",
          background: "var(--vm-danger-soft)",
        }}
      >
        {" "}
        <span style={{ color: "var(--vm-danger)", display: "inline-flex" }}>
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
        <div style={{ flex: "1 1 280px", minWidth: "0" }}>
          <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--vm-ink)" }}>{tituloAlerta}</p>
          <p style={{ fontSize: "14px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "2px" }}>{texto}</p>
        </div>{" "}
        {estado.mensaje && (
          <button
            type="submit"
            form="form-empleo"
            className="btn-g"
            style={{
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
              height: "44px",
            }}
          >
            Reintentar
          </button>
        )}{" "}
      </div>
    );
  }

  return (
    <EstructuraPanel
      {...p.barra}
      pantalla="p-publicar-empleo"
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
          {a.borrador ? (
            <Link href={pasoUno} style={{ color: "var(--vm-teal)" }}>
              Publicar un aviso
            </Link>
          ) : (
            <Link href="/cuenta/avisos" style={{ color: "var(--vm-teal)" }}>
              Mis avisos
            </Link>
          )}
          <span aria-hidden="true">›</span>
          <span aria-current="page">Empleo</span>{" "}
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
          {a.borrador ? "Cargá el empleo" : "Editá el empleo"}
        </h1>{" "}
        <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "4px" }}>
          Los campos con{" "}
          <span aria-hidden="true" style={{ color: "var(--vm-danger)", fontWeight: "700" }}>
            *
          </span>
          <span className="sr">asterisco</span> son obligatorios. A la derecha ves cómo va a quedar el aviso.
        </p>{" "}
      </div>{" "}
      {a.borrador && (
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
              color: "var(--vm-deep-teal)",
            }}
          >
            <Link href={pasoUno} style={{ color: "var(--vm-deep-teal)", textDecoration: "none" }}>
              ✓ Categoría: Empleos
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
        </ol>
      )}{" "}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "24px" }}>
        {" "}
        {aviso}{" "}
        <form
          id="form-empleo"
          action={accion}
          noValidate
          aria-busy={enviando || undefined}
          style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "20px" }}
        >
          <input type="hidden" name="aviso" value={a.id} />
          <input type="hidden" name="experiencia" value={experiencia} />
          <input type="hidden" name="presencialidad" value={presencialidad} />
          <input type="hidden" name="regimen" value={regimen} />
          <input type="hidden" name="precioMoneda" value={cur} />
          <input type="hidden" name="descripcionHtml" value={descripcion} />
          <input type="hidden" name="canal" value={canal} />
          {canal === "email" && <input type="hidden" name="recibirEmail" value="on" />}
          {beneficios.map((b) => (
            <input key={b} type="hidden" name="beneficios" value={b} />
          ))}{" "}
          {/* 1. EL PUESTO */}{" "}
          <section className="fsec" aria-labelledby="s1" style={SECCION}>
            {" "}
            <h2 id="s1" style={H2}>
              <span className="num" style={{ color: "var(--vm-teal)" }}>
                1.
              </span>{" "}
              El puesto
            </h2>{" "}
            <label style={ETIQUETA}>
              {" "}
              <span>
                Título del puesto
                <Req />
              </span>{" "}
              <input
                type="text"
                name="titulo"
                required
                maxLength={80}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ej.: Soldador calificado para montaje de cañerías"
                style={CAMPO}
                {...err("titulo")}
              />{" "}
              <ErrorEnLinea id={idErr("titulo")} mensaje={msgDe("titulo")} />
              <span
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "12px",
                  fontSize: "13px",
                  fontWeight: "400",
                  color: "var(--vm-slate)",
                }}
                className="vm-sb"
              >
                <span>Usá el nombre del puesto, sin «Urgente» ni «Se busca».</span>
                <span className="num">{titulo.length}/80</span>
              </span>{" "}
            </label>{" "}
            <div className="g2" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" }}>
              {" "}
              <label style={ETIQUETA}>
                {" "}
                <span>
                  Sector
                  <Req />
                </span>{" "}
                <select
                  name="categoriaId"
                  required
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  style={SELECT}
                  {...err("categoriaId")}
                >
                  <option value="" disabled>
                    Elegí el sector
                  </option>
                  {p.rubros.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nombre}
                    </option>
                  ))}
                </select>{" "}
                <ErrorEnLinea id={idErr("categoriaId")} mensaje={msgDe("categoriaId")} />
              </label>{" "}
              <label style={ETIQUETA}>
                {" "}
                <span>Vacantes</span>{" "}
                <input
                  type="number"
                  name="vacantes"
                  min={1}
                  max={99}
                  value={vacantes}
                  onChange={(e) => setVacantes(e.target.value)}
                  style={CAMPO}
                  {...err("atributos.vacantes")}
                />{" "}
                <ErrorEnLinea id={idErr("atributos.vacantes")} mensaje={msgDe("atributos.vacantes")} />
              </label>{" "}
            </div>{" "}
            <fieldset style={FIELDSET}>
              {" "}
              <legend id="lg-experiencia" style={LEYENDA}>
                Nivel de experiencia
                <Req />
              </legend>{" "}
              <Pills
                opciones={p.listas.experiencia}
                valor={experiencia}
                onCambio={setExperiencia}
                etiquetadoPor="lg-experiencia"
                invalido={!!msgDe("atributos.experiencia")}
                descritoPor={msgDe("atributos.experiencia") ? idErr("atributos.experiencia") : undefined}
              />{" "}
              <ErrorEnLinea id={idErr("atributos.experiencia")} mensaje={msgDe("atributos.experiencia")} />
            </fieldset>{" "}
          </section>{" "}
          {/* 2. LUGAR Y JORNADA */}{" "}
          <section className="fsec" aria-labelledby="s2" style={SECCION}>
            {" "}
            <h2 id="s2" style={H2}>
              <span className="num" style={{ color: "var(--vm-teal)" }}>
                2.
              </span>{" "}
              Lugar y jornada
            </h2>{" "}
            <div className="g2" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" }}>
              {" "}
              <label style={ETIQUETA}>
                {" "}
                <span>
                  Localidad
                  {!remoto && <Req />}
                </span>{" "}
                <select
                  name="localidadId"
                  required={!remoto}
                  disabled={remoto}
                  value={remoto ? "" : localidadId}
                  onChange={(e) => setLocalidadId(e.target.value)}
                  style={SELECT}
                  aria-describedby={remoto ? "ayuda-remoto" : msgDe("localidadId") ? idErr("localidadId") : undefined}
                  aria-invalid={msgDe("localidadId") ? true : undefined}
                >
                  <option value="" disabled={!remoto}>
                    {remoto ? "No hace falta: es remoto" : "Elegí la localidad"}
                  </option>
                  {p.provincias.map((pr) => (
                    <optgroup key={pr.sigla} label={pr.nombre}>
                      {pr.localidades.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.nombre} ({pr.sigla})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>{" "}
                {remoto && (
                  <span id="ayuda-remoto" style={AYUDA}>
                    Un puesto remoto no necesita localidad.
                  </span>
                )}
                <ErrorEnLinea id={idErr("localidadId")} mensaje={msgDe("localidadId")} />
              </label>{" "}
              <label style={ETIQUETA}>
                {" "}
                <span>
                  Carga laboral
                  <Req />
                </span>{" "}
                <select
                  name="jornada"
                  required
                  value={jornada}
                  onChange={(e) => setJornada(e.target.value)}
                  style={SELECT}
                  {...err("atributos.jornada")}
                >
                  <option value="" disabled>
                    Elegí la carga laboral
                  </option>
                  {p.listas.jornada.map((o) => (
                    <option key={o.clave} value={o.clave}>
                      {o.etiqueta}
                    </option>
                  ))}
                </select>{" "}
                <ErrorEnLinea id={idErr("atributos.jornada")} mensaje={msgDe("atributos.jornada")} />
              </label>{" "}
            </div>{" "}
            <fieldset style={FIELDSET}>
              {" "}
              <legend id="lg-presencialidad" style={LEYENDA}>
                Presencialidad
                <Req />
              </legend>{" "}
              <Pills
                opciones={p.listas.presencialidad}
                valor={presencialidad}
                onCambio={setPresencialidad}
                etiquetadoPor="lg-presencialidad"
                invalido={!!msgDe("atributos.presencialidad")}
                descritoPor={msgDe("atributos.presencialidad") ? idErr("atributos.presencialidad") : undefined}
              />{" "}
              <ErrorEnLinea id={idErr("atributos.presencialidad")} mensaje={msgDe("atributos.presencialidad")} />
            </fieldset>{" "}
            <fieldset style={FIELDSET}>
              {" "}
              <legend id="lg-regimen" style={LEYENDA}>
                Diagrama de trabajo
              </legend>{" "}
              <Pills
                opciones={p.listas.regimen}
                valor={regimen}
                onCambio={(v) => setRegimen((r) => (r === v ? "" : v))}
                etiquetadoPor="lg-regimen"
                descritoPor="ayuda-regimen"
              />{" "}
              <p id="ayuda-regimen" style={{ fontSize: "13px", color: "var(--vm-slate)", marginTop: "8px" }}>
                Días de trabajo por días de descanso. Es lo primero que miran quienes trabajan en yacimiento.
              </p>{" "}
            </fieldset>{" "}
          </section>{" "}
          {/* 3. SALARIO */}{" "}
          <section className="fsec" aria-labelledby="s3" style={{ ...SECCION, gap: "16px" }}>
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
              <h2 id="s3" style={H2}>
                <span className="num" style={{ color: "var(--vm-teal)" }}>
                  3.
                </span>{" "}
                Salario{" "}
                <span
                  style={{
                    fontFamily: "'Public Sans', sans-serif",
                    fontSize: "14px",
                    fontWeight: "500",
                    color: "var(--vm-slate)",
                  }}
                >
                  (opcional)
                </span>
              </h2>{" "}
            </div>{" "}
            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "flex-start",
                padding: "12px 14px",
                borderRadius: "10px",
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
                style={{ flex: "0 0 auto", marginTop: "1px" }}
              >
                <circle cx="12" cy="12" r="9"></circle>
                <path d="M12 8h.01M11 12h1v5h1"></path>
              </svg>{" "}
              <span>Mostrar el salario ayuda a que se postulen personas con expectativas acordes al puesto.</span>{" "}
            </div>{" "}
            <div
              role="radiogroup"
              aria-label="Moneda"
              style={{
                display: "inline-flex",
                alignSelf: "flex-start",
                padding: "4px",
                borderRadius: "10px",
                background: "var(--vm-mist)",
              }}
            >
              {" "}
              {(["ARS", "USD"] as const).map((c) => (
                <Fragment key={c}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={cur === c}
                    tabIndex={cur === c ? 0 : -1}
                    onClick={() => setCur(c)}
                    onKeyDown={(e) => {
                      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
                        e.preventDefault();
                        const otro = c === "ARS" ? "USD" : "ARS";
                        setCur(otro);
                        (e.currentTarget.parentElement?.querySelector(`[data-moneda="${otro}"]`) as HTMLElement | null)?.focus();
                      }
                    }}
                    data-moneda={c}
                    style={css(moneda(cur === c))}
                  >
                    {c === "ARS" ? "Pesos ($)" : "Dólares (U$S)"}
                  </button>
                </Fragment>
              ))}{" "}
            </div>{" "}
            <div className="g2" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" }}>
              {" "}
              <label style={ETIQUETA}>
                Desde (mensual, bruto){" "}
                <input
                  type="text"
                  name="precioDesde"
                  inputMode="numeric"
                  value={desde}
                  onChange={(e) => setDesde(e.target.value)}
                  disabled={oculto}
                  placeholder="2.800"
                  style={CAMPO}
                  {...err("precioDesde")}
                />{" "}
                <ErrorEnLinea id={idErr("precioDesde")} mensaje={msgDe("precioDesde")} />
              </label>{" "}
              <label style={ETIQUETA}>
                Hasta{" "}
                <input
                  type="text"
                  name="precioHasta"
                  inputMode="numeric"
                  value={hasta}
                  onChange={(e) => setHasta(e.target.value)}
                  disabled={oculto}
                  placeholder="3.400"
                  style={CAMPO}
                  {...err("precioHasta")}
                />{" "}
                <ErrorEnLinea id={idErr("precioHasta")} mensaje={msgDe("precioHasta")} />
              </label>{" "}
            </div>{" "}
            {oculto && (
              <>
                <input type="hidden" name="precioDesde" value={desde} />
                <input type="hidden" name="precioHasta" value={hasta} />
              </>
            )}
            <label style={CHECK}>
              {" "}
              <input
                type="checkbox"
                name="precioOculto"
                checked={oculto}
                onChange={() => setOculto((x) => !x)}
                style={CASILLA}
              />{" "}
              No mostrar salario («A convenir»){" "}
            </label>{" "}
          </section>{" "}
          {/* 4. DESCRIPCIÓN */}{" "}
          <section className="fsec" aria-labelledby="s4" style={SECCION}>
            {" "}
            <h2 id="s4" style={H2}>
              <span className="num" style={{ color: "var(--vm-teal)" }}>
                4.
              </span>{" "}
              Descripción
            </h2>{" "}
            <div style={ETIQUETA}>
              {" "}
              <span id="lbl-descripcion">
                Sobre el puesto
                <Req />
              </span>{" "}
              <EditorDescripcion
                id="descripcion"
                etiquetaId="lbl-descripcion"
                valorInicial={a.descripcionHtml}
                placeholder="Contá en pocas líneas qué equipo se suma, dónde trabaja y para qué cliente u operación."
                invalido={!!msgDe("descripcionHtml")}
                descritoPor={msgDe("descripcionHtml") ? idErr("descripcionHtml") : undefined}
                onCambio={setDescripcion}
              />{" "}
              <ErrorEnLinea id={idErr("descripcionHtml")} mensaje={msgDe("descripcionHtml")} />
            </div>{" "}
            <label style={ETIQUETA}>
              {" "}
              <span>Qué va a hacer</span>{" "}
              <textarea
                name="tareas"
                rows={4}
                value={tareas}
                onChange={(e) => setTareas(e.target.value)}
                placeholder="Una tarea por línea"
                style={AREA}
                aria-describedby={msgDe("atributos.tareas") ? `${idErr("atributos.tareas")} ayuda-tareas` : "ayuda-tareas"}
                aria-invalid={msgDe("atributos.tareas") ? true : undefined}
              />{" "}
              <ErrorEnLinea id={idErr("atributos.tareas")} mensaje={msgDe("atributos.tareas")} />
              <span id="ayuda-tareas" style={AYUDA}>
                Una tarea por línea. En el aviso se muestran como lista.
              </span>{" "}
            </label>{" "}
            <label style={ETIQUETA}>
              {" "}
              <span>
                Qué buscamos
                <Req />
              </span>{" "}
              <textarea
                name="requisitos"
                rows={4}
                required
                value={requisitos}
                onChange={(e) => setRequisitos(e.target.value)}
                placeholder="Un requisito por línea"
                style={AREA}
                aria-describedby={
                  msgDe("atributos.requisitos") ? `${idErr("atributos.requisitos")} ayuda-requisitos` : "ayuda-requisitos"
                }
                aria-invalid={msgDe("atributos.requisitos") ? true : undefined}
              />{" "}
              <ErrorEnLinea id={idErr("atributos.requisitos")} mensaje={msgDe("atributos.requisitos")} />
              <span id="ayuda-requisitos" style={AYUDA}>
                Un requisito por línea.
              </span>{" "}
            </label>{" "}
            <fieldset style={FIELDSET}>
              {" "}
              <legend style={LEYENDA}>Beneficios</legend>{" "}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {" "}
                {sugeridos.map((b) => {
                  const sel = beneficios.includes(b);
                  return (
                    <Fragment key={b}>
                      <button
                        type="button"
                        aria-pressed={sel}
                        onClick={() => alternarBeneficio(b)}
                        style={css(pill(sel).replace("min-height: 44px", "min-height: 40px"))}
                      >
                        {(sel ? "✓ " : "") + b}
                      </button>
                    </Fragment>
                  );
                })}{" "}
                {nuevoBeneficio === null ? (
                  <button type="button" onClick={() => setNuevoBeneficio("")} style={AGREGAR}>
                    + Agregar otro
                  </button>
                ) : (
                  <input
                    type="text"
                    autoFocus
                    aria-label="Otro beneficio (Enter para agregar)"
                    maxLength={200}
                    value={nuevoBeneficio}
                    onChange={(e) => setNuevoBeneficio(e.target.value)}
                    onBlur={confirmarBeneficio}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        confirmarBeneficio();
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        setNuevoBeneficio(null);
                      }
                    }}
                    style={{ ...AGREGAR, borderStyle: "solid", fontWeight: "400", color: "var(--vm-ink)", cursor: "text" }}
                  />
                )}{" "}
              </div>{" "}
              <ErrorEnLinea id={idErr("atributos.beneficios")} mensaje={msgDe("atributos.beneficios")} />
            </fieldset>{" "}
          </section>{" "}
          {/* 5. EMPRESA */}{" "}
          <section className="fsec" aria-labelledby="s5" style={{ ...SECCION, gap: "14px" }}>
            {" "}
            <h2 id="s5" style={H2}>
              <span className="num" style={{ color: "var(--vm-teal)" }}>
                5.
              </span>{" "}
              Empresa
            </h2>{" "}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                padding: "14px 16px",
                borderRadius: "12px",
                border: "1px solid var(--vm-on-dark-muted)",
              }}
            >
              {" "}
              <Logo conf={conf} iniciales={iniciales} />{" "}
              <div style={{ flex: "1", minWidth: "0" }}>
                <p style={{ fontSize: "16px", fontWeight: "700" }}>{empresa}</p>
                <p style={{ fontSize: "13px", color: "var(--vm-slate)" }}>{nota}</p>
              </div>{" "}
            </div>{" "}
            {conf && <input type="hidden" name="ocultarAnunciante" value="on" />}
            <button
              type="button"
              role="switch"
              aria-checked={conf}
              onClick={() => setConf((x) => !x)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                minHeight: "56px",
                padding: "0",
                border: "0",
                background: "none",
                font: "inherit",
                color: "var(--vm-ink)",
                textAlign: "left",
                cursor: "pointer",
              }}
              className="vm-sb"
            >
              {" "}
              <span>
                <strong style={{ display: "block", fontSize: "15px" }}>Publicar como empresa confidencial</strong>
                <span style={{ display: "block", fontSize: "13px", color: "var(--vm-slate)", marginTop: "2px" }}>
                  Ocultamos el nombre y el logo. Los candidatos ven solo el rubro.
                </span>
              </span>{" "}
              <span
                aria-hidden="true"
                style={css(
                  "flex: 0 0 52px; width: 52px; height: 30px; border-radius: 999px; position: relative; background: " +
                    (conf ? "var(--vm-deep-teal)" : "var(--vm-line-accent)") +
                    ";",
                )}
              >
                <span
                  style={css(
                    "position: absolute; top: 3px; left: " +
                      (conf ? "25px" : "3px") +
                      "; width: 24px; height: 24px; border-radius: 50%; background: var(--vm-on-dark); box-shadow: 0 1px 3px rgba(0,0,0,.25);",
                  )}
                ></span>
              </span>{" "}
            </button>{" "}
          </section>{" "}
          {/* 6. POSTULACIONES */}{" "}
          <section className="fsec" aria-labelledby="s6" style={{ ...SECCION, gap: "16px" }}>
            {" "}
            <h2 id="s6" style={H2}>
              <span className="num" style={{ color: "var(--vm-teal)" }}>
                6.
              </span>{" "}
              Postulaciones
            </h2>{" "}
            <div
              style={{
                display: "flex",
                gap: "12px",
                alignItems: "flex-start",
                padding: "14px 16px",
                borderRadius: "10px",
                background: "var(--vm-mint)",
                color: "var(--vm-deep-teal)",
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
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ flex: "0 0 auto", marginTop: "1px" }}
              >
                <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"></path>
                <path d="M14 3v6h6"></path>
              </svg>{" "}
              {canal === "email" ? (
                <span>
                  Los candidatos se postulan desde el aviso con nombre, email, teléfono y CV en PDF. Los ves en{" "}
                  <strong>Interesados</strong> y te avisamos por email.
                </span>
              ) : (
                <span>
                  El botón <strong>Postularme</strong> lleva a la página de tu empresa. Las postulaciones las recibís
                  allá.
                </span>
              )}{" "}
            </div>{" "}
            {/* [PROPUESTA] Canal de postulación (DA-25): email o web de la empresa (excluyentes). */}
            <fieldset style={FIELDSET}>
              <legend id="lg-canal" style={LEYENDA}>
                Cómo recibís las postulaciones
                <Req />
              </legend>
              <Pills
                opciones={[
                  { clave: "email", etiqueta: "Por email" },
                  { clave: "web", etiqueta: "En la web de mi empresa" },
                ]}
                valor={canal}
                onCambio={(v) => setCanal(v as "email" | "web")}
                etiquetadoPor="lg-canal"
                invalido={!!msgDe("recibirEmail")}
                descritoPor={msgDe("recibirEmail") ? idErr("recibirEmail") : undefined}
              />
              <ErrorEnLinea id={idErr("recibirEmail")} mensaje={msgDe("recibirEmail")} />
              <label style={{ ...CHECK, cursor: "not-allowed", color: "var(--vm-slate)", marginTop: "8px" }}>
                <input
                  type="checkbox"
                  disabled
                  checked={false}
                  readOnly
                  aria-describedby="ayuda-whatsapp"
                  style={CASILLA}
                />
                También por WhatsApp
              </label>
              <p id="ayuda-whatsapp" style={AYUDA}>
                WhatsApp es para avisos Destacado y Premium. Se habilita cuando estén disponibles los pagos.
              </p>
            </fieldset>
            {canal === "web" ? (
              <label style={ETIQUETA}>
                <span>
                  Dirección de la página para postularse
                  <Req />
                </span>
                <input
                  type="url"
                  name="redireccionUrl"
                  inputMode="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://tuempresa.com.ar/empleos"
                  style={CAMPO}
                  {...err("redireccionUrl")}
                />
                <ErrorEnLinea id={idErr("redireccionUrl")} mensaje={msgDe("redireccionUrl")} />
              </label>
            ) : (
              <>
                <fieldset style={FIELDSET}>
                  {" "}
                  <legend style={{ ...LEYENDA, marginBottom: "4px" }}>
                    Preguntas para filtrar{" "}
                    <span style={{ fontWeight: "400", color: "var(--vm-slate)" }}>(opcional, hasta {MAX_PREGUNTAS})</span>
                  </legend>{" "}
                  <p style={{ fontSize: "13px", color: "var(--vm-slate)", marginBottom: "10px" }}>
                    Se responden con Sí o No al postularse. Te ayudan a ordenar a los candidatos.
                  </p>{" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {" "}
                    {preguntas.map((q, i) => (
                      <Fragment key={i}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          {" "}
                          <input
                            ref={(el) => {
                              preguntasRef.current[i] = el;
                            }}
                            type="text"
                            name="preguntas"
                            aria-label={`Pregunta ${i + 1}`}
                            maxLength={200}
                            value={q}
                            onChange={(e) =>
                              setPreguntas((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))
                            }
                            placeholder="Ej.: ¿Tenés carnet de conducir B1?"
                            style={{
                              flex: "1",
                              minWidth: "0",
                              height: "46px",
                              padding: "0 14px",
                              border: "1px solid var(--vm-line-accent)",
                              borderRadius: "8px",
                              font: "inherit",
                              fontSize: "15px",
                            }}
                            {...err("preguntas")}
                          />{" "}
                          <button
                            type="button"
                            onClick={() => setPreguntas((xs) => xs.filter((_, j) => j !== i))}
                            aria-label={`Quitar la pregunta ${i + 1}`}
                            style={{
                              flex: "0 0 44px",
                              height: "44px",
                              borderRadius: "8px",
                              border: "1px solid var(--vm-on-dark-muted)",
                              background: "var(--vm-on-dark)",
                              color: "var(--vm-slate)",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              aria-hidden="true"
                            >
                              <path d="M6 6l12 12M18 6L6 18"></path>
                            </svg>
                          </button>{" "}
                        </div>
                      </Fragment>
                    ))}{" "}
                    <ErrorEnLinea id={idErr("preguntas")} mensaje={msgDe("preguntas")} />
                    {preguntas.length < MAX_PREGUNTAS && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            enfocarPregunta.current = preguntas.length;
                            setPreguntas((xs) => [...xs, ""]);
                          }}
                          style={{
                            alignSelf: "flex-start",
                            minHeight: "44px",
                            padding: "0 14px",
                            borderRadius: "8px",
                            border: "1px dashed var(--vm-line-strong)",
                            background: "var(--vm-on-dark)",
                            color: "var(--vm-teal)",
                            font: "inherit",
                            fontSize: "14px",
                            fontWeight: "700",
                            cursor: "pointer",
                          }}
                        >
                          + Agregar pregunta
                        </button>
                      </>
                    )}{" "}
                  </div>{" "}
                </fieldset>{" "}
                <label style={CHECK}>
                  <input
                    type="checkbox"
                    name="pedirCv"
                    checked={pedirCv}
                    onChange={() => setPedirCv((x) => !x)}
                    style={CASILLA}
                  />
                  Pedir el CV en PDF al postularse
                </label>
              </>
            )}
            <label style={ETIQUETA}>
              <span>
                {canal === "email" ? "Avisarme de cada postulación a" : "Email de contacto"}
                <Req />
              </span>{" "}
              <input
                type="email"
                name="contactoEmail"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={CAMPO}
                aria-invalid={msgDe("contactoEmail") ? true : undefined}
                aria-describedby={`${msgDe("contactoEmail") ? idErr("contactoEmail") + " " : ""}ayuda-contacto`}
              />{" "}
              <ErrorEnLinea id={idErr("contactoEmail")} mensaje={msgDe("contactoEmail")} />
            </label>{" "}
            <label style={ETIQUETA}>
              <span>
                Teléfono <span style={{ fontWeight: "400", color: "var(--vm-slate)" }}>(opcional)</span>
              </span>
              <input
                type="tel"
                name="contactoTelefono"
                autoComplete="tel"
                inputMode="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="299 412 3456"
                style={CAMPO}
                aria-invalid={msgDe("contactoTelefono") ? true : undefined}
                aria-describedby={`${msgDe("contactoTelefono") ? idErr("contactoTelefono") + " " : ""}ayuda-contacto`}
              />
              <ErrorEnLinea id={idErr("contactoTelefono")} mensaje={msgDe("contactoTelefono")} />
            </label>
            <p id="ayuda-contacto" style={AYUDA}>
              Tu email y tu teléfono no se publican: los usamos para avisarte y por si necesitamos contactarte.
            </p>
          </section>{" "}
        </form>{" "}
        {/* VISTA PREVIA */}{" "}
        <aside
          className="pvw vm-sticky"
          aria-label="Vista previa del aviso"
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
          <p
            style={{
              fontSize: "13px",
              fontWeight: "700",
              letterSpacing: ".05em",
              textTransform: "uppercase",
              color: "var(--vm-slate)",
            }}
          >
            Así se ve en los resultados
          </p>{" "}
          <article
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              padding: "20px",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              boxShadow: "0 4px 20px rgba(4,47,52,.08)",
            }}
          >
            {" "}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {" "}
              <Logo conf={conf} iniciales={iniciales} />{" "}
              <span style={{ fontSize: "13px", color: "var(--vm-slate)" }}>hoy</span>{" "}
            </div>{" "}
            <p
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "20px",
                lineHeight: "1.25",
                color: hasTitle ? "var(--vm-deep-teal)" : "var(--vm-line-strong)",
              }}
            >
              {hasTitle ? titulo : "Título del puesto"}
            </p>{" "}
            <p style={{ fontSize: "14px", color: "var(--vm-slate)" }}>{empresa}</p>{" "}
            <ul
              style={{
                listStyle: "none",
                margin: "4px 0 0",
                padding: "0",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                fontSize: "14px",
                color: "var(--vm-slate)",
              }}
            >
              {" "}
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-slate)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
                  <circle cx="12" cy="10" r="2.5"></circle>
                </svg>
                {remoto ? "Remoto" : localidad || "Localidad"}
              </li>{" "}
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-slate)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9"></circle>
                  <path d="M12 7v5l3 2"></path>
                </svg>
                {jornadaTexto || "Jornada"}
              </li>{" "}
              <li style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-slate)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 20V14M10 20V9M16 20V4M2 20h20"></path>
                </svg>
                {etiqueta(p.listas.experiencia, experiencia) || "Experiencia"}
              </li>{" "}
            </ul>{" "}
            <div
              style={{
                marginTop: "6px",
                paddingTop: "12px",
                borderTop: "1px solid var(--vm-on-dark-muted)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
              className="vm-sb"
            >
              {" "}
              <span
                className="num"
                style={css(
                  sinSalario
                    ? "font-size: 14px; font-weight: 600; color: var(--vm-slate)"
                    : "font-size: 16px; font-weight: 700; color: var(--vm-ink)",
                )}
              >
                {salaryText}
              </span>{" "}
              <span
                style={{
                  height: "36px",
                  padding: "0 14px",
                  borderRadius: "8px",
                  background: "var(--vm-deep-teal)",
                  color: "var(--vm-on-dark)",
                  fontSize: "14px",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                Postularme
              </span>{" "}
            </div>{" "}
          </article>{" "}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
            }}
          >
            {" "}
            <p style={{ fontSize: "14px", fontWeight: "700" }}>Antes de continuar</p>{" "}
            <ul
              style={{
                listStyle: "none",
                margin: "8px 0 0",
                padding: "0",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                fontSize: "14px",
              }}
            >
              {" "}
              {checklist.map((c) => (
                <Fragment key={c.label}>
                  <li style={css(c.style)}>
                    <span aria-hidden="true" style={css(c.dot)}>
                      {c.mark}
                    </span>
                    {c.label}
                    <span className="sr">{c.mark === "✓" ? ": listo" : ": falta"}</span>
                  </li>
                </Fragment>
              ))}{" "}
            </ul>{" "}
          </div>{" "}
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
        <p
          role="status"
          style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "var(--vm-slate)" }}
        >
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
            <path d="M5 12l4 4 10-10"></path>
          </svg>
          {enviando
            ? "Guardando…"
            : estado.guardado
              ? "Borrador guardado hace un momento"
              : a.borrador
                ? "El borrador se guarda al continuar"
                : "Los cambios se ven en el aviso al guardar"}
        </p>{" "}
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {" "}
          <Link
            href={volver}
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
            form="form-empleo"
            className="btn-y"
            disabled={enviando}
            style={{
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
              border: "0",
              font: "inherit",
              cursor: "pointer",
            }}
          >
            {a.borrador ? "Continuar: tipo de aviso" : "Guardar cambios"}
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
      </div>{" "}
    </EstructuraPanel>
  );
}

function Logo({ conf, iniciales }: { conf: boolean; iniciales: string }) {
  if (conf)
    return (
      <span
        aria-hidden="true"
        style={{
          flex: "0 0 48px",
          height: "48px",
          borderRadius: "12px",
          background: "var(--vm-mist)",
          color: "var(--vm-slate)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="22"
          height="22"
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
    );
  return (
    <span
      aria-hidden="true"
      style={{
        flex: "0 0 48px",
        height: "48px",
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
      {iniciales}
    </span>
  );
}
