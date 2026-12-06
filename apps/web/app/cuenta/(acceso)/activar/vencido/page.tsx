import type { Metadata } from "next";
import { leerPendiente } from "@/lib/cuenta/cookies";
import { FormularioReenvio } from "../../../_componentes/FormularioReenvio";

export const metadata: Metadata = { title: "El link de activación venció" };

export default async function ActivacionVencida() {
  const pendiente = await leerPendiente();
  return (
    <div className="vm-estado">
      <section className="vm-estado__columna" aria-labelledby="t-vencido">
        <h1 id="t-vencido" className="vm-titulo">
          El link de activación venció
        </h1>
        <p>Los links de activación duran 24 horas. Pedí uno nuevo: te lo mandamos al mismo email.</p>
        <FormularioReenvio email={pendiente?.email ?? ""} />
        <p>
          ¿Ya activaste la cuenta?{" "}
          <a className="vm-enlace" href="/cuenta/ingresar">
            Ingresar
          </a>
        </p>
      </section>
    </div>
  );
}
