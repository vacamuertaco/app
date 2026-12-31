import Link from "next/link";
import { EncabezadoPagina } from "@vm/ui/diseno";
import { EMAIL_CONTACTO } from "@/lib/contacto/destino";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";
import type { ConfigRecaptcha } from "../_contactos/recaptcha-cliente";
import { FormularioContacto } from "./FormularioContacto";
import type { EstadoContacto } from "./acciones";

/**
 * Contacto (docs/design/vacamuerta-diseno/pantallas/Contacto.dc.html). Desvíos por pedido del fundador
 * (T104): el correo es contacto@ y no van «Horario de atención» ni «Tiempo de respuesta», que el diseño
 * trae «A definir».
 */
export function VistaContacto({
  estadoInicial,
  recaptcha = null,
}: {
  estadoInicial?: EstadoContacto;
  recaptcha?: ConfigRecaptcha | null;
}) {
  return (
    <EstructuraSitio pantalla="contacto">
      <EncabezadoPagina Enlace={Link} migas="Contacto" titulo="Contacto">
        <p
          style={{
            fontSize: "17px",
            lineHeight: "1.55",
            color: "rgba(255,255,255,.94)",
            marginTop: "10px",
            maxWidth: "720px",
          }}
        >
          Escribinos por consultas, problemas con tu cuenta o pagos. Si querés reportar un aviso, usá el enlace
          «Denunciar» al pie de cada aviso.
        </p>{" "}
      </EncabezadoPagina>{" "}
      <main
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "56px 24px 80px",
          display: "flex",
          flexWrap: "wrap",
          gap: "32px",
          alignItems: "flex-start",
        }}
        className="vm-w1268"
      >
        {" "}
        <section
          aria-labelledby="h-form"
          style={{
            flex: "999 1 560px",
            minWidth: "0",
            border: "1px solid var(--vm-on-dark-muted)",
            borderRadius: "12px",
            background: "var(--vm-on-dark)",
            padding: "24px",
          }}
        >
          {" "}
          <FormularioContacto estadoInicial={estadoInicial} recaptcha={recaptcha} />{" "}
        </section>{" "}
        <aside style={{ flex: "1 1 320px", maxWidth: "400px", display: "flex", flexDirection: "column", gap: "16px" }}>
          {" "}
          <section style={{ borderRadius: "12px", padding: "24px", background: "var(--vm-mist)", border: "0" }}>
            <h2
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "19px",
                color: "var(--vm-ink)",
              }}
            >
              Soporte
            </h2>
            <dl style={{ margin: "12px 0 0", display: "flex", flexDirection: "column", gap: "10px", fontSize: "15px" }}>
              <div>
                <dt style={{ color: "var(--vm-slate)", fontSize: "13px" }}>Email</dt>
                <dd style={{ margin: "0", fontWeight: "600" }}>{EMAIL_CONTACTO}</dd>
              </div>
            </dl>
          </section>{" "}
          <section
            style={{
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              background: "var(--vm-on-dark)",
              padding: "24px",
            }}
          >
            <h2
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "19px",
                color: "var(--vm-ink)",
              }}
            >
              Antes de escribir
            </h2>
            <ul
              style={{
                margin: "10px 0 0",
                paddingLeft: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                fontSize: "15px",
                lineHeight: "1.5",
              }}
            >
              <li>
                <Link className="lnk" href="/preguntas-frecuentes">
                  Preguntas frecuentes
                </Link>
              </li>
              <li>
                <a className="lnk" href="/denunciar">
                  Reportar un aviso
                </a>
              </li>
              <li>
                <Link className="lnk" href="/como-funciona">
                  Cómo funciona y planes
                </Link>
              </li>
            </ul>
          </section>{" "}
        </aside>{" "}
      </main>
    </EstructuraSitio>
  );
}
