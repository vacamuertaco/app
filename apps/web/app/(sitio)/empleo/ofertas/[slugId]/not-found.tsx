import { FichaNoDisponible } from "./VistaFichaEmpleo";

/** El aviso no existe, no es público (pausado, vencido, dado de baja) o la URL no es válida: 404. */
export default function AvisoNoDisponible() {
  return <FichaNoDisponible />;
}
