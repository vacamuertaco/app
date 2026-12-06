import type { Metadata } from "next";
import { Boton } from "@vm/ui";
import { destinoSeguro } from "@vm/validacion";
import { conSiguiente } from "../../_componentes/enlaces";

export const metadata: Metadata = { title: "Tu sesión se cerró" };

export default async function SesionExpirada({ searchParams }: PageProps<"/cuenta/sesion-expirada">) {
  const siguiente = destinoSeguro((await searchParams).next);
  return (
    <div className="vm-estado">
      <section className="vm-estado__columna" aria-labelledby="t-sesion">
        <p className="vm-estado__codigo">Sesión vencida</p>
        <h1 id="t-sesion" className="vm-titulo">
          Tu sesión se cerró
        </h1>
        <p>
          Por seguridad, cerramos la sesión después de un tiempo sin actividad. Volvé a ingresar para seguir donde
          estabas.
        </p>
        <div className="vm-acciones">
          <Boton href={conSiguiente("/cuenta/ingresar", siguiente)} grande>
            Volver a ingresar
          </Boton>
          <Boton href="/" variante="contorno" grande>
            Ir al inicio
          </Boton>
        </div>
      </section>
    </div>
  );
}
