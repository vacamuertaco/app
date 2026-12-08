import type { Metadata } from "next";
import { connection } from "next/server";
import { CATEGORIAS_AVISO, textoAvisosActivos, type CategoriaAviso } from "@vm/db/catalogo";
import { leerConteoInicio, leerEmpleosInicio } from "@/lib/inicio";
import { leerCatalogoPublico } from "@/lib/listados/datos";
import { publicadosEstaSemana, tarjetaInicio } from "@/lib/listados/vista";
import { leerNotasInicio } from "@/lib/notas/datos";
import { tarjetaNota } from "@/lib/notas/vista";
import { VistaInicio } from "./_vistas/VistaInicio";

export const metadata: Metadata = {
  title: { absolute: "vacamuerta.co · Inicio" },
  description:
    "Buscá en las cuatro categorías, desde Neuquén Capital hasta Añelo y toda la cuenca. Publicar es gratis.",
};

/**
 * Home (docs/design/vacamuerta-diseno/pantallas/Main.dc.html): hero con buscador (lleva al listado
 * con la búsqueda en la URL), tarjetas de categoría con el conteo real de avisos públicos, los
 * últimos Empleos y el bloque de notas. Sin datos, cada bloque se oculta (el diseño no define su
 * vacío). Fuera por ahora: los bloques de Inmuebles, Vehículos y Servicios (Fase 4 es solo Empleos)
 * y las insignias Premium/Destacado (se publican como Simple hasta la Fase 6).
 */
export default async function Inicio() {
  // Solo en cada pedido: sin esto, el build prerenderiza la Home, ejecuta las lecturas y deja en la
  // caché de datos los valores del momento del build (en CI, la base vacía) hasta 120 s y 300 s.
  await connection();
  const [conteo, empleos, catalogo, notas] = await Promise.all([
    leerConteoInicio(),
    leerEmpleosInicio(),
    leerCatalogoPublico(),
    leerNotasInicio(),
  ]);
  // Sin conteo (la base no responde) la tarjeta no muestra un número inventado.
  const avisos = Object.fromEntries(
    CATEGORIAS_AVISO.map((c) => [c, conteo ? textoAvisosActivos(conteo[c]) : ""]),
  ) as Record<CategoriaAviso, string>;
  const tarjetas = catalogo ? empleos.map((f) => tarjetaInicio(f, catalogo)) : [];
  const estaSemana = publicadosEstaSemana(empleos);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const ultimas = notas.ultimas.map((n, i) => tarjetaNota(n, i, supabaseUrl));
  // Sin destacadas, el carrusel muestra la nota más reciente.
  const destacadas = notas.destacadas.length
    ? notas.destacadas.map((n, i) => tarjetaNota(n, i, supabaseUrl))
    : ultimas.slice(0, 1);
  return (
    <VistaInicio avisos={avisos} empleos={tarjetas} estaSemana={estaSemana} destacadas={destacadas} ultimas={ultimas} />
  );
}
