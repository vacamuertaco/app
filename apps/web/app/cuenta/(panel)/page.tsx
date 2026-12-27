import type { Metadata } from "next";
import { resumirAvisos } from "@/lib/avisos/resumen";
import { ultimosInteresados } from "@/lib/contactos/interesados";
import { aFila } from "@/lib/contactos/interesados-vista";
import { contextoPanel } from "../_lib/panel";
import { EstructuraPanel } from "../_vistas/EstructuraPanel";
import { ResumenPanel } from "../_vistas/ResumenPanel";
import { BotonPublicar } from "../_vistas/BotonPublicar";

export const metadata: Metadata = { title: "Panel de control" };

/**
 * Panel de control (Panel.dc.html). proxy.ts ya redirige sin sesión; contextoPanel es la segunda
 * barrera (y la que vale si el proxy no corrió, por ejemplo en un prefetch).
 */
export default async function Panel() {
  const c = await contextoPanel("/cuenta");
  const ahora = new Date();
  const ultimos = (await ultimosInteresados(c.db)).map((i) => aFila(i, ahora));
  return (
    <EstructuraPanel
      {...c.barra}
      actual="panel"
      saludo={`Hola, ${c.nombre}`}
      bajada={
        <>
          <p style={{ fontSize: "16px", color: "var(--vm-slate)", marginTop: "4px" }}>Este es el resumen de tus avisos.</p>{" "}
        </>
      }
      accionesEncabezado={
        <>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {" "}
            <BotonPublicar />{" "}
          </div>{" "}
        </>
      }
    >
      <ResumenPanel {...resumirAvisos(c.avisos ?? [], c.secciones)} interesados={{ nuevos: c.barra.interesados, ultimos }} />
    </EstructuraPanel>
  );
}
