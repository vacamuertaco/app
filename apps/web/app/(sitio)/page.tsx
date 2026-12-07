import { crearClienteServidor } from "@vm/db/next";
import { EstructuraSitio } from "./_componentes/EstructuraSitio";

export default async function Home() {
  // Las secciones son DATOS: agregar una no requiere tocar código.
  const db = await crearClienteServidor();
  const { data: secciones } = db ? await db.from("seccion").select("slug, nombre").order("orden") : { data: null };

  return (
    <EstructuraSitio pantalla="main">
      <section style={{ maxWidth: "1268px", margin: "0 auto", padding: "0 24px 48px" }}>
        <h1
          style={{
            marginBlock: "32px 8px",
            fontFamily: "var(--vm-font-display)",
            fontWeight: "800",
            fontSize: "32px",
            letterSpacing: "-0.02em",
          }}
        >
          Vaca Muerta, en un solo lugar
        </h1>
        <p style={{ color: "var(--vm-slate)", maxWidth: "40rem" }}>
          Empleos, inmuebles, vehículos y servicios de la región.
        </p>

        {secciones && secciones.length > 0 ? (
          <ul
            aria-label="Secciones"
            style={{
              listStyle: "none",
              padding: 0,
              display: "grid",
              gap: "16px",
              gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))",
            }}
          >
            {secciones.map((s) => (
              <li
                key={s.slug}
                style={{
                  padding: "24px",
                  border: "1px solid var(--vm-line)",
                  borderRadius: "var(--vm-radius-lg)",
                  background: "var(--vm-surface)",
                }}
              >
                <strong>{s.nombre}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" style={{ color: "var(--vm-slate)" }}>
            Las secciones no están disponibles en este momento.
          </p>
        )}
      </section>
    </EstructuraSitio>
  );
}
