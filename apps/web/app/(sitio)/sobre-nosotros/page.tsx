import Link from "next/link";
import type { Metadata } from "next";
import { EncabezadoPagina } from "@vm/ui/diseno";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";

export const metadata: Metadata = {
  title: "Sobre vacamuerta.co",
  description: "Un sitio de avisos clasificados para la cuenca de Vaca Muerta.",
};

/** Sobre vacamuerta.co (docs/design/vacamuerta-diseno/pantallas/SobreNosotros.dc.html). */
export default function SobreNosotros() {
  return (
    <EstructuraSitio pantalla="sobre-nosotros">
      <EncabezadoPagina Enlace={Link} migas="Sobre vacamuerta.co" titulo="Sobre vacamuerta.co">
        <p
          style={{
            fontSize: "17px",
            lineHeight: "1.55",
            color: "rgba(255,255,255,.94)",
            marginTop: "10px",
            maxWidth: "720px",
          }}
        >
          Un sitio de avisos clasificados para la cuenca de Vaca Muerta.
        </p>{" "}
      </EncabezadoPagina>{" "}
      <main
        style={{
          maxWidth: "820px",
          margin: "0 auto",
          padding: "56px 24px 80px",
          display: "flex",
          flexDirection: "column",
          gap: "40px",
        }}
      >
        {" "}
        <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              letterSpacing: "-0.015em",
              color: "var(--vm-deep-teal)",
              fontSize: "24px",
            }}
          >
            Qué es
          </h2>
          <p style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)" }}>
            vacamuerta.co reúne en un solo lugar avisos de empleo, inmuebles, vehículos y servicios de la zona. Lo usan
            personas que viven o se mudan a la cuenca y empresas que buscan personal, alojamiento, vehículos o
            proveedores.
          </p>
        </section>{" "}
        <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              letterSpacing: "-0.015em",
              color: "var(--vm-deep-teal)",
              fontSize: "24px",
            }}
          >
            Qué cubre
          </h2>
          <ul
            style={{
              margin: "0",
              paddingLeft: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              fontSize: "16px",
              lineHeight: "1.6",
              color: "var(--vm-slate)",
            }}
          >
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Empleos:</strong> puestos en la industria y fuera de ella.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Inmuebles:</strong> alquiler mensual, alquiler temporario y
              venta.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Vehículos:</strong> venta y alquiler.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Servicios:</strong> oficios, profesionales y servicios para
              empresas.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Notas:</strong> guías y novedades útiles para la zona, con su
              fuente.
            </li>
          </ul>
          <p style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)" }}>Cubre estas localidades:</p>
          <ul
            style={{
              margin: "0",
              paddingLeft: "20px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              fontSize: "16px",
              lineHeight: "1.6",
              color: "var(--vm-slate)",
            }}
          >
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Neuquén:</strong> Añelo, Rincón de los Sauces, San Patricio del
              Chañar, Neuquén Capital, Centenario, Plottier, Senillosa, Cutral Co, Plaza Huincul, Aguada San Roque,
              Octavio Pico, Buta Ranquil, Barrancas, Chos Malal, Zapala.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Río Negro:</strong> Catriel, Cinco Saltos, Contralmirante
              Cordero, Barda del Medio, Cipolletti, Allen, General Roca, Campo Grande.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>Mendoza:</strong> Malargüe, San Rafael.
            </li>
            <li>
              <strong style={{ color: "var(--vm-ink)" }}>La Pampa:</strong> 25 de Mayo, Puelén.
            </li>
          </ul>
        </section>{" "}
        <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              letterSpacing: "-0.015em",
              color: "var(--vm-deep-teal)",
              fontSize: "24px",
            }}
          >
            Quién lo opera
          </h2>
          <p style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)" }}>
            Lo opera Dibrand LLC. Es un sitio independiente y no oficial: no representa a ninguna empresa, organismo ni
            gobierno. La información de los avisos la cargan sus anunciantes. No es asesoramiento de inversión, legal ni
            contable.
          </p>
        </section>{" "}
        <section style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              letterSpacing: "-0.015em",
              color: "var(--vm-deep-teal)",
              fontSize: "24px",
            }}
          >
            Cómo contactarnos
          </h2>
          <p style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)" }}>
            Escribinos desde la página de&#32;
            <Link className="lnk" href="/contacto">
              Contacto
            </Link>
            . Si ves un aviso sospechoso,&#32;
            <Link className="lnk" href="/denunciar">
              reportalo
            </Link>
            .
          </p>
        </section>{" "}
      </main>
    </EstructuraSitio>
  );
}
