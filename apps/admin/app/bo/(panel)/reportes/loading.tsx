import { Encabezado } from "../../../_vistas/moderacion/Encabezado";
import { EsqueletoListado } from "../../../_vistas/notas/EstadoCargando";

/** Estado «cargando» de BOReportes. */
export default function CargandoReportes() {
  return (
    <>
      <Encabezado de="reportes" />
      <EsqueletoListado />
    </>
  );
}
