import type { FormEventHandler, MouseEventHandler } from "react";
import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import { msg, msgCredencialesBo } from "@vm/validacion";
import {
  Ayuda,
  BotonBo,
  CampoBo,
  MensajeError,
  MensajeExito,
  Parrafo,
  TarjetaBo,
  estiloFormulario,
} from "./piezas";

export interface PropsVistaIngreso {
  /** inicial: formulario · cargando: enviando · exito: ingresó y lo llevamos al panel. */
  fase: "inicial" | "cargando" | "exito";
  /**
   * credenciales: email y contraseña · verificacion: código de 6 dígitos (paso 2 de BOLogin) ·
   * alta: la primera vez, escanear el QR y confirmar con un código (pantalla propia, sin diseño).
   */
  paso?: "credenciales" | "verificacion" | "alta";
  email?: string;
  /** Errores de validación por campo (`email`, `contrasena`, `codigo`). */
  errores?: Partial<Record<"email" | "contrasena" | "codigo", string>>;
  /** credenciales: no coinciden · limite: demasiados intentos · servidor: no pudimos conectarnos · codigo: no es el código. */
  error?: "credenciales" | "limite" | "servidor" | "codigo";
  /** Intentos que quedan antes del bloqueo («Te quedan 4 intentos…»). */
  restantes?: number;
  /** Primer nombre para «Listo, Ana»; sin él, «Listo». */
  nombre?: string | null;
  /** Destino del enlace «Ir ahora» y del `next` oculto del formulario. */
  destino: string;
  rutaRecuperar: string;
  /** Aviso de arriba (volvió de cambiar la contraseña). */
  aviso?: "contrasena";
  /** Alta del segundo factor (con `paso: "alta"`). */
  alta?: { factorId: string; qr: string; secret: string };
  /** De qué paso viene un éxito: el botón conserva el texto de ese paso, como en el prototipo. */
  desde?: "verificacion" | "alta";
  accion?: (datos: FormData) => void;
  alEnviar?: FormEventHandler<HTMLFormElement>;
  alReintentar?: MouseEventHandler<HTMLButtonElement>;
}

/** Estilo del código: monoespaciado y espaciado, como en BOLogin. */
const estiloCodigo = { letterSpacing: ".3em", fontFamily: "'IBM Plex Mono', monospace" } as const;

/**
 * Ingresar al BackOffice (BO-01, BOLogin.dc.html y su versión de celular, que es el mismo
 * componente a 390 px). Presentacional: no sabe de acciones del servidor; `FormIngreso` le pasa el
 * estado. Estados del prototipo: con datos, error de validación, credenciales incorrectas,
 * cargando, verificación en dos pasos, error de servidor y éxito. Los textos son los del diseño.
 */
export function VistaIngreso(p: PropsVistaIngreso) {
  const errores = p.errores ?? {};
  const cargando = p.fase === "cargando";
  const exito = p.fase === "exito";
  const paso = p.paso ?? "credenciales";
  const conCodigo = paso !== "credenciales";
  const etiquetaBoton = cargando
    ? "Verificando…"
    : exito
      ? p.desde === "alta"
        ? msg("boAltaBoton")
        : p.desde === "verificacion"
          ? "Verificar e ingresar"
          : "Continuar"
      : paso === "verificacion"
        ? "Verificar e ingresar"
        : paso === "alta"
          ? msg("boAltaBoton")
          : "Continuar";
  return (
    <TarjetaBo id="t-ingresar" titulo={paso === "alta" && !exito ? msg("boAltaTitulo") : "Ingresar"}>
      <Ayuda>
        Acceso solo para el equipo. Los campos con <span className="req">*</span> son obligatorios.
      </Ayuda>
      <form action={p.accion} onSubmit={p.alEnviar} noValidate style={estiloFormulario} aria-busy={cargando}>
        <input type="hidden" name="next" value={p.destino} />
        <input type="hidden" name="paso" value={paso} />
        {paso === "alta" && p.alta && <input type="hidden" name="factorId" value={p.alta.factorId} />}
        {/* Regiones vivas: el lector de pantalla anuncia el resultado apenas aparece. */}
        {exito && (
          <MensajeExito>
            {`${p.nombre ? `Listo, ${p.nombre}.` : "Listo."} Te llevamos al panel… `}
            <a href={p.destino} className="lnk">
              Ir ahora
            </a>
          </MensajeExito>
        )}
        {p.aviso === "contrasena" && !exito && (
          <MensajeExito>Cambiaste tu contraseña. Ingresá de nuevo con la contraseña nueva.</MensajeExito>
        )}
        {p.error === "servidor" && !cargando && (
          <AlertaError
            titulo="No pudimos conectarnos"
            texto="Es un problema nuestro. Probá de nuevo en unos segundos."
            accion={
              <button type="button" onClick={p.alReintentar} style={estiloReintentar}>
                Reintentar
              </button>
            }
          />
        )}
        {p.error === "credenciales" && !cargando && <MensajeError>{msgCredencialesBo(p.restantes)}</MensajeError>}
        {p.error === "limite" && !cargando && <MensajeError>{msg("demasiadosIntentos")}</MensajeError>}
        {p.error === "codigo" && !cargando && <MensajeError>{msg("boCodigoIncorrecto")}</MensajeError>}
        {!exito && paso === "credenciales" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <CampoBo
              id="le"
              etiqueta="Email"
              nombre="email"
              tipo="email"
              autoComplete="username"
              placeholder="nombre@vacamuerta.co"
              valor={p.email}
              error={errores.email}
            />
            <CampoBo
              id="lp"
              etiqueta="Contraseña"
              nombre="contrasena"
              tipo="password"
              autoComplete="current-password"
              error={errores.contrasena}
            />
          </div>
        )}
        {!exito && conCodigo && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {paso === "verificacion" ? (
              <p style={{ margin: "0", fontSize: "14px" }}>Escribí el código de 6 dígitos de tu app de autenticación.</p>
            ) : (
              <AltaFactor alta={p.alta} />
            )}
            <CampoBo
              id="lc"
              etiqueta="Código de verificación"
              nombre="codigo"
              autoComplete="one-time-code"
              placeholder="000000"
              inputMode="numeric"
              maxLength={6}
              claseInput="num"
              estiloInput={estiloCodigo}
              error={errores.codigo}
            />
          </div>
        )}
        <BotonBo ocupado={cargando} deshabilitado={exito}>
          {etiquetaBoton}
        </BotonBo>
      </form>
      <Ayuda>
        ¿Perdiste el acceso?{" "}
        <a className="lnk" href={p.rutaRecuperar}>
          Recuperá tu contraseña
        </a>
        . La verificación en dos pasos se restablece desde la cuenta del otro administrador.
      </Ayuda>
    </TarjetaBo>
  );
}

/**
 * Primera vez: el QR y la clave del factor recién creado (pantalla que el diseño no trae; textos
 * aprobados en `mensajes.ts`, marcados «Propio»). El QR es un SVG en un data URI (la CSP lo permite).
 */
function AltaFactor({ alta }: { alta?: { factorId: string; qr: string; secret: string } }) {
  if (!alta) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <Parrafo>{msg("boAltaTexto")}</Parrafo>
      {/* eslint-disable-next-line @next/next/no-img-element -- SVG en data URI: no hay nada que optimizar. */}
      <img
        src={alta.qr}
        alt={msg("boAltaQr")}
        width={168}
        height={168}
        style={{ alignSelf: "center", background: "var(--vm-on-dark)", border: "1px solid var(--vm-line)", borderRadius: "8px", padding: "8px" }}
      />
      <Ayuda>{msg("boAltaClave")}</Ayuda>
      <code
        className="num"
        style={{
          display: "block",
          padding: "10px 12px",
          background: "var(--vm-mist)",
          border: "1px solid var(--vm-line)",
          borderRadius: "6px",
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: "14px",
          letterSpacing: ".08em",
          wordBreak: "break-all",
          userSelect: "all",
        }}
      >
        {alta.secret}
      </code>
    </div>
  );
}
