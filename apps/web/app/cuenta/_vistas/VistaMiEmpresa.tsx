"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { inicialesPerfil, LOGO_MAXIMO_BYTES, msg, OPCIONES_IVA, OPCIONES_PERSONAL, type TipoPerfil } from "@vm/validacion";
import type { ProvinciaConLocalidades } from "@/lib/avisos/catalogo";
import { guardarEmpresa, quitarLogo, solicitarVerificacion, subirLogo } from "../(panel)/empresa/acciones";
import type { EstadoAccion, EstadoEmpresa } from "../(panel)/empresa/tipos";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";

/**
 * Mi empresa (docs/design/vacamuerta-diseno/pantallas/MiEmpresa.dc.html), portado con
 * scripts/diseno/dc2jsx.py: mismo DOM, estilos y textos. Lo que suma a la maqueta (declarado en el PR):
 * - subir, cambiar y quitar el logo (PRD §7.9), con la imagen en el avatar y en la vista previa;
 * - la solicitud de verificación (PRD §7.9) en la columna «Así te ven», solo para empresas (DA-13);
 * - errores por campo, resumen en la barra de guardado y estados «Guardando…» / «Subiendo…».
 * «Ver mi perfil público» no se muestra hasta que exista el perfil público (T54).
 */

export interface DatosMiEmpresa {
  tipo: TipoPerfil;
  nombre: string;
  descripcion: string;
  anios: string;
  personal: string;
  sitioWeb: string;
  emailConsultas: string;
  whatsapp: string;
  localidad: string;
  direccion: string;
  razonSocial: string;
  cuit: string;
  condicionIva: string;
  emailFacturas: string;
  domicilioFiscal: string;
  /** URL ya validada (solo del Storage de este proyecto). */
  logo: string | null;
  verificacion: "sin_verificar" | "en_revision" | "verificada";
  /** «Neuquén Capital (NQ)» de la localidad guardada. */
  lugar: string | null;
  provincias: ProvinciaConLocalidades[];
  avisos: { nombre: string; cantidad: number }[];
}

type Campo = Exclude<keyof DatosMiEmpresa, "logo" | "verificacion" | "lugar" | "provincias" | "avisos">;

// ------------------------------------------------------------------------- estilos del diseño
const SECCION: CSSProperties = {
  background: "var(--vm-on-dark)",
  border: "1px solid var(--vm-on-dark-muted)",
  borderRadius: "12px",
  padding: "24px 28px",
  display: "flex",
  flexDirection: "column",
  gap: "16px",
};
const H2: CSSProperties = { fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "21px" };
const BAJADA: CSSProperties = { fontSize: "14px", color: "var(--vm-slate)", marginTop: "-8px" };
const ETIQUETA: CSSProperties = { display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px", fontWeight: "600" };
const OPCIONAL: CSSProperties = { fontWeight: "400", color: "var(--vm-slate)", fontSize: "12px", marginTop: "-4px" };
const INPUT: CSSProperties = {
  height: "48px",
  padding: "0 14px",
  border: "1px solid var(--vm-line-accent)",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "16px",
  fontWeight: "400",
  minWidth: "0",
};
const SELECT: CSSProperties = {
  height: "48px",
  padding: "0 10px",
  border: "1px solid var(--vm-line-accent)",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "16px",
  fontWeight: "400",
  background: "var(--vm-on-dark)",
};
const INVALIDO: CSSProperties = { border: "2px solid var(--vm-danger)", background: "var(--vm-danger-field)" };
const G2: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "16px" };
const CAJA: CSSProperties = {
  padding: "16px 18px",
  borderRadius: "12px",
  background: "var(--vm-on-dark)",
  border: "1px solid var(--vm-on-dark-muted)",
};
const BOTON_CHICO: CSSProperties = {
  minHeight: "40px",
  padding: "0 12px",
  borderRadius: "8px",
  border: "1px solid var(--vm-line-accent)",
  background: "var(--vm-on-dark)",
  color: "var(--vm-deep-teal)",
  font: "inherit",
  fontSize: "13px",
  fontWeight: "700",
  cursor: "pointer",
};

function tarjetaTipo(sel: boolean): CSSProperties {
  return {
    textAlign: "left",
    padding: "12px 14px",
    minHeight: "64px",
    borderRadius: "10px",
    font: "inherit",
    color: "var(--vm-ink)",
    cursor: "pointer",
    border: sel ? "2px solid var(--vm-deep-teal)" : "1px solid var(--vm-line-accent)",
    background: sel ? "var(--vm-mist)" : "var(--vm-on-dark)",
  };
}

function avatar(empresa: boolean, chico: boolean, conLogo: boolean): CSSProperties {
  const lado = chico ? "56px" : "96px";
  return {
    ...(chico ? { flex: "0 0 56px" } : { width: lado }),
    height: lado,
    borderRadius: empresa ? (chico ? "14px" : "20px") : "50%",
    background: conLogo ? "var(--vm-on-dark)" : "var(--vm-deep-teal)",
    color: "var(--vm-mint)",
    fontFamily: "var(--vm-font-display)",
    fontWeight: "800",
    fontSize: chico ? "20px" : "32px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    ...(conLogo ? { border: "1px solid var(--vm-on-dark-muted)", overflow: "hidden" } : {}),
  };
}

const TIPOS: { valor: TipoPerfil; texto: string; ayuda: string }[] = [
  { valor: "empresa", texto: "Empresa", ayuda: "Inmobiliaria, concesionaria, contratista, comercio" },
  { valor: "persona", texto: "Persona", ayuda: "Particular, profesional u oficio, monotributista" },
];

/** Mensaje de error en línea (mismo patrón que `.ferr` del diseño de Publicar). */
function ErrorEnLinea({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;
  return (
    <span
      id={id}
      style={{
        fontSize: "14px",
        lineHeight: "1.4",
        color: "var(--vm-danger)",
        fontWeight: "600",
        display: "flex",
        gap: "6px",
        alignItems: "flex-start",
      }}
    >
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

export function VistaMiEmpresa({
  barra,
  datos,
}: {
  barra: Pick<PropsEstructuraPanel, "nombreCompleto" | "iniciales" | "empresa" | "avisos">;
  datos: DatosMiEmpresa | null;
}) {
  return (
    <EstructuraPanel
      {...barra}
      pantalla="p-mi-empresa"
      actual="empresa"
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
      <div
        style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "16px" }}
        className="vm-sb"
      >
        {" "}
        <div>
          {" "}
          <nav aria-label="Ruta" style={{ fontSize: "14px", color: "var(--vm-slate)", display: "flex", gap: "8px", alignItems: "center" }}>
            <Link href="/cuenta" style={{ color: "var(--vm-teal)" }}>
              Panel de control
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Mi empresa</span>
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
            Mi empresa
          </h1>{" "}
          <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "4px" }}>
            Estos datos se usan en todos tus avisos: empleos, inmuebles, vehículos y servicios. Los cargás una sola vez.
          </p>{" "}
        </div>{" "}
      </div>{" "}
      {datos ? (
        <Formulario datos={datos} />
      ) : (
        <div role="alert" style={{ ...CAJA, padding: "24px 28px", fontSize: "16px" }}>
          {msg("errorServidor")}
        </div>
      )}
    </EstructuraPanel>
  );
}

function Formulario({ datos }: { datos: DatosMiEmpresa }) {
  const [valores, setValores] = useState(() => {
    const { logo: _l, verificacion: _v, lugar: _g, provincias: _p, avisos: _a, ...resto } = datos;
    return resto;
  });
  const [estado, guardar, guardando] = useActionState<EstadoEmpresa, FormData>(guardarEmpresa, {});
  // Vez de la última respuesta que el usuario ya editó encima: el botón vuelve a «Guardar cambios».
  const [vezEditada, setVezEditada] = useState<number | undefined>(undefined);
  const form = useRef<HTMLFormElement>(null);

  const empresa = valores.tipo === "empresa";
  const guardado = Boolean(estado.ok && estado.vez !== vezEditada);
  const errores = estado.ok ? {} : (estado.errores ?? {});
  const err = (c: Campo) => errores[c];

  // Tras un error, el foco va al primer campo marcado.
  useEffect(() => {
    if (!estado.ok && estado.errores) form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [estado]);

  const cambiar = (campo: Campo) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setValores((v) => ({ ...v, [campo]: e.target.value }));
    setVezEditada(estado.vez);
  };
  const elegirTipo = (t: TipoPerfil) => {
    setValores((v) => ({ ...v, tipo: t }));
    setVezEditada(estado.vez);
  };
  const flechasTipo = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    const otro = valores.tipo === "empresa" ? "persona" : "empresa";
    elegirTipo(otro);
    e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-tipo="${otro}"]`)?.focus();
  };

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => guardar(fd));
  };

  const campo = (c: Campo, extra?: CSSProperties) => ({
    name: c,
    value: valores[c],
    onChange: cambiar(c),
    "aria-invalid": err(c) ? (true as const) : undefined,
    "aria-describedby": err(c) ? `err-${c}` : undefined,
    style: { ...INPUT, ...extra, ...(err(c) ? INVALIDO : {}) },
  });
  const selector = (c: Campo) => ({
    name: c,
    value: valores[c],
    onChange: cambiar(c),
    "aria-invalid": err(c) ? (true as const) : undefined,
    "aria-describedby": err(c) ? `err-${c}` : undefined,
    style: { ...SELECT, ...(err(c) ? INVALIDO : {}) },
  });

  const lugar = (() => {
    for (const p of datos.provincias) {
      const l = p.localidades.find((x) => String(x.id) === valores.localidad);
      if (l) return `${l.nombre} (${p.sigla})`;
    }
    return null;
  })();
  const iniciales = inicialesPerfil(valores.nombre);

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "24px" }}>
        {" "}
        <form
          id="form-empresa"
          ref={form}
          onSubmit={enviar}
          noValidate
          style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "20px" }}
        >
          {" "}
          {/* TIPO DE CUENTA */}{" "}
          <section className="fsec" aria-labelledby="m1" style={{ ...SECCION, gap: "14px" }}>
            {" "}
            <h2 id="m1" style={H2}>
              Publicás como
            </h2>{" "}
            <input type="hidden" name="tipo" value={valores.tipo} />
            <div
              role="radiogroup"
              aria-labelledby="m1"
              className="g2"
              style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}
            >
              {" "}
              {TIPOS.map((o) => {
                const sel = valores.tipo === o.valor;
                return (
                  <button
                    key={o.valor}
                    type="button"
                    role="radio"
                    data-tipo={o.valor}
                    aria-checked={sel}
                    tabIndex={sel ? 0 : -1}
                    onClick={() => elegirTipo(o.valor)}
                    onKeyDown={flechasTipo}
                    style={tarjetaTipo(sel)}
                  >
                    <strong style={{ display: "block", fontSize: "15px" }}>{o.texto}</strong>
                    <span style={{ display: "block", fontSize: "13px", fontWeight: "400", marginTop: "2px" }}>{o.ayuda}</span>
                  </button>
                );
              })}{" "}
            </div>{" "}
          </section>{" "}
          {/* PERFIL PÚBLICO */}{" "}
          <section className="fsec" aria-labelledby="m2" style={SECCION}>
            {" "}
            <h2 id="m2" style={H2}>
              Perfil público
            </h2>{" "}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "18px", alignItems: "flex-start" }}>
              {" "}
              <Logo empresa={empresa} nombre={valores.nombre} iniciales={iniciales} logo={datos.logo} />{" "}
              <div style={{ flex: "1 1 280px", minWidth: "0", display: "flex", flexDirection: "column", gap: "14px" }}>
                {" "}
                <label style={ETIQUETA}>
                  <span>
                    {empresa ? "Nombre comercial" : "Nombre y apellido"}{" "}
                    <span aria-hidden="true" style={{ color: "var(--vm-danger)" }}>
                      *
                    </span>
                    <span className="sr"> (obligatorio)</span>
                  </span>{" "}
                  <input type="text" required autoComplete="organization" maxLength={120} {...campo("nombre", { minWidth: undefined })} />{" "}
                  <ErrorEnLinea id="err-nombre" mensaje={err("nombre")} />
                </label>{" "}
                <label style={ETIQUETA}>
                  Presentación{" "}
                  <textarea
                    rows={3}
                    maxLength={600}
                    {...campo("descripcion")}
                    style={{
                      resize: "vertical",
                      padding: "12px 14px",
                      border: "1px solid var(--vm-line-accent)",
                      borderRadius: "8px",
                      font: "inherit",
                      fontSize: "16px",
                      fontWeight: "400",
                      lineHeight: "1.5",
                      ...(err("descripcion") ? INVALIDO : {}),
                    }}
                  ></textarea>{" "}
                  <ErrorEnLinea id="err-descripcion" mensaje={err("descripcion")} />
                </label>{" "}
              </div>{" "}
            </div>{" "}
            <div className="g3" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px" }}>
              {" "}
              <label style={ETIQUETA}>
                Años en la zona <input type="text" inputMode="numeric" maxLength={3} {...campo("anios")} />{" "}
                <ErrorEnLinea id="err-anios" mensaje={err("anios")} />
              </label>{" "}
              {empresa && (
                <>
                  <label style={ETIQUETA}>
                    Personal{" "}
                    <select {...selector("personal")}>
                      <option value="">Elegí una opción</option>
                      {OPCIONES_PERSONAL.map((o) => (
                        <option key={o.valor} value={o.valor}>
                          {o.texto}
                        </option>
                      ))}
                    </select>{" "}
                    <ErrorEnLinea id="err-personal" mensaje={err("personal")} />
                  </label>
                </>
              )}{" "}
              <label style={ETIQUETA}>
                Sitio web o red <span style={OPCIONAL}>(opcional)</span>{" "}
                <input type="url" inputMode="url" autoComplete="url" maxLength={300} {...campo("sitioWeb")} />{" "}
                <ErrorEnLinea id="err-sitioWeb" mensaje={err("sitioWeb")} />
              </label>{" "}
            </div>{" "}
          </section>{" "}
          {/* CONTACTO Y ZONA */}{" "}
          <section className="fsec" aria-labelledby="m3" style={SECCION}>
            {" "}
            <h2 id="m3" style={H2}>
              Contacto y zona
            </h2>{" "}
            <p style={BAJADA}>Se completa solo en cada aviso nuevo. Lo podés cambiar en un aviso puntual.</p>{" "}
            <div className="g2" style={G2}>
              {" "}
              <label style={ETIQUETA}>
                Email para consultas <input type="email" autoComplete="email" maxLength={254} {...campo("emailConsultas")} />{" "}
                <ErrorEnLinea id="err-emailConsultas" mensaje={err("emailConsultas")} />
              </label>{" "}
              <label style={ETIQUETA}>
                WhatsApp <span style={OPCIONAL}>(opcional)</span>{" "}
                <span style={{ display: "flex", gap: "8px" }}>
                  <span
                    style={{
                      flex: "0 0 auto",
                      height: "48px",
                      padding: "0 12px",
                      border: "1px solid var(--vm-line-accent)",
                      borderRadius: "8px",
                      display: "inline-flex",
                      alignItems: "center",
                      fontWeight: "600",
                      background: "var(--vm-surface-alt)",
                    }}
                  >
                    +54
                  </span>
                  <input type="tel" inputMode="tel" autoComplete="tel-national" maxLength={24} {...campo("whatsapp", { flex: "1" })} />
                </span>{" "}
                <ErrorEnLinea id="err-whatsapp" mensaje={err("whatsapp")} />
              </label>{" "}
              <label style={ETIQUETA}>
                Localidad base{" "}
                <select {...selector("localidad")}>
                  <option value="">Elegí la localidad</option>
                  {datos.provincias.map((p) => (
                    <optgroup key={p.id} label={p.nombre}>
                      {p.localidades.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.nombre} ({p.sigla})
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>{" "}
                <ErrorEnLinea id="err-localidad" mensaje={err("localidad")} />
              </label>{" "}
              <label style={ETIQUETA}>
                Dirección <span style={OPCIONAL}>(opcional, se muestra en el perfil)</span>{" "}
                <input type="text" autoComplete="street-address" maxLength={200} {...campo("direccion")} />{" "}
                <ErrorEnLinea id="err-direccion" mensaje={err("direccion")} />
              </label>{" "}
            </div>{" "}
          </section>{" "}
          {/* FACTURACIÓN */}{" "}
          <section className="fsec" aria-labelledby="m4" style={SECCION}>
            {" "}
            <h2 id="m4" style={H2}>
              Datos de facturación
            </h2>{" "}
            <p style={BAJADA}>Para las facturas de avisos Destacado y Premium. Te las enviamos por email.</p>{" "}
            <div className="g2" style={G2}>
              {" "}
              <label style={ETIQUETA}>
                {empresa ? "Razón social" : "Nombre y apellido"}{" "}
                <input type="text" maxLength={160} {...campo("razonSocial")} />{" "}
                <ErrorEnLinea id="err-razonSocial" mensaje={err("razonSocial")} />
              </label>{" "}
              <label style={ETIQUETA}>
                {empresa ? "CUIT" : "CUIT o CUIL"} <input type="text" inputMode="numeric" maxLength={13} {...campo("cuit")} />{" "}
                <ErrorEnLinea id="err-cuit" mensaje={err("cuit")} />
              </label>{" "}
              <label style={ETIQUETA}>
                Condición frente al IVA{" "}
                <select {...selector("condicionIva")}>
                  <option value="">Elegí una opción</option>
                  {OPCIONES_IVA.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.texto}
                    </option>
                  ))}
                </select>{" "}
                <ErrorEnLinea id="err-condicionIva" mensaje={err("condicionIva")} />
              </label>{" "}
              <label style={ETIQUETA}>
                Email para facturas <input type="email" maxLength={254} {...campo("emailFacturas")} />{" "}
                <ErrorEnLinea id="err-emailFacturas" mensaje={err("emailFacturas")} />
              </label>{" "}
              <label style={{ ...ETIQUETA, gridColumn: "1 / -1" }}>
                Domicilio fiscal <input type="text" maxLength={200} {...campo("domicilioFiscal")} />{" "}
                <ErrorEnLinea id="err-domicilioFiscal" mensaje={err("domicilioFiscal")} />
              </label>{" "}
            </div>{" "}
          </section>{" "}
        </form>{" "}
        {/* CÓMO TE VEN */}{" "}
        <aside
          className="pvw vm-sticky"
          aria-label="Cómo te ven"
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
            Así te ven en tus avisos
          </p>{" "}
          <article
            style={{
              padding: "20px",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              boxShadow: "0 4px 20px rgba(4,47,52,.08)",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            {" "}
            <div style={{ display: "flex", gap: "14px", alignItems: "center" }}>
              {" "}
              <span aria-hidden="true" style={avatar(empresa, true, Boolean(datos.logo))}>
                {datos.logo ? <ImagenLogo src={datos.logo} /> : iniciales}
              </span>{" "}
              <div style={{ minWidth: "0" }}>
                <p
                  style={{
                    fontSize: "12px",
                    fontWeight: "700",
                    letterSpacing: ".05em",
                    textTransform: "uppercase",
                    color: "var(--vm-slate)",
                  }}
                >
                  Publicado por
                </p>
                <p style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "19px", color: "var(--vm-deep-teal)" }}>
                  {valores.nombre}
                </p>
              </div>{" "}
            </div>{" "}
            {empresa && datos.verificacion === "verificada" && (
              <>
                <span
                  style={{
                    alignSelf: "flex-start",
                    height: "24px",
                    padding: "0 9px",
                    borderRadius: "999px",
                    background: "var(--vm-mint)",
                    color: "var(--vm-deep-teal)",
                    fontSize: "12px",
                    fontWeight: "700",
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  Empresa verificada
                </span>
              </>
            )}{" "}
            <p style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
              {[empresa ? "Empresa" : "Persona", lugar].filter(Boolean).join(" · ")}
            </p>{" "}
          </article>{" "}
          <div style={CAJA}>
            {" "}
            <p style={{ fontSize: "14px", fontWeight: "700" }}>Tus avisos</p>{" "}
            <ul
              className="num"
              style={{ listStyle: "none", margin: "8px 0 0", padding: "0", display: "flex", flexDirection: "column", fontSize: "14px" }}
            >
              {" "}
              {datos.avisos.map((s, i) => (
                <li
                  key={s.nombre}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    ...(i < datos.avisos.length - 1 ? { borderBottom: "1px solid var(--vm-on-dark-muted)" } : {}),
                  }}
                  className="vm-sb"
                >
                  <span>{s.nombre}</span>
                  <strong>{s.cantidad}</strong>
                </li>
              ))}{" "}
            </ul>{" "}
          </div>{" "}
          {empresa && datos.tipo === "empresa" && <Verificacion nombre={valores.nombre} estado={datos.verificacion} />}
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
        {estado.mensaje && !estado.ok && estado.vez !== vezEditada ? (
          <p role="alert" style={{ fontSize: "14px", color: "var(--vm-danger)", fontWeight: "600" }}>
            {estado.mensaje}
          </p>
        ) : (
          <p style={{ fontSize: "14px", color: "var(--vm-slate)" }}>Los cambios se aplican a todos tus avisos publicados.</p>
        )}{" "}
        <p className="sr" role="status">
          {guardado ? msg("empresaGuardada") : ""}
        </p>
        <button
          type="submit"
          form="form-empresa"
          className="btn-y"
          disabled={guardando}
          aria-busy={guardando || undefined}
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
            cursor: guardando ? "progress" : "pointer",
          }}
        >
          {guardando ? "Guardando…" : guardado ? "✓ Cambios guardados" : "Guardar cambios"}
        </button>{" "}
      </div>
    </>
  );
}

/** Imagen del logo dentro del avatar (decorativa: el nombre está al lado). */
function ImagenLogo({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagen del Storage ya validada; sin optimizador
    <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
  );
}

// ------------------------------------------------------------------------- logo
function Logo({ empresa, nombre, iniciales, logo }: { empresa: boolean; nombre: string; iniciales: string; logo: string | null }) {
  const [estado, accion, subiendo] = useActionState<EstadoAccion, FormData>(subirLogo, {});
  const [quitado, quitar, quitando] = useActionState<EstadoAccion>(quitarLogo, {});
  const [local, setLocal] = useState<{ mensaje: string } | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const ocupado = subiendo || quitando;

  const elegir = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    // Aviso inmediato; el servidor vuelve a validar el tipo real y el tamaño.
    if (f.size > LOGO_MAXIMO_BYTES) return setLocal({ mensaje: msg("logoPeso") });
    if (f.type === "image/svg+xml" || /\.svg$/i.test(f.name)) return setLocal({ mensaje: msg("logoSvg") });
    if (!["image/png", "image/jpeg", "image/webp"].includes(f.type)) return setLocal({ mensaje: msg("logoTipo") });
    setLocal(null);
    const fd = new FormData();
    fd.set("logo", f);
    startTransition(() => accion(fd));
  };

  // La última respuesta (subir o quitar) decide el mensaje.
  const ultima = (quitado.vez ?? 0) > (estado.vez ?? 0) ? quitado : estado;
  const mensaje: { texto: string; error: boolean } | null = local
    ? { texto: local.mensaje, error: true }
    : ultima.mensaje
      ? { texto: ultima.mensaje, error: !ultima.ok }
      : null;

  const etiqueta = subiendo
    ? "Subiendo…"
    : logo
      ? empresa
        ? "Cambiar logo"
        : "Cambiar foto"
      : empresa
        ? "Subir logo"
        : "Subir foto";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", maxWidth: "160px" }}>
      {" "}
      <span aria-hidden="true" style={avatar(empresa, false, Boolean(logo))}>
        {logo ? <ImagenLogo src={logo} /> : iniciales}
      </span>{" "}
      <input
        ref={archivo}
        id="archivo-logo"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr"
        tabIndex={-1}
        aria-hidden="true"
        onChange={elegir}
      />
      <button
        type="button"
        onClick={() => archivo.current?.click()}
        disabled={ocupado}
        aria-busy={subiendo || undefined}
        aria-describedby={mensaje ? "logo-mensaje" : "logo-ayuda"}
        aria-label={`${etiqueta}${nombre ? ` de ${nombre}` : ""}`}
        style={{ ...BOTON_CHICO, cursor: ocupado ? "progress" : "pointer" }}
      >
        {etiqueta}
      </button>{" "}
      {logo && (
        <button
          type="button"
          className="linkbtn"
          onClick={() => startTransition(() => quitar())}
          disabled={ocupado}
          aria-busy={quitando || undefined}
        >
          {quitando ? "Quitando…" : "Quitar"}
        </button>
      )}
      <span id="logo-ayuda" className="sr">
        PNG, JPG o WebP de hasta 2 MB.
      </span>
      {mensaje && (
        <p
          id="logo-mensaje"
          role={mensaje.error ? "alert" : "status"}
          style={{
            fontSize: "13px",
            lineHeight: "1.4",
            textAlign: "center",
            fontWeight: "600",
            color: mensaje.error ? "var(--vm-danger)" : "var(--vm-teal)",
          }}
        >
          {mensaje.texto}
        </p>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------- verificación
function Verificacion({ nombre, estado }: { nombre: string; estado: DatosMiEmpresa["verificacion"] }) {
  const [r, pedir, pidiendo] = useActionState<EstadoAccion>(solicitarVerificacion, {});
  const enRevision = estado === "en_revision" || Boolean(r.ok);
  let cuerpo: ReactNode;
  if (estado === "verificada") {
    cuerpo = <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "6px" }}>Tus avisos ya muestran el sello.</p>;
  } else {
    cuerpo = (
      <>
        <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "6px", lineHeight: "1.5" }} role={r.ok ? "status" : undefined}>
          {enRevision
            ? "Recibimos tu solicitud. Revisamos los datos y te avisamos por mail."
            : "Una empresa verificada muestra una insignia en sus avisos y genera más confianza. Completá CUIT y razón social para solicitarla."}
        </p>
        {r.mensaje && !r.ok && (
          <p role="alert" style={{ fontSize: "14px", color: "var(--vm-danger)", fontWeight: "600", marginTop: "8px" }}>
            {r.mensaje}
          </p>
        )}
        <button
          type="button"
          className={enRevision ? undefined : "btn-g"}
          disabled={enRevision || pidiendo}
          aria-busy={pidiendo || undefined}
          onClick={() => startTransition(() => pedir())}
          style={{
            marginTop: "12px",
            height: "44px",
            padding: "0 16px",
            borderRadius: "8px",
            border: enRevision ? "1px solid var(--vm-line-accent)" : "1.5px solid var(--vm-deep-teal)",
            background: enRevision ? "var(--vm-surface-alt)" : "var(--vm-on-dark)",
            color: enRevision ? "var(--vm-slate)" : "var(--vm-deep-teal)",
            font: "inherit",
            fontSize: "15px",
            fontWeight: "700",
            cursor: enRevision ? "default" : pidiendo ? "progress" : "pointer",
          }}
        >
          {enRevision ? "Solicitud enviada" : "Solicitar verificación"}
        </button>
      </>
    );
  }
  return (
    <section aria-labelledby="ver-titulo" style={CAJA}>
      <h2 id="ver-titulo" style={{ fontSize: "14px", fontWeight: "700" }}>
        {estado === "verificada" ? "Empresa verificada" : `Verificá ${nombre}`}
      </h2>
      {cuerpo}
    </section>
  );
}
