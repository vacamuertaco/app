import type { FormEventHandler, MouseEventHandler } from "react";
import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import { msg } from "@vm/validacion";
import {
  Ayuda,
  BotonBo,
  CampoBo,
  MensajeError,
  MensajeExito,
  TarjetaBo,
  estiloFormulario,
} from "./piezas";

export interface PropsVistaIngreso {
  /** inicial: formulario · cargando: enviando · exito: ingresó y lo llevamos al panel. */
  fase: "inicial" | "cargando" | "exito";
  email?: string;
  /** Errores de validación por campo (`email`, `contrasena`). */
  errores?: Partial<Record<"email" | "contrasena", string>>;
  /** credenciales: no coinciden · limite: demasiados intentos · servidor: no pudimos conectarnos. */
  error?: "credenciales" | "limite" | "servidor";
  /** Primer nombre para «Listo, Ana»; sin él, «Listo». */
  nombre?: string | null;
  /** Destino del enlace «Ir ahora» y del `next` oculto del formulario. */
  destino: string;
  rutaRecuperar: string;
  /** Aviso de arriba (volvió de cambiar la contraseña). */
  aviso?: "contrasena";
  accion?: (datos: FormData) => void;
  alEnviar?: FormEventHandler<HTMLFormElement>;
  alReintentar?: MouseEventHandler<HTMLButtonElement>;
}

/**
 * Ingresar al BackOffice (BO-01, BOLogin.dc.html). Presentacional: no sabe de acciones del servidor;
 * `FormIngreso` le pasa el estado. Los estados del prototipo: con datos, error de validación,
 * credenciales incorrectas, cargando, error de servidor y éxito. El paso de verificación en dos
 * pasos del prototipo no está: es una decisión pendiente (docs/design/.../PENDIENTES.md).
 */
export function VistaIngreso(p: PropsVistaIngreso) {
  const errores = p.errores ?? {};
  const cargando = p.fase === "cargando";
  const exito = p.fase === "exito";
  return (
    <TarjetaBo id="t-ingresar" titulo="Ingresar">
      <Ayuda>
        Acceso solo para el equipo. Los campos con <span className="req">*</span> son obligatorios.
      </Ayuda>
      <form action={p.accion} onSubmit={p.alEnviar} noValidate style={estiloFormulario} aria-busy={cargando}>
        <input type="hidden" name="next" value={p.destino} />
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
        {p.error === "credenciales" && !cargando && <MensajeError>{msg("boCredenciales")}</MensajeError>}
        {p.error === "limite" && !cargando && <MensajeError>{msg("demasiadosIntentos")}</MensajeError>}
        {!exito && (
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
        <BotonBo ocupado={cargando} deshabilitado={exito}>
          {cargando ? "Verificando…" : "Ingresar"}
        </BotonBo>
      </form>
      <Ayuda>
        ¿Perdiste el acceso?{" "}
        <a className="lnk" href={p.rutaRecuperar}>
          Recuperá tu contraseña
        </a>
        .
      </Ayuda>
    </TarjetaBo>
  );
}
