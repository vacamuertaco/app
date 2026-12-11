"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import {
  esquemaCambiarContrasena,
  esquemaCodigoBo,
  esquemaNuevaContrasena,
  msg,
  validar,
  type ErroresPorCampo,
} from "@vm/validacion";
import { cambiarContrasena } from "../_acciones/contrasena";
import { guardarNuevaContrasena } from "../_acciones/recuperacion";
import type { EstadoContrasena } from "../_acciones/tipos";
import { Ayuda, BotonBo, CampoBo, MensajeError, Parrafo, TarjetaBo, estiloFormulario } from "./piezas";

const INICIAL: EstadoContrasena = { estado: "inicial" };
const VENCIDO: EstadoContrasena = { estado: "vencido" };

/** Reglas de la contraseña, las mismas del servidor (`contrasenaCumpleReglas`): 8+, número y letra. */
function Reglas({ valor }: { valor: string }) {
  const reglas = [
    { ok: valor.length >= 8, etiqueta: "Al menos 8 caracteres" },
    { ok: /\d/.test(valor), etiqueta: "Al menos un número" },
    { ok: /[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(valor), etiqueta: "Al menos una letra" },
  ];
  return (
    <ul id="reglas" aria-label="Requisitos de la contraseña" style={{ listStyle: "none", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
      {reglas.map((r) => (
        <li
          key={r.etiqueta}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "14px",
            fontWeight: "600",
            color: r.ok ? "var(--vm-deep-teal)" : "var(--vm-slate)",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              flex: "0 0 22px",
              height: "22px",
              borderRadius: "50%",
              fontSize: "12px",
              fontWeight: "800",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              background: r.ok ? "var(--vm-mint)" : "var(--vm-mist)",
              color: r.ok ? "var(--vm-deep-teal)" : "var(--vm-slate)",
            }}
          >
            {r.ok ? "✓" : "•"}
          </span>
          {r.etiqueta}
          <span className="sr">{r.ok ? " (cumplido)" : " (pendiente)"}</span>
        </li>
      ))}
    </ul>
  );
}

interface Props {
  /** nueva: viene del link del email · cambiar: con la sesión abierta (pide la actual). */
  modo: "nueva" | "cambiar";
  email?: string | null;
  rutaIngresar: string;
  rutaPedir: string;
  /** El link ya venció o no es válido (la página lo sabe antes de mostrar el formulario). */
  vencido?: boolean;
  /** Con la verificación en dos pasos activa, el link solo no alcanza: también se pide el código. */
  requiereCodigo?: boolean;
}

/**
 * Contraseña nueva (después del link del email) o «Cambiar contraseña» con la sesión abierta.
 * Textos de RecuperarContrasena.dc.html. Al guardar se cierra la sesión en todos los dispositivos.
 */
export function FormContrasena({ modo, email, rutaIngresar, rutaPedir, vencido, requiereCodigo }: Props) {
  const cambiar = modo === "cambiar";
  const [estado, enviar, pendiente] = useActionState(
    cambiar ? cambiarContrasena : guardarNuevaContrasena,
    vencido ? VENCIDO : INICIAL,
  );
  const [erroresCliente, setErroresCliente] = useState<ErroresPorCampo | null>(null);
  const [ver, setVer] = useState(false);
  const [escrita, setEscrita] = useState("");

  // Si el código ya se verificó y falló otra cosa, no hace falta pedirlo de nuevo.
  const pideCodigo = Boolean(requiereCodigo) && !estado.codigoOk;
  const hayErrores = Boolean(erroresCliente) || Boolean(estado.errores);
  useEffect(() => {
    if (hayErrores) document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [hayErrores, erroresCliente, estado]);

  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const f = new FormData(e.currentTarget);
    const entrada = { actual: f.get("actual"), contrasena: f.get("contrasena"), repetir: f.get("repetir") };
    const r = cambiar ? validar(esquemaCambiarContrasena, entrada) : validar(esquemaNuevaContrasena, entrada);
    const c = pideCodigo ? validar(esquemaCodigoBo, { codigo: f.get("codigo") }) : null;
    if (!r.ok || (c && !c.ok)) {
      e.preventDefault();
      setErroresCliente({ ...(r.ok ? {} : r.errores), ...(c && !c.ok ? c.errores : {}) });
      return;
    }
    setErroresCliente(null);
  }

  if (estado.estado === "exito") {
    return (
      <TarjetaBo id="t-ok" titulo="Listo, cambiaste tu contraseña">
        <div role="status" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <Parrafo>
            Ya podés ingresar con la contraseña nueva. Por seguridad, cerramos la sesión en tus otros dispositivos.
          </Parrafo>
        </div>
        <a href={rutaIngresar} style={{ ...botonEnlace }}>
          Ingresar
        </a>
      </TarjetaBo>
    );
  }
  if (estado.estado === "vencido") {
    return (
      <TarjetaBo id="t-venc" titulo="Este link venció o no es válido">
        <Parrafo>
          Los links para cambiar la contraseña duran 1 hora y sirven una sola vez. Pedí uno nuevo y usalo apenas te
          llegue.
        </Parrafo>
        <a href={rutaPedir} style={{ ...botonEnlace }}>
          Pedir otro link
        </a>
        <Ayuda>
          <a className="lnk" href={rutaIngresar}>
            Volver a Ingresar
          </a>
        </Ayuda>
      </TarjetaBo>
    );
  }

  const errores = erroresCliente ?? estado.errores ?? {};
  const tipo = ver ? "text" : "password";
  return (
    <TarjetaBo id="t-nueva" titulo={cambiar ? msg("boCambiarTitulo") : "Creá una contraseña nueva"}>
      {!cambiar && email && (
        <Parrafo>
          Para la cuenta <strong>{email}</strong>.
        </Parrafo>
      )}
      {cambiar && <Parrafo>{msg("boCambiarAviso")}</Parrafo>}
      <form action={enviar} onSubmit={alEnviar} noValidate style={estiloFormulario} aria-busy={pendiente}>
        {estado.estado === "error" && (
          <AlertaError
            titulo="No pudimos guardar la contraseña"
            texto={cambiar ? "Probá de nuevo en unos segundos." : "Tu link sigue vigente. Probá de nuevo en unos segundos."}
            accion={
              <button type="submit" style={estiloReintentar}>
                Reintentar
              </button>
            }
          />
        )}
        {(erroresCliente || estado.error) && (
          <MensajeError>{erroresCliente ? msg("revisarCampos") : estado.error}</MensajeError>
        )}
        {pideCodigo && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <p style={{ margin: "0", fontSize: "14px" }}>Escribí el código de 6 dígitos de tu app de autenticación.</p>
            <CampoBo
              id="pc"
              etiqueta="Código de verificación"
              nombre="codigo"
              autoComplete="one-time-code"
              placeholder="000000"
              inputMode="numeric"
              maxLength={6}
              claseInput="num"
              estiloInput={{ letterSpacing: ".3em", fontFamily: "'IBM Plex Mono', monospace" }}
              error={errores.codigo}
            />
          </div>
        )}
        {cambiar && (
          <CampoBo
            id="pa"
            etiqueta={msg("boContrasenaActualEtiqueta")}
            nombre="actual"
            tipo={tipo}
            autoComplete="current-password"
            error={errores.actual}
          />
        )}
        <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <span className="lbl">
            Contraseña nueva{" "}
            <span className="req" aria-hidden="true">
              *
            </span>
            <span className="sr"> (obligatorio)</span>
          </span>
          <input
            className="fld"
            name="contrasena"
            type={tipo}
            autoComplete="new-password"
            onChange={(e) => setEscrita(e.target.value)}
            aria-invalid={errores.contrasena ? "true" : "false"}
            aria-describedby={errores.contrasena ? "e-pn reglas" : "reglas"}
          />
          {errores.contrasena && (
            <p id="e-pn" className="ferr">
              <span>{errores.contrasena}</span>
            </p>
          )}
        </label>
        <Reglas valor={escrita} />
        <CampoBo
          id="pr"
          etiqueta="Repetí la contraseña"
          nombre="repetir"
          tipo={tipo}
          autoComplete="new-password"
          error={errores.repetir}
        />
        <label className="opt">
          <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} />
          Mostrar las contraseñas
        </label>
        <BotonBo ocupado={pendiente}>{pendiente ? "Guardando…" : "Guardar contraseña"}</BotonBo>
      </form>
      {!cambiar && (
        <Ayuda>
          <a className="lnk" href={rutaIngresar}>
            Volver a Ingresar
          </a>
        </Ayuda>
      )}
    </TarjetaBo>
  );
}

const botonEnlace = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "0 14px",
  borderRadius: "6px",
  font: "inherit",
  fontWeight: "700",
  textDecoration: "none",
  border: "0",
  background: "var(--vm-deep-teal)",
  color: "var(--vm-on-dark)",
  minHeight: "48px",
  fontSize: "15px",
} as const;
