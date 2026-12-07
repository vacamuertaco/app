import type { Metadata } from "next";
import { PantallaError } from "../_vistas/PantallaError";
import { leerVuelta, textosMantenimiento } from "@/lib/mantenimiento";

export const metadata: Metadata = {
  title: "Mantenimiento programado",
  robots: { index: false, follow: false },
};

/**
 * Mantenimiento programado (pantallas/Mantenimiento.dc.html → Error con tipo="mantenimiento").
 * La hora de vuelta sale de MANTENIMIENTO_VUELVE (ISO 8601). Esta página no activa ningún modo
 * mantenimiento: solo es la pantalla a la que se redirigirá cuando exista ese interruptor.
 */
export default function Mantenimiento() {
  return (
    <PantallaError
      tipo="mantenimiento"
      mantenimiento={textosMantenimiento(leerVuelta(process.env.MANTENIMIENTO_VUELVE))}
    />
  );
}
