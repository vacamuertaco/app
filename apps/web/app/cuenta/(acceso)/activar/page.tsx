import type { Metadata } from "next";
import { leerPendiente } from "@/lib/cuenta/cookies";
import { MAILTO_SOPORTE, URL_GMAIL, esGmail } from "../../_lib/enlaces";
import { Activacion } from "../../_vistas/Activacion";
import { ActivacionVencida } from "../../_vistas/ActivacionVencida";

export const metadata: Metadata = { title: "Activá tu cuenta" };

/** Paso 2 de 2: «Activá tu cuenta desde tu email». Sin la cookie de activación pendiente no hay a quién reenviar: se pide el email. */
export default async function Activar() {
  const pendiente = await leerPendiente();
  if (!pendiente) return <ActivacionVencida />;
  return (
    <Activacion
      paso="email"
      email={pendiente.email}
      consultar={Boolean(pendiente.id)}
      urlGmail={esGmail(pendiente.email) ? URL_GMAIL : null}
      mailtoAyuda={MAILTO_SOPORTE}
    />
  );
}
