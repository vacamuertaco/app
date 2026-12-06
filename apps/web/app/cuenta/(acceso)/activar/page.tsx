import type { Metadata } from "next";
import { Boton, Pasos } from "@vm/ui";
import { leerPendiente } from "@/lib/cuenta/cookies";
import { EsperaActivacion } from "../../_componentes/EsperaActivacion";
import { FormularioReenvio } from "../../_componentes/FormularioReenvio";
import { URL_GMAIL, esGmail } from "../../_componentes/enlaces";

export const metadata: Metadata = { title: "Activá tu cuenta" };

export default async function Activar() {
  const pendiente = await leerPendiente();
  return (
    <div className="vm-estado">
      <section className="vm-estado__columna" aria-labelledby="t-activar">
        <p className="vm-estado__codigo">Paso 2 de 2</p>
        <Pasos pasos={["Tus datos", "Activar email"]} actual={1} />
        <h1 id="t-activar" className="vm-titulo">
          Activá tu cuenta desde tu email
        </h1>
        <p>
          Te mandamos un link de activación. Abrilo desde el mismo dispositivo o desde otro: esta página se actualiza sola
          cuando actives la cuenta.
        </p>
        {pendiente ? (
          <>
            <div className="vm-tarjeta">
              <p>
                Lo enviamos a <strong>{pendiente.email}</strong>
              </p>
              <div className="vm-acciones">
                <a className="vm-enlace" href="/cuenta/crear">
                  Corregir email
                </a>
                {esGmail(pendiente.email) && (
                  <Boton href={URL_GMAIL} variante="contorno">
                    Abrir Gmail
                  </Boton>
                )}
              </div>
            </div>
            <EsperaActivacion consultar={Boolean(pendiente.id)} />
          </>
        ) : (
          <FormularioReenvio email="" />
        )}
        <h2 className="vm-titulo vm-titulo--chico">¿No lo encontrás? Revisá esto</h2>
        <ul className="vm-lista-consejos">
          <li>Buscá en Spam o en la pestaña Promociones.</li>
          <li>
            Llega desde <strong>no-responder@vacamuerta.co</strong>. Agregalo a tus contactos.
          </li>
          <li>Puede tardar hasta 5 minutos.</li>
          <li>
            El link vence en 24 horas. Si venció, pedí uno nuevo con «Reenviar el email» (podés pedirlo cada 60
            segundos).
          </li>
        </ul>
      </section>
    </div>
  );
}
