import { Fragment, type ElementType, type ReactNode } from "react";
import { ImagenMarca, estiloEnlaceMarca } from "./Marca";

/**
 * Estructura del sitio público, portada de docs/design/vacamuerta-diseno/pantallas (Main.dc.html y
 * las páginas que comparten su cabecera y pie: ComoFunciona, Contacto, PreguntasFrecuentes,
 * SobreNosotros, Legal). Mismo DOM, estilos en línea y espacios entre elementos que el diseño: los
 * estilos de clase (.navl, .btn-y, .mnav…) vienen de estilos.css acotados a la raíz de cada pantalla.
 *
 * `Enlace` es el componente de enlace de la app (next/link); por defecto, <a>.
 */

export type Categoria = "empleos" | "inmuebles" | "vehiculos" | "servicios";

export const CATEGORIAS: ReadonlyArray<{ id: Categoria; etiqueta: string; href: string }> = [
  { id: "empleos", etiqueta: "Empleos", href: "/empleo/ofertas/" },
  { id: "inmuebles", etiqueta: "Inmuebles", href: "/inmuebles" },
  { id: "vehiculos", etiqueta: "Vehículos", href: "/vehiculos" },
  { id: "servicios", etiqueta: "Servicios", href: "/servicios" },
];

export const RUTAS_SITIO = {
  inicio: "/",
  ingresar: "/cuenta/ingresar",
  crearCuenta: "/cuenta/crear",
  panel: "/cuenta",
  notas: "/notas",
  comoFunciona: "/como-funciona",
  preguntasFrecuentes: "/preguntas-frecuentes",
  contacto: "/contacto",
  sobreNosotros: "/sobre-nosotros",
  /** Redirige a la pregunta «¿Cómo reporto un aviso sospechoso?» (next.config.ts): va siempre con <a>, porque la navegación de Next pierde el ancla. */
  denunciar: "/denunciar",
  terminos: "/terminos",
  privacidad: "/privacidad",
  reglas: "/reglas-de-publicacion",
  cookies: "/cookies",
} as const;

type PropsCabecera = {
  Enlace?: ElementType;
  /** Variante de la home (Main.dc.html): el menú de categorías no estira los enlaces a 72 px. */
  inicio?: boolean;
  /** Categoría de la página actual (resalta el enlace con aria-current). */
  actual?: Categoria;
  /** Sesión resuelta en el servidor: con sesión, «Ingresar» pasa a «Mi panel». */
  conSesion: boolean;
};

const sLogo = estiloEnlaceMarca;

const sActual = { opacity: "1", fontWeight: "700", boxShadow: "inset 0 -3px 0 var(--vm-yellow)" } as const;

export function CabeceraSitio({ Enlace = "a", inicio = false, actual, conSesion }: PropsCabecera) {
  const cuenta = conSesion
    ? { href: RUTAS_SITIO.panel, etiqueta: "Mi panel" }
    : { href: RUTAS_SITIO.ingresar, etiqueta: "Ingresar" };
  const publicar = conSesion ? RUTAS_SITIO.panel : RUTAS_SITIO.crearCuenta;
  return (
    <header style={{ background: "var(--vm-deep-teal)", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
      {" "}
      <div
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "0 24px",
          height: "72px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "24px",
        }}
        className="vm-sb vm-w1268 hdr-in"
      >
        {" "}
        <div style={{ display: "flex", alignItems: "center", gap: "48px" }}>
          {" "}
          <Enlace href={RUTAS_SITIO.inicio} className="logo" aria-label="vacamuerta.co, ir al inicio" style={sLogo}>
            <ImagenMarca variante="inverso" alto={36} />
          </Enlace>{" "}
          <nav
            aria-label="Categorías"
            className="nav-links"
            style={
              inicio
                ? { display: "flex", gap: "28px", fontSize: "15px", fontWeight: "500" }
                : {
                    display: "flex",
                    gap: "28px",
                    fontSize: "15px",
                    fontWeight: "500",
                    height: "72px",
                    alignItems: "stretch",
                  }
            }
          >
            {" "}
            {CATEGORIAS.map((c) => (
              <Fragment key={c.id}>
                <Enlace
                  className="navl"
                  href={c.href}
                  aria-current={actual === c.id ? "page" : undefined}
                  style={
                    inicio
                      ? undefined
                      : {
                          display: "inline-flex",
                          alignItems: "center",
                          ...(actual === c.id ? sActual : {}),
                        }
                  }
                >
                  {c.etiqueta}
                </Enlace>{" "}
              </Fragment>
            ))}
          </nav>{" "}
        </div>{" "}
        <div className="hdr-r" style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          {" "}
          <Enlace className="navl hide-tab" href={cuenta.href} style={{ fontSize: "15px", fontWeight: "600" }}>
            {cuenta.etiqueta}
          </Enlace>{" "}
          <Enlace
            className="btn-y hdr-pub"
            href={publicar}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              height: "44px",
              padding: "0 18px",
              borderRadius: "8px",
              background: "var(--vm-yellow)",
              color: "var(--vm-ink)",
              fontWeight: "700",
              fontSize: "15px",
              textDecoration: "none",
            }}
          >
            {" "}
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
            Publicar<span className="hide-mob"> aviso</span>
          </Enlace>{" "}
          <details className="mnav only-mob">
            {" "}
            <summary
              aria-label="Abrir menú"
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "8px",
                border: "1px solid rgba(255,255,255,.35)",
                color: "var(--vm-on-dark)",
                display: "flex",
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
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M4 7h16M4 12h16M4 17h16"></path>
              </svg>
            </summary>{" "}
            <nav className="mnav-panel" aria-label="Menú">
              {" "}
              {CATEGORIAS.map((c) => (
                <Fragment key={c.id}>
                  <Enlace href={c.href} aria-current={actual === c.id ? "page" : undefined}>
                    {c.etiqueta}
                  </Enlace>{" "}
                </Fragment>
              ))}
              <Enlace
                href={cuenta.href}
                style={{ borderTop: "1px solid rgba(255,255,255,.14)", borderRadius: "0", marginTop: "4px" }}
              >
                {cuenta.etiqueta}
              </Enlace>{" "}
              {!conSesion && (
                <>
                  <Enlace href={RUTAS_SITIO.crearCuenta}>Crear cuenta</Enlace>{" "}
                </>
              )}
            </nav>{" "}
          </details>{" "}
        </div>{" "}
      </div>{" "}
    </header>
  );
}

const sTituloPie = { fontWeight: "700", fontSize: "14px", color: "var(--vm-ink)", marginBottom: "4px" } as const;
const sColPie = { display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px" } as const;

/** Localidades del pie (Main.dc.html): llevan al listado de Empleos filtrado por localidad (slug de la base). */
const LOCALIDADES_PIE: ReadonlyArray<[string, string]> = [
  ["neuquen-capital", "Neuquén Capital (NQ)"],
  ["anelo", "Añelo (NQ)"],
  ["cipolletti", "Cipolletti (RN)"],
  ["rincon-de-los-sauces", "Rincón de los Sauces (NQ)"],
  ["san-patricio-del-chanar", "San Patricio del Chañar (NQ)"],
];

function ColumnaPie({
  Enlace,
  titulo,
  enlaces,
}: {
  Enlace: ElementType;
  titulo: string;
  enlaces: ReadonlyArray<{ href: string; etiqueta: string }>;
}) {
  return (
    <nav aria-label={titulo} style={sColPie}>
      {" "}
      <p style={sTituloPie}>{titulo}</p>{" "}
      {enlaces.map((e) => (
        <Fragment key={e.etiqueta}>
          {e.href === RUTAS_SITIO.denunciar ? (
            <a className="flink" href={e.href}>
              {e.etiqueta}
            </a>
          ) : (
            <Enlace className="flink" href={e.href}>
              {e.etiqueta}
            </Enlace>
          )}{" "}
        </Fragment>
      ))}
    </nav>
  );
}

export function PieSitio({ Enlace = "a", anio }: { Enlace?: ElementType; anio: number }) {
  return (
    <footer style={{ background: "var(--vm-mist)" }}>
      {" "}
      <div
        className="g5 vm-w1268"
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "64px 24px 48px",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.3fr) repeat(4, minmax(0, 1fr))",
          gap: "32px",
        }}
      >
        {" "}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {" "}
          <ImagenMarca variante="color" alto={36} alt="vacamuerta.co" className="flogo" style={{ marginBottom: "4px" }} />{" "}
          <p style={{ fontSize: "14px", lineHeight: "1.6", color: "var(--vm-slate)" }}>
            El hub de oportunidades de Vaca Muerta: empleo, inmuebles, vehículos y servicios en una sola búsqueda.
          </p>{" "}
        </div>{" "}
        <ColumnaPie
          Enlace={Enlace}
          titulo="Categorías"
          enlaces={[...CATEGORIAS, { href: RUTAS_SITIO.notas, etiqueta: "Notas" }]}
        />{" "}
        <ColumnaPie
          Enlace={Enlace}
          titulo="Localidades"
          enlaces={LOCALIDADES_PIE.map(([slug, nombre]) => ({ href: `/empleo/ofertas/?localidad=${slug}`, etiqueta: nombre }))}
        />{" "}
        <ColumnaPie
          Enlace={Enlace}
          titulo="Para anunciantes"
          enlaces={[
            { href: RUTAS_SITIO.comoFunciona, etiqueta: "Planes" },
            { href: RUTAS_SITIO.crearCuenta, etiqueta: "Publicar un aviso" },
            { href: RUTAS_SITIO.comoFunciona, etiqueta: "Cómo funciona" },
          ]}
        />{" "}
        <ColumnaPie
          Enlace={Enlace}
          titulo="Ayuda"
          enlaces={[
            { href: RUTAS_SITIO.preguntasFrecuentes, etiqueta: "Preguntas frecuentes" },
            { href: RUTAS_SITIO.contacto, etiqueta: "Contacto" },
            { href: RUTAS_SITIO.sobreNosotros, etiqueta: "Sobre vacamuerta.co" },
            { href: RUTAS_SITIO.denunciar, etiqueta: "Reportar un aviso" },
          ]}
        />{" "}
      </div>{" "}
      <div style={{ background: "var(--vm-deep-teal)", color: "rgba(255,255,255,.86)" }}>
        {" "}
        <div
          style={{
            maxWidth: "1268px",
            margin: "0 auto",
            padding: "20px 24px",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px 24px",
            fontSize: "13px",
          }}
          className="vm-sb vm-w1268"
        >
          {" "}
          <p>
            {/* Un solo nodo de texto, como en el diseño (partirlo cambia el kerning en el borde). */}
            {`© ${anio} Dibrand LLC · powered by `}
            <a href="https://dibrand.co" style={{ color: "var(--vm-on-dark)" }}>
              dibrand.co
            </a>
          </p>{" "}
          <nav aria-label="Legales" style={{ display: "flex", flexWrap: "wrap", gap: "4px 18px" }}>
            {" "}
            <Enlace href={RUTAS_SITIO.terminos} style={{ color: "var(--vm-on-dark)" }}>
              Términos
            </Enlace>{" "}
            <Enlace href={RUTAS_SITIO.privacidad} style={{ color: "var(--vm-on-dark)" }}>
              Privacidad
            </Enlace>{" "}
            <Enlace href={RUTAS_SITIO.reglas} style={{ color: "var(--vm-on-dark)" }}>
              Reglas de publicación
            </Enlace>{" "}
            <Enlace href={RUTAS_SITIO.cookies} style={{ color: "var(--vm-on-dark)" }}>
              Cookies
            </Enlace>{" "}
          </nav>{" "}
        </div>{" "}
      </div>{" "}
    </footer>
  );
}

/** Migas (nav «Ruta») de las páginas internas: Inicio › página actual. */
export function Migas({ Enlace = "a", actual }: { Enlace?: ElementType; actual: string }) {
  return (
    <nav
      aria-label="Ruta"
      style={{
        fontSize: "14px",
        color: "rgba(255,255,255,.9)",
        display: "flex",
        flexWrap: "wrap",
        gap: "8px",
        alignItems: "center",
      }}
    >
      <Enlace href={RUTAS_SITIO.inicio} style={{ color: "var(--vm-on-dark)" }}>
        Inicio
      </Enlace>
      <span aria-hidden="true">›</span>
      <span aria-current="page">{actual}</span>
    </nav>
  );
}

/** Banda de título de las páginas internas (fondo deep-teal, migas, h1 de 40 px y bajada). */
export function EncabezadoPagina({
  Enlace = "a",
  migas,
  titulo,
  children,
}: {
  Enlace?: ElementType;
  migas: string;
  titulo: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section style={{ background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)" }}>
      {" "}
      <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "36px 24px 44px" }} className="vm-w1268">
        {" "}
        <Migas Enlace={Enlace} actual={migas} />{" "}
        <h1
          className="h1"
          style={{
            fontFamily: "var(--vm-font-display)",
            fontWeight: "800",
            fontSize: "40px",
            lineHeight: "1.08",
            letterSpacing: "-0.02em",
            marginTop: "14px",
          }}
        >
          {titulo}
        </h1>{" "}
        {children}
      </div>{" "}
    </section>
  );
}
