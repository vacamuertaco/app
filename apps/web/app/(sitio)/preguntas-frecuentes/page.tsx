import Link from "next/link";
import type { Metadata } from "next";
import { EncabezadoPagina } from "@vm/ui/diseno";
import { msgCon } from "@vm/validacion";
import { leerDiasSimple } from "@/lib/avisos/vigencia";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";

export const metadata: Metadata = {
  title: "Preguntas frecuentes",
  description:
    "Cómo buscar y publicar empleos, inmuebles, vehículos y servicios en la cuenca de Vaca Muerta: precios, pagos, tipos de aviso y consejos de seguridad.",
};

/** Preguntas frecuentes (docs/design/vacamuerta-diseno/pantallas/PreguntasFrecuentes.dc.html). */
export default async function PreguntasFrecuentes() {
  // T109: el Simple dura lo que diga BackOffice › Configuración (se refresca al cambiarlo).
  const diasSimple = await leerDiasSimple();
  return (
    <EstructuraSitio pantalla="preguntas-frecuentes">
      <EncabezadoPagina Enlace={Link} migas="Preguntas frecuentes" titulo="Preguntas frecuentes sobre vacamuerta.co">
        <p
          style={{
            fontSize: "17px",
            lineHeight: "1.55",
            color: "rgba(255,255,255,.94)",
            marginTop: "10px",
            maxWidth: "760px",
          }}
        >
          Cómo buscar y publicar empleos, inmuebles, vehículos y servicios en la cuenca de Vaca Muerta: precios, pagos,
          tipos de aviso y consejos de seguridad.
        </p>{" "}
        <p className="num" style={{ fontSize: "14px", color: "rgba(255,255,255,.86)", marginTop: "10px" }}>
          32 preguntas · Actualizado el 04/12/2026
        </p>{" "}
      </EncabezadoPagina>{" "}
      <main
        itemScope
        itemType="https://schema.org/FAQPage"
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "48px 24px 80px",
          display: "flex",
          flexWrap: "wrap",
          gap: "40px",
          alignItems: "flex-start",
        }}
        className="vm-w1268"
      >
        {" "}
        <nav
          aria-label="Temas"
          style={{
            flex: "1 1 240px",
            maxWidth: "280px",
            padding: "20px",
            borderRadius: "12px",
            background: "var(--vm-surface-alt)",
          }}
        >
          <p
            style={{
              fontSize: "13px",
              fontWeight: "700",
              letterSpacing: ".05em",
              textTransform: "uppercase",
              color: "var(--vm-deep-teal)",
            }}
          >
            Temas
          </p>
          <ul
            style={{
              listStyle: "none",
              margin: "10px 0 0",
              padding: "0",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              fontSize: "15px",
            }}
          >
            <li>
              <a className="lnk" href="#general">
                Sobre vacamuerta.co
              </a>
            </li>
            <li>
              <a className="lnk" href="#publicar">
                Publicar avisos y precios
              </a>
            </li>
            <li>
              <a className="lnk" href="#empleos">
                Empleos en Vaca Muerta
              </a>
            </li>
            <li>
              <a className="lnk" href="#inmuebles">
                Inmuebles
              </a>
            </li>
            <li>
              <a className="lnk" href="#vehiculos">
                Vehículos
              </a>
            </li>
            <li>
              <a className="lnk" href="#servicios">
                Servicios y oficios
              </a>
            </li>
            <li>
              <a className="lnk" href="#seguridad">
                Seguridad
              </a>
            </li>
          </ul>
        </nav>{" "}
        <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "48px" }}>
          {" "}
          <section
            id="general"
            aria-labelledby="h-general"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-general"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Sobre vacamuerta.co
            </h2>{" "}
            <article
              id="que-es"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué es vacamuerta.co?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  vacamuerta.co es un portal de avisos clasificados de la cuenca de Vaca Muerta. Reúne en un solo lugar
                  empleos, inmuebles, vehículos y servicios de Neuquén, Río Negro, Mendoza y La Pampa. Lo usan personas
                  que viven o se mudan a la zona y empresas que buscan personal, alojamiento, vehículos o proveedores.
                </p>
              </div>
            </article>{" "}
            <article
              id="localidades"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué localidades cubre vacamuerta.co?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  vacamuerta.co cubre 27 localidades de la cuenca de Vaca Muerta. En Neuquén: Añelo, Rincón de los
                  Sauces, San Patricio del Chañar, Neuquén Capital, Centenario, Plottier, Senillosa, Cutral Co, Plaza
                  Huincul, Aguada San Roque, Octavio Pico, Buta Ranquil, Barrancas, Chos Malal y Zapala. En Río Negro:
                  Catriel, Cinco Saltos, Contralmirante Cordero, Barda del Medio, Cipolletti, Allen, General Roca y
                  Campo Grande. En Mendoza: Malargüe y San Rafael. En La Pampa: 25 de Mayo y Puelén.
                </p>
              </div>
            </article>{" "}
            <article
              id="gratis"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Es gratis buscar en vacamuerta.co?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Sí. Buscar avisos y contactar a quien publica es gratis y no necesitás una cuenta. Solo necesitás
                  cuenta para publicar.
                </p>
              </div>
            </article>{" "}
            <article
              id="contactar"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo contacto a quien publica un aviso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Desde la ficha del aviso. Cada ficha tiene un formulario para postularte, consultar o pedir
                  presupuesto, y algunos avisos suman WhatsApp o teléfono. Tu mensaje le llega directamente a quien
                  publicó.
                </p>
              </div>
            </article>{" "}
            <article
              id="verifica"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿vacamuerta.co verifica a los anunciantes?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  No. Por ahora vacamuerta.co no verifica empresas ni personas. Los datos de cada aviso los carga quien
                  publica, incluidas matrículas y habilitaciones. Revisalos antes de cerrar un trato y&#32;
                  <Link className="lnk" href="/denunciar">
                    reportá
                  </Link>
                  &#32;cualquier aviso sospechoso.
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            id="publicar"
            aria-labelledby="h-publicar"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-publicar"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Publicar avisos y precios
            </h2>{" "}
            <article
              id="como-publicar"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo publico un aviso en vacamuerta.co?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Para publicar un aviso: creá una cuenta con tu email, activala con el link que te mandamos, elegí la
                  categoría (Empleos, Inmuebles, Vehículos o Servicios), completá el formulario y elegí el tipo de
                  aviso. Podés publicar como persona o como empresa.
                </p>
              </div>
            </article>{" "}
            <article
              id="precios"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cuánto cuesta publicar un aviso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  {msgCon("simpleFaqCosto", { n: diasSimple })} Para más visibilidad, lo pasás a Destacado ($ 18.000) o
                  Premium ($ 45.000), al publicar o después desde Mis avisos. El destaque dura 30 días desde que se
                  publica y se paga una sola vez. Mirá el detalle en&#32;
                  <Link className="lnk" href="/como-funciona">
                    Cómo funciona y planes
                  </Link>
                  .
                </p>
              </div>
            </article>{" "}
            <article
              id="tipos-aviso"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué diferencia hay entre un aviso Simple, Destacado y Premium?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  La diferencia es la visibilidad. {msgCon("simpleFaqDiferencia", { n: diasSimple })} El
                  Destacado aparece arriba de los Simple, con etiqueta. El Premium aparece primero, con borde y
                  etiqueta, y además tiene lugar en la Home. Destacado y Premium duran 30 días.
                </p>
              </div>
            </article>{" "}
            <article
              id="cuando-publica"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cuándo se publica mi aviso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Al instante. Los avisos no pasan por una revisión previa: se publican apenas los terminás. Si elegís
                  Destacado o Premium, el aviso se publica con el destaque apenas Mercado Pago aprueba el pago.
                </p>
              </div>
            </article>{" "}
            <article
              id="pago"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo pago un aviso Destacado o Premium?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Con Mercado Pago, que es el único medio de pago: dinero en cuenta, tarjeta de débito o tarjeta de
                  crédito. Tocás «Pagar con Mercado Pago», pagás en su checkout y, al aprobarse, el aviso queda
                  publicado con el destaque automáticamente.
                </p>
              </div>
            </article>{" "}
            <article
              id="factura"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Me dan factura por el aviso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Sí. Te mandamos la factura por email y la podés descargar desde Pagos, en tu panel. Sale con los datos
                  de facturación que cargues en Mi empresa: razón social, CUIT, condición frente al IVA y domicilio
                  fiscal.
                </p>
              </div>
            </article>{" "}
            <article
              id="pago-rechazado"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué pasa si el pago es rechazado?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Si Mercado Pago rechaza el pago, no se hace ningún cargo. Podés reintentar el pago desde Pagos con
                  otro medio, o dejar el aviso como Simple, que es gratis.
                </p>
              </div>
            </article>{" "}
            <article
              id="destaque-vencido"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué pasa cuando vence el destaque?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Cuando pasan los 30 días, el aviso vuelve a Simple y sigue publicado: no se da de baja. Tres días
                  antes te mandamos un email con el botón «Renovar destaque» por si querés mantenerlo arriba.
                </p>
              </div>
            </article>{" "}
            <article
              id="editar"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Puedo editar, pausar o renovar un aviso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Sí, desde Mis avisos podés editar, pausar, reactivar o eliminar cada aviso. Un aviso pausado no
                  aparece en los resultados hasta que lo reactivás. Cuando vence un destaque, el aviso vuelve a Simple y
                  sigue publicado; te avisamos por email 3 días antes con el botón «Renovar destaque».
                </p>
              </div>
            </article>{" "}
            <article
              id="rechazado"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Por qué se puede pausar mi aviso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Un aviso se pausa automáticamente cuando varias personas lo denuncian por no cumplir las&#32;
                  <Link className="lnk" href="/reglas-de-publicacion">
                    reglas de publicación
                  </Link>
                  : por ejemplo, si pide dinero por adelantado o está en la categoría equivocada. Te avisamos por email
                  con el motivo.
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            id="empleos"
            aria-labelledby="h-empleos"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-empleos"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Empleos en Vaca Muerta
            </h2>{" "}
            <article
              id="buscar-trabajo"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo busco trabajo en Vaca Muerta?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Entrá a&#32;
                  <Link className="lnk" href="/empleo/ofertas/">
                    Empleos
                  </Link>
                  &#32;y filtrá por localidad, sector, carga laboral y presencialidad. Hay puestos en petróleo y gas,
                  construcción, logística, gastronomía, administración y comercio, en Añelo, Neuquén Capital, Rincón de
                  los Sauces y el resto de la cuenca.
                </p>
              </div>
            </article>{" "}
            <article
              id="postular"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo me postulo a un empleo?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Abrí la ficha del empleo y completá el formulario de postulación con tu CV. La empresa recibe tus
                  datos y te contacta si tu perfil le interesa.
                </p>
              </div>
            </article>{" "}
            <article
              id="experiencia"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Necesito experiencia en petróleo para postularme?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Depende del puesto. Cada aviso indica los requisitos, como experiencia, cursos o licencia de conducir.
                  También hay empleos fuera de la industria petrolera.
                </p>
              </div>
            </article>{" "}
            <article
              id="diagrama"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué significa un diagrama de trabajo 14x14?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Un diagrama 14x14 son 14 días de trabajo seguidos y 14 días de descanso. Los avisos de empleo indican
                  el diagrama cuando corresponde. Más detalles en la&#32;
                  <Link className="lnk" href="/notas/diagramas">
                    nota sobre diagramas
                  </Link>
                  .
                </p>
              </div>
            </article>{" "}
            <article
              id="confidencial"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Puedo publicar un empleo sin mostrar el nombre de la empresa?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Sí. Al cargar el empleo podés marcarlo como confidencial: el aviso no muestra el nombre ni el perfil
                  de la empresa.
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            id="inmuebles"
            aria-labelledby="h-inmuebles"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-inmuebles"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Inmuebles
            </h2>{" "}
            <article
              id="tipos-inmueble"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué tipos de inmuebles se pueden publicar?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  En vacamuerta.co se pueden publicar 31 tipos de inmuebles, los mismos que usan los sistemas de las
                  inmobiliarias. Entre ellos: casas, departamentos, PH, monoambientes, quintas, terrenos, locales,
                  oficinas, consultorios, hoteles, galpones, naves industriales, depósitos, campos, chacras y cocheras.
                </p>
              </div>
            </article>{" "}
            <article
              id="operaciones"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué operaciones inmobiliarias puedo publicar?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Podés publicar inmuebles en venta, en alquiler y en alquiler temporario (por noche, semana o estadía).
                </p>
              </div>
            </article>{" "}
            <article
              id="alquiler-anelo"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo encuentro alquiler en Añelo o Neuquén Capital?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Entrá a&#32;
                  <Link className="lnk" href="/inmuebles">
                    Inmuebles
                  </Link>
                  , elegí la localidad y filtrá por operación, tipo de inmueble, capacidad y servicios incluidos. Para
                  estadías cortas, elegí Alquiler temporario.
                </p>
              </div>
            </article>{" "}
            <article
              id="sena"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Conviene pagar una seña antes de visitar un inmueble?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  No. No transfieras señas ni depósitos antes de ver el inmueble y firmar. Si te piden dinero por
                  adelantado,&#32;
                  <Link className="lnk" href="/denunciar">
                    reportá el aviso
                  </Link>
                  .
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            id="vehiculos"
            aria-labelledby="h-vehiculos"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-vehiculos"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Vehículos
            </h2>{" "}
            <article
              id="vender"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Puedo vender o alquilar un vehículo?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Sí. Al cargar el aviso elegís si es venta o alquiler. Se publican pick-ups 4x4, camiones, combis,
                  utilitarios, autos, SUV y motos.
                </p>
              </div>
            </article>{" "}
            <article
              id="usado"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué conviene revisar antes de comprar un vehículo usado?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Pedí el informe de dominio, revisá que el número de motor y el de chasis coincidan con la
                  documentación, y no señes sin ver el vehículo.
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            id="servicios"
            aria-labelledby="h-servicios"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-servicios"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Servicios y oficios
            </h2>{" "}
            <article
              id="que-servicios"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué servicios se pueden publicar?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Cualquier oficio o profesión de la zona, para hogares o para empresas: plomeros, gasistas,
                  electricistas, albañiles, fletes, modistas, nutricionistas, docentes particulares, catering,
                  mantenimiento industrial y mucho más.
                </p>
              </div>
            </article>{" "}
            <article
              id="presupuesto"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo pido un presupuesto?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Desde la ficha del servicio, con el botón Pedir presupuesto. Contá qué necesitás, dónde y para cuándo:
                  así la respuesta es más precisa.
                </p>
              </div>
            </article>{" "}
            <article
              id="persona"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Puedo publicar un servicio como persona y no como empresa?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Sí. Al crear la cuenta elegís Particular o Empresa. Los datos de tu perfil los cargás una sola vez en
                  Mi empresa y se usan en todos tus avisos.
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            id="seguridad"
            aria-labelledby="h-seguridad"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {" "}
            <h2
              id="h-seguridad"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "26px",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
              }}
            >
              Seguridad
            </h2>{" "}
            <article
              id="reportar"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo reporto un aviso sospechoso?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Con el enlace «Denunciar», al pie de cada publicación. Elegí el motivo y contanos qué pasó. Si varias
                  personas denuncian la misma publicación, se pausa automáticamente.
                </p>
              </div>
            </article>{" "}
            <article
              id="estafas"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Cómo evito estafas en avisos clasificados?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  No adelantes dinero sin ver lo que comprás o alquilás, desconfiá de precios muy por debajo del mercado
                  y no compartas códigos ni contraseñas. Si algo no te cierra, reportá el aviso.
                </p>
              </div>
            </article>{" "}
            <article
              id="datos"
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
              style={{ padding: "20px 0", borderBottom: "1px solid var(--vm-on-dark-muted)" }}
            >
              <h3
                itemProp="name"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  fontSize: "19px",
                  lineHeight: "1.3",
                  color: "var(--vm-ink)",
                }}
              >
                ¿Qué hacen con mis datos personales?
              </h3>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p
                  itemProp="text"
                  style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "8px" }}
                >
                  Usamos tus datos para tu cuenta, tus avisos y tus consultas. El detalle está en la&#32;
                  <Link className="lnk" href="/privacidad">
                    Política de privacidad
                  </Link>
                  .
                </p>
              </div>
            </article>{" "}
          </section>{" "}
          <section
            style={{
              padding: "24px",
              borderRadius: "12px",
              background: "var(--vm-mist)",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
            }}
            className="vm-sb"
          >
            <div>
              <p style={{ fontSize: "17px", fontWeight: "700" }}>¿No encontraste tu respuesta?</p>
              <p style={{ fontSize: "15px", color: "var(--vm-slate)", marginTop: "2px" }}>
                Escribinos y te respondemos por email.
              </p>
            </div>
            <Link
              className="btn-y"
              href="/contacto"
              style={{
                height: "48px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 22px",
                borderRadius: "8px",
                background: "var(--vm-yellow)",
                color: "var(--vm-ink)",
                fontSize: "15px",
                fontWeight: "700",
                textDecoration: "none",
              }}
            >
              Escribinos
            </Link>
          </section>{" "}
        </div>{" "}
      </main>
    </EstructuraSitio>
  );
}
