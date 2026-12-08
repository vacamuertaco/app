"use client";

import { useState, type CSSProperties } from "react";

/**
 * Buscador del hero de la home (Main.dc.html): pestañas por categoría + texto + localidad.
 * Por ahora solo navega al listado de la categoría con ?q= y ?localidad= (los listados son de la
 * Fase 3). Sin JS, el formulario envía igual a /empleo/ofertas/.
 */

const PESTANAS = [
  { label: "Empleos", ruta: "/empleo/ofertas/", field: "Puesto, empresa o rubro", ph: "Ej.: soldador, chofer, electricista…" },
  { label: "Inmuebles", ruta: "/inmuebles", field: "Tipo de inmueble", ph: "Ej.: departamento, terreno, galpón…" },
  { label: "Vehículos", ruta: "/vehiculos", field: "Marca o modelo", ph: "Ej.: Hilux, Ranger, Sprinter…" },
  { label: "Servicios", ruta: "/servicios", field: "Servicio u oficio", ph: "Ej.: plomero, electricista, catering…" },
] as const;

/** Localidades del selector, en el orden y con los grupos del diseño. El valor es el slug de la base. */
const LOCALIDADES: ReadonlyArray<{ provincia: string; opciones: ReadonlyArray<[string, string]> }> = [
  {
    provincia: "Neuquén",
    opciones: [
      ["anelo", "Añelo (NQ)"],
      ["rincon-de-los-sauces", "Rincón de los Sauces (NQ)"],
      ["san-patricio-del-chanar", "San Patricio del Chañar (NQ)"],
      ["neuquen-capital", "Neuquén Capital (NQ)"],
      ["centenario", "Centenario (NQ)"],
      ["plottier", "Plottier (NQ)"],
      ["senillosa", "Senillosa (NQ)"],
      ["cutral-co", "Cutral Co (NQ)"],
      ["plaza-huincul", "Plaza Huincul (NQ)"],
      ["aguada-san-roque", "Aguada San Roque (NQ)"],
      ["octavio-pico", "Octavio Pico (NQ)"],
      ["buta-ranquil", "Buta Ranquil (NQ)"],
      ["barrancas", "Barrancas (NQ)"],
      ["chos-malal", "Chos Malal (NQ)"],
      ["zapala", "Zapala (NQ)"],
    ],
  },
  {
    provincia: "Río Negro",
    opciones: [
      ["catriel", "Catriel (RN)"],
      ["cinco-saltos", "Cinco Saltos (RN)"],
      ["contralmirante-cordero", "Contralmirante Cordero (RN)"],
      ["barda-del-medio", "Barda del Medio (RN)"],
      ["cipolletti", "Cipolletti (RN)"],
      ["allen", "Allen (RN)"],
      ["general-roca", "General Roca (RN)"],
      ["campo-grande", "Campo Grande (RN)"],
    ],
  },
  {
    provincia: "Mendoza",
    opciones: [
      ["malargue", "Malargüe (MZ)"],
      ["san-rafael", "San Rafael (MZ)"],
    ],
  },
  {
    provincia: "La Pampa",
    opciones: [
      ["25-de-mayo", "25 de Mayo (LP)"],
      ["puelen", "Puelén (LP)"],
    ],
  },
];

function estiloPestana(sel: boolean): CSSProperties {
  return {
    height: "46px",
    padding: "0 22px",
    border: "0",
    borderRadius: "10px 10px 0 0",
    font: "inherit",
    fontSize: "15px",
    fontWeight: sel ? "700" : "600",
    cursor: "pointer",
    background: sel ? "var(--vm-on-dark)" : "rgba(4,47,52,.86)",
    color: sel ? "var(--vm-deep-teal)" : "var(--vm-on-dark)",
  };
}

const sCampo: CSSProperties = {
  display: "flex",
  alignItems: "center",
  height: "56px",
  border: "1px solid var(--vm-on-dark-muted)",
  borderRadius: "8px",
  color: "var(--vm-slate-2)",
};

export function BuscadorInicio() {
  const [tab, setTab] = useState(0);
  const activa = PESTANAS[tab] ?? PESTANAS[0];
  return (
    <>
      <div role="tablist" className="tabs" aria-label="Elegí una categoría" style={{ display: "flex", gap: "4px" }}>
        {" "}
        {PESTANAS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            role="tab"
            aria-selected={i === tab}
            aria-controls="buscador-inicio"
            onClick={() => setTab(i)}
            style={estiloPestana(i === tab)}
          >
            {t.label}
          </button>
        ))}{" "}
      </div>{" "}
      <form
        id="buscador-inicio"
        role="search"
        className="srch"
        action={activa.ruta}
        method="get"
        style={{
          background: "var(--vm-on-dark)",
          borderRadius: "0 12px 12px 12px",
          padding: "12px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          boxShadow: "0 18px 48px rgba(0,0,0,.28)",
        }}
      >
        {" "}
        <label style={{ ...sCampo, flex: "1 1 auto", gap: "12px", padding: "0 16px" }}>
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
          <span className="sr">{activa.field}</span>{" "}
          <input
            type="search"
            name="q"
            maxLength={120}
            placeholder={activa.ph}
            style={{
              flex: "1",
              border: "0",
              outlineOffset: "6px",
              font: "inherit",
              fontSize: "16px",
              color: "var(--vm-ink)",
              background: "transparent",
              minWidth: "0",
            }}
          />{" "}
        </label>{" "}
        <label style={{ ...sCampo, flex: "0 0 280px", gap: "10px", padding: "0 14px" }}>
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
            defaultValue=""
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
            {LOCALIDADES.map((g) => (
              <optgroup key={g.provincia} label={g.provincia}>
                {g.opciones.map(([valor, nombre]) => (
                  <option key={valor} value={valor}>
                    {nombre}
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
            height: "56px",
            padding: "0 32px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            border: "0",
            borderRadius: "8px",
            background: "var(--vm-yellow)",
            color: "var(--vm-ink)",
            font: "inherit",
            fontSize: "16px",
            fontWeight: "700",
            textDecoration: "none",
            cursor: "pointer",
          }}
        >
          Buscar
        </button>{" "}
      </form>
    </>
  );
}
