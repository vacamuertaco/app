import Link from "next/link";
import type { CategoriaAviso } from "@vm/db/catalogo";
import type { TarjetaInicio } from "@/lib/listados/vista";
import type { TarjetaNota } from "@/lib/notas/vista";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";
import { BuscadorInicio } from "./BuscadorInicio";
import { EmpleosInicio, NotasInicio } from "./BloquesInicio";

export interface PropsVistaInicio {
  /** Texto del conteo por categoría («280 avisos activos»; vacío si no se pudo contar). */
  avisos: Record<CategoriaAviso, string>;
  empleos: TarjetaInicio[];
  estaSemana: boolean;
  destacadas: TarjetaNota[];
  ultimas: TarjetaNota[];
}

/** Home (docs/design/vacamuerta-diseno/pantallas/Main.dc.html) con los datos ya resueltos. */
export function VistaInicio({ avisos: textos, empleos: tarjetas, estaSemana, destacadas, ultimas }: PropsVistaInicio) {
  const avisos = (c: CategoriaAviso) => textos[c];
  return (
    <EstructuraSitio pantalla="main">
      {/* 2. HERO + BUSCADOR */}{" "}
      <section
        id="inicio"
        className="hero-bg"
        style={{ color: "var(--vm-on-dark)", padding: "88px 0 88px", position: "relative", overflow: "hidden" }}
      >
        {" "}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0",
            background:
              "linear-gradient(90deg, rgba(4,47,52,.95) 0%, rgba(4,47,52,.88) 40%, rgba(4,47,52,.62) 68%, rgba(4,47,52,.38) 100%)",
          }}
        ></div>{" "}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: "0",
            background:
              "linear-gradient(180deg, rgba(4,47,52,.55) 0%, rgba(4,47,52,0) 28%, rgba(4,47,52,0) 58%, rgba(4,47,52,.92) 100%)",
          }}
        ></div>{" "}
        <div
          style={{ maxWidth: "1268px", margin: "0 auto", padding: "0 24px", position: "relative" }}
          className="vm-w1268"
        >
          {" "}
          <p
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13px",
              fontWeight: "600",
              letterSpacing: ".06em",
              textTransform: "uppercase",
              color: "var(--vm-mint)",
            }}
          >
            {" "}
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"></path>
              <path d="M9 4v14M15 6v14"></path>
            </svg>
            Cuenca neuquina · Patagonia
          </p>{" "}
          <h1
            className="h1 hero-txt"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "56px",
              lineHeight: "1.04",
              letterSpacing: "-0.025em",
              maxWidth: "820px",
              marginTop: "16px",
            }}
          >
            Trabajo, vivienda, vehículos y servicios en Vaca Muerta
          </h1>{" "}
          <p
            className="hero-txt"
            style={{
              fontSize: "19px",
              lineHeight: "1.5",
              color: "rgba(255,255,255,.94)",
              maxWidth: "640px",
              marginTop: "18px",
            }}
          >
            Buscá en las cuatro categorías, desde Neuquén Capital hasta Añelo y toda la cuenca. Publicar es gratis.
          </p>{" "}
          <div style={{ marginTop: "40px", maxWidth: "1000px" }}>
            {" "}
            <BuscadorInicio />{" "}
          </div>{" "}
          <div style={{ marginTop: "20px", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            {" "}
            <span
              className="hero-txt"
              style={{ fontSize: "14px", fontWeight: "600", color: "var(--vm-on-dark)", marginRight: "4px" }}
            >
              Búsquedas frecuentes:
            </span>{" "}
            <Link
              className="chip"
              href={`/empleo/ofertas/?q=${encodeURIComponent("Soldador calificado")}`}
              style={{
                height: "34px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,.24)",
                color: "var(--vm-on-dark)",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Soldador calificado
            </Link>{" "}
            <Link
              className="chip"
              href={`/empleo/ofertas/?q=${encodeURIComponent("Chofer con licencia profesional")}`}
              style={{
                height: "34px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,.24)",
                color: "var(--vm-on-dark)",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Chofer con licencia profesional
            </Link>{" "}
            <Link
              className="chip"
              href={`/empleo/ofertas/?q=${encodeURIComponent("Técnico en HSE")}`}
              style={{
                height: "34px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,.24)",
                color: "var(--vm-on-dark)",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Técnico en HSE
            </Link>{" "}
            <Link
              className="chip"
              href={`/inmuebles?q=${encodeURIComponent("Departamento en Añelo")}`}
              style={{
                height: "34px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,.24)",
                color: "var(--vm-on-dark)",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Departamento en Añelo
            </Link>{" "}
            <Link
              className="chip"
              href={`/vehiculos?q=${encodeURIComponent("Hilux 4x4")}`}
              style={{
                height: "34px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 14px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,.24)",
                color: "var(--vm-on-dark)",
                textDecoration: "none",
                fontSize: "14px",
              }}
            >
              Hilux 4x4
            </Link>{" "}
          </div>{" "}
          <div
            style={{
              marginTop: "48px",
              paddingTop: "28px",
              borderTop: "1px solid rgba(255,255,255,.22)",
              display: "flex",
              flexWrap: "wrap",
              gap: "56px",
            }}
          >
            {" "}
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {" "}
              <span
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: "var(--vm-teal)",
                  color: "var(--vm-mint)",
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
                  aria-hidden="true"
                >
                  <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                  <path d="M8 9h8M8 13h8M8 17h5"></path>
                </svg>
              </span>{" "}
              <div>
                <p
                  className="num"
                  style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "26px", lineHeight: "1" }}
                >
                  4 categorías
                </p>
                <p style={{ fontSize: "14px", color: "rgba(255,255,255,.9)", marginTop: "4px" }}>
                  empleo, inmuebles, vehículos y servicios
                </p>
              </div>{" "}
            </div>{" "}
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {" "}
              <span
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: "var(--vm-teal)",
                  color: "var(--vm-mint)",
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
                  aria-hidden="true"
                >
                  <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"></path>
                  <path d="M8.5 12l2.5 2.5 4.5-5"></path>
                </svg>
              </span>{" "}
              <div>
                <p
                  className="num"
                  style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "26px", lineHeight: "1" }}
                >
                  Una cuenta
                </p>
                <p style={{ fontSize: "14px", color: "rgba(255,255,255,.9)", marginTop: "4px" }}>
                  para empresas y particulares
                </p>
              </div>{" "}
            </div>{" "}
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              {" "}
              <span
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "10px",
                  background: "var(--vm-teal)",
                  color: "var(--vm-mint)",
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
                  aria-hidden="true"
                >
                  <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"></path>
                  <circle cx="12" cy="10" r="2.5"></circle>
                </svg>
              </span>{" "}
              <div>
                <p
                  className="num"
                  style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "26px", lineHeight: "1" }}
                >
                  Toda la cuenca
                </p>
                <p style={{ fontSize: "14px", color: "rgba(255,255,255,.9)", marginTop: "4px" }}>
                  Neuquén, Río Negro, Mendoza y La Pampa
                </p>
              </div>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>{" "}
      {/* 3. EXPLORACIÓN POR VERTICAL */}{" "}
      <section style={{ padding: "72px 0 32px" }}>
        {" "}
        <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "0 24px" }} className="vm-w1268">
          {" "}
          <h2
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              fontSize: "30px",
              letterSpacing: "-0.015em",
            }}
          >
            Explorá por categoría
          </h2>{" "}
          <div
            className="g4"
            style={{
              marginTop: "28px",
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: "20px",
            }}
          >
            {" "}
            <Link
              className="card"
              href="/empleo/ofertas/"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                padding: "24px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                textDecoration: "none",
                color: "var(--vm-ink)",
                boxShadow: "0 4px 20px rgba(4,47,52,.06)",
              }}
            >
              {" "}
              <span
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "12px",
                  background: "var(--vm-mist)",
                  color: "var(--vm-deep-teal)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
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
              </span>{" "}
              <div>
                <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px" }}>Empleos</h3>
                <p style={{ fontSize: "15px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "6px" }}>
                  Petróleo y gas, construcción, logística y campamentos.
                </p>
              </div>{" "}
              <div
                style={{
                  marginTop: "auto",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--vm-on-dark-muted)",
                }}
                className="vm-sb"
              >
                <span className="num" style={{ fontSize: "14px", fontWeight: "600", color: "var(--vm-teal)" }}>
                  {avisos("empleos")}
                </span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-teal)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6"></path>
                </svg>
              </div>{" "}
            </Link>{" "}
            <Link
              className="card"
              href="/inmuebles"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                padding: "24px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                textDecoration: "none",
                color: "var(--vm-ink)",
                boxShadow: "0 4px 20px rgba(4,47,52,.06)",
              }}
            >
              {" "}
              <span
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "12px",
                  background: "var(--vm-mist)",
                  color: "var(--vm-deep-teal)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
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
              </span>{" "}
              <div>
                <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px" }}>Inmuebles</h3>
                <p style={{ fontSize: "15px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "6px" }}>
                  Vivienda, alquiler temporario para cuadrillas, galpones y bases.
                </p>
              </div>{" "}
              <div
                style={{
                  marginTop: "auto",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--vm-on-dark-muted)",
                }}
                className="vm-sb"
              >
                <span className="num" style={{ fontSize: "14px", fontWeight: "600", color: "var(--vm-teal)" }}>
                  {avisos("inmuebles")}
                </span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-teal)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6"></path>
                </svg>
              </div>{" "}
            </Link>{" "}
            <Link
              className="card"
              href="/vehiculos"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                padding: "24px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                textDecoration: "none",
                color: "var(--vm-ink)",
                boxShadow: "0 4px 20px rgba(4,47,52,.06)",
              }}
            >
              {" "}
              <span
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "12px",
                  background: "var(--vm-mist)",
                  color: "var(--vm-deep-teal)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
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
              </span>{" "}
              <div>
                <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px" }}>Vehículos</h3>
                <p style={{ fontSize: "15px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "6px" }}>
                  Pick-ups 4x4, camiones, combis y utilitarios para flota.
                </p>
              </div>{" "}
              <div
                style={{
                  marginTop: "auto",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--vm-on-dark-muted)",
                }}
                className="vm-sb"
              >
                <span className="num" style={{ fontSize: "14px", fontWeight: "600", color: "var(--vm-teal)" }}>
                  {avisos("vehiculos")}
                </span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-teal)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6"></path>
                </svg>
              </div>{" "}
            </Link>{" "}
            <Link
              className="card"
              href="/servicios"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                padding: "24px",
                border: "1px solid var(--vm-on-dark-muted)",
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                textDecoration: "none",
                color: "var(--vm-ink)",
                boxShadow: "0 4px 20px rgba(4,47,52,.06)",
              }}
            >
              {" "}
              <span
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "12px",
                  background: "var(--vm-mist)",
                  color: "var(--vm-deep-teal)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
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
              </span>{" "}
              <div>
                <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px" }}>Servicios</h3>
                <p style={{ fontSize: "15px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "6px" }}>
                  Oficios, profesionales y servicios para empresas.
                </p>
              </div>{" "}
              <div
                style={{
                  marginTop: "auto",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingTop: "14px",
                  borderTop: "1px solid var(--vm-on-dark-muted)",
                }}
                className="vm-sb"
              >
                <span className="num" style={{ fontSize: "14px", fontWeight: "600", color: "var(--vm-teal)" }}>
                  {avisos("servicios")}
                </span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--vm-teal)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6"></path>
                </svg>
              </div>{" "}
            </Link>{" "}
          </div>{" "}
        </div>{" "}
      </section>
      {/* 4. EMPLEOS DESTACADOS */}
      {tarjetas.length ? <EmpleosInicio tarjetas={tarjetas} estaSemana={estaSemana} /> : null}
      {/* 5. BANNER B2B */}
      <section style={{ padding: "0 0 80px" }}>
        {" "}
        <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "0 24px" }} className="vm-w1268">
          {" "}
          <div
            className="pad-mob vm-sb"
            style={{
              background: "var(--vm-deep-teal)",
              borderRadius: "16px",
              padding: "48px 56px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "32px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {" "}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                right: "-80px",
                bottom: "-180px",
                width: "420px",
                height: "420px",
                borderRadius: "50%",
                background: "var(--vm-teal)",
                opacity: ".55",
              }}
            ></div>{" "}
            <div style={{ position: "relative", maxWidth: "620px" }}>
              {" "}
              <p
                style={{
                  fontSize: "13px",
                  fontWeight: "600",
                  letterSpacing: ".06em",
                  textTransform: "uppercase",
                  color: "var(--vm-mint)",
                }}
              >
                Para empresas
              </p>{" "}
              <h2
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "800",
                  fontSize: "34px",
                  lineHeight: "1.12",
                  color: "var(--vm-on-dark)",
                  marginTop: "10px",
                  letterSpacing: "-0.015em",
                }}
                className="vm-fs34"
              >
                ¿Buscás talento, clientes o visibilidad en la región?
              </h2>{" "}
              <p style={{ fontSize: "17px", lineHeight: "1.5", color: "rgba(255,255,255,.8)", marginTop: "12px" }}>
                Reclutadoras, inmobiliarias, concesionarias y proveedores publican y destacan sus avisos frente a
                quienes trabajan en la cuenca.
              </p>{" "}
            </div>{" "}
            <div style={{ position: "relative", display: "flex", flexWrap: "wrap", gap: "12px" }}>
              {" "}
              <Link
                className="btn-y"
                href="/cuenta/crear"
                style={{
                  height: "52px",
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0 24px",
                  borderRadius: "8px",
                  background: "var(--vm-yellow)",
                  color: "var(--vm-ink)",
                  fontWeight: "700",
                  fontSize: "16px",
                  textDecoration: "none",
                }}
              >
                Publicar aviso
              </Link>{" "}
              <Link
                className="btn-o"
                href="/como-funciona"
                style={{
                  height: "52px",
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "0 24px",
                  borderRadius: "8px",
                  border: "1.5px solid var(--vm-on-dark)",
                  color: "var(--vm-on-dark)",
                  fontWeight: "600",
                  fontSize: "16px",
                  textDecoration: "none",
                }}
              >
                Conocer planes para empresas
              </Link>{" "}
            </div>{" "}
          </div>{" "}
        </div>{" "}
      </section>
      {/* 9. NOTAS (sin notas publicadas, no se muestra: Main.dc.html, notas=false) */}
      {ultimas.length ? <NotasInicio destacadas={destacadas} ultimas={ultimas} /> : null}
    </EstructuraSitio>
  );
}
