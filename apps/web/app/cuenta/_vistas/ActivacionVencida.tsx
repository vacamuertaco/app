import { leerPendiente } from "@/lib/cuenta/cookies";
import { MAILTO_SOPORTE, URL_GMAIL, esGmail } from "../_lib/enlaces";
import { Activacion } from "./Activacion";

/** «El link de activación venció»: con la cookie de activación pendiente conocemos el email; si no, se pide. */
export async function ActivacionVencida() {
  const pendiente = await leerPendiente();
  const email = pendiente?.email ?? null;
  return (
    <Activacion
      paso="vencido"
      email={email}
      urlGmail={email && esGmail(email) ? URL_GMAIL : null}
      mailtoAyuda={MAILTO_SOPORTE}
    />
  );
}
