import { Contenedor } from "./Contenedor";
import type { EnlaceNav } from "./Cabecera";

export function Pie({ enlaces = [], anio }: { enlaces?: readonly EnlaceNav[]; anio: number }) {
  return (
    <footer className="vm-pie">
      <Contenedor className="vm-pie__fila">
        <small>© {anio} vacamuerta.co</small>
        {enlaces.length > 0 && (
          <nav aria-label="Pie" className="vm-pie__nav">
            {enlaces.map((e) => (
              <a key={e.href} href={e.href}>
                {e.etiqueta}
              </a>
            ))}
          </nav>
        )}
      </Contenedor>
    </footer>
  );
}
