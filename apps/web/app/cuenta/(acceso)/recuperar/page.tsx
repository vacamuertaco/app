import type { Metadata } from "next";
import { Recuperacion } from "../../_componentes/Recuperacion";
import { MAILTO_SOPORTE } from "../../_componentes/enlaces";

export const metadata: Metadata = { title: "Recuperá tu contraseña" };

export default function Recuperar() {
  return (
    <div className="vm-estado">
      <div className="vm-estado__columna">
        <Recuperacion rutaIngresar="/cuenta/ingresar" />
        <p>
          ¿Necesitás ayuda?{" "}
          <a className="vm-enlace" href={MAILTO_SOPORTE}>
            Escribinos
          </a>
        </p>
      </div>
    </div>
  );
}
