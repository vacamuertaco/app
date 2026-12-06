import Link from "next/link";

/** Panel de marca de Ingresar / Crear cuenta (diseño Acceso). */
export function PanelMarca() {
  return (
    <section className="vm-acceso__marca" aria-labelledby="t-marca">
      <div className="vm-acceso__marca-texto">
        <p className="vm-acceso__etiqueta">Cuenta de anunciante</p>
        <h2 id="t-marca">Publicá y gestioná tus avisos en un solo lugar.</h2>
        <p>
          Con tu cuenta administrás tus avisos de todas las categorías, recibís a los interesados y llevás el control de
          tus pagos.
        </p>
        <ul>
          <li>Publicá en Empleos, Inmuebles, Vehículos o Servicios.</li>
          <li>Mirá el estado de cada aviso: activo, pausado o vencido.</li>
          <li>Respondé a los interesados por email o WhatsApp desde tu panel.</li>
          <li>Los avisos Simple son gratis. Destacado y Premium se pagan una sola vez por aviso.</li>
        </ul>
        <p>
          ¿Solo querés buscar o consultar avisos? No necesitás cuenta. <Link href="/">Ir a buscar</Link>
        </p>
      </div>
    </section>
  );
}
