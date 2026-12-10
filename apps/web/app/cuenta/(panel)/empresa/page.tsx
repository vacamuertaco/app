import type { Metadata } from "next";
import { sitioWebParaMostrar } from "@vm/validacion";
import { imagenPermitida } from "@/lib/imagenes";
import { leerProvincias } from "@/lib/avisos/catalogo";
import { leerPerfilEmpresa, nombreInicial } from "@/lib/cuenta/empresa";
import { contextoPanel } from "../../_lib/panel";
import { VistaMiEmpresa } from "../../_vistas/VistaMiEmpresa";

export const metadata: Metadata = { title: "Mi empresa" };

/** Mi empresa (MiEmpresa.dc.html): datos de la cuenta que usan todos los avisos. */
export default async function MiEmpresa() {
  const c = await contextoPanel("/cuenta/empresa");
  const [perfil, provincias] = await Promise.all([leerPerfilEmpresa(c.db, c.usuario.id), leerProvincias(c.db)]);

  if (!perfil || !provincias) {
    return <VistaMiEmpresa barra={c.barra} datos={null} />;
  }

  const { anunciante: a, empresa: e } = perfil;
  // «Tus avisos»: avisos no eliminados por sección (las cuatro, aunque tengan 0).
  const porSeccion = new Map<number, number>();
  for (const x of c.avisos ?? []) {
    if (x.estado !== "eliminada") porSeccion.set(x.seccion_id, (porSeccion.get(x.seccion_id) ?? 0) + 1);
  }
  const localidad = e?.localidad_id
    ? provincias.flatMap((p) => p.localidades.map((l) => ({ ...l, sigla: p.sigla }))).find((l) => l.id === e.localidad_id)
    : undefined;

  return (
    <VistaMiEmpresa
      barra={c.barra}
      datos={{
        tipo: a.tipo === "empresa" ? "empresa" : "persona",
        nombre: e?.nombre ?? nombreInicial(a),
        descripcion: e?.descripcion ?? "",
        anios: e?.anios_en_la_zona === null || e?.anios_en_la_zona === undefined ? "" : String(e.anios_en_la_zona),
        personal: e?.personal ?? "",
        sitioWeb: sitioWebParaMostrar(e?.sitio_web ?? null),
        emailConsultas: a.email_consultas ?? c.usuario.email ?? "",
        whatsapp: a.whatsapp ?? "",
        localidad: e?.localidad_id ? String(e.localidad_id) : "",
        direccion: e?.direccion ?? "",
        razonSocial: a.razon_social ?? "",
        cuit: a.cuit ? `${a.cuit.slice(0, 2)}-${a.cuit.slice(2, 10)}-${a.cuit.slice(10)}` : "",
        condicionIva: a.condicion_iva ?? "",
        emailFacturas: a.email_facturas ?? "",
        domicilioFiscal: a.domicilio_fiscal ?? "",
        logo: imagenPermitida(e?.logo_url ?? null, process.env.NEXT_PUBLIC_SUPABASE_URL),
        verificacion: (e?.verificacion_estado as "sin_verificar" | "en_revision" | "verificada" | undefined) ?? "sin_verificar",
        lugar: localidad ? `${localidad.nombre} (${localidad.sigla})` : null,
        provincias,
        avisos: c.secciones.map((s) => ({ nombre: s.nombre, cantidad: porSeccion.get(s.id) ?? 0 })),
      }}
    />
  );
}
