import { Encabezado } from "../../../_vistas/moderacion/Encabezado";
import { EsqueletoListado } from "../../../_vistas/notas/EstadoCargando";

/** Estado «cargando» de BOPublicaciones. */
export default function CargandoPublicaciones() {
  return (
    <>
      <Encabezado de="publicaciones" />
      <EsqueletoListado />
    </>
  );
}
