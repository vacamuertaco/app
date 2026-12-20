import type { Metadata } from "next";
import { diaEnArgentina, fechaCorta } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { leerVigenciaSimple } from "@/lib/configuracion/datos";
import { FormConfiguracion } from "@/app/_vistas/configuracion/FormConfiguracion";

export const metadata: Metadata = { title: "Configuración" };

/** BackOffice › Configuración (BOConfiguracion). Solo SuperAdmin; el valor se lee en el servidor. */
export default async function PaginaConfiguracion() {
  const { usuario } = await exigirBackoffice();
  const v = await leerVigenciaSimple(usuario.id);
  return (
    <FormConfiguracion
      dias={v.dias}
      simplesVigentes={v.simplesVigentes}
      ultimoCambio={
        v.ultimoCambio
          ? {
              fecha: fechaCorta(diaEnArgentina(v.ultimoCambio.en)),
              por: v.ultimoCambio.por,
              antes: v.ultimoCambio.antes,
              despues: v.ultimoCambio.despues,
            }
          : null
      }
    />
  );
}
