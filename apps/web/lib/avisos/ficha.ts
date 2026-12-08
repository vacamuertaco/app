import type { CatalogoEmpleos } from "./catalogo";
import { atributosEmpleo, iniciales, textoSalario, type AvisoPropio } from "./formulario";

/**
 * Resumen de un aviso de Empleos para Tipo, Revisar y Publicado, con las etiquetas del catálogo
 * (nunca las claves). Puro: lo usan las páginas y las pruebas.
 */
export interface FichaEmpleo {
  titulo: string;
  /** «Empresa confidencial · Petróleo y gas» o el nombre del anunciante. */
  empresa: string;
  confidencial: boolean;
  iniciales: string;
  rubro: string;
  /** «Añelo (NQ)» o «Remoto». */
  lugar: string;
  experiencia: string;
  /** «Completa · Presencial · Rotativo 14x14». */
  jornada: string;
  salario: string;
  conSalario: boolean;
  /** «Empresa confidencial · Añelo (NQ) · Completa · Rotativo 14x14» (fila de resultados). */
  lineaResultado: string;
}

export function fichaEmpleo(a: AvisoPropio, c: CatalogoEmpleos): FichaEmpleo {
  const at = atributosEmpleo(a.atributos);
  const etq = (lista: string, clave?: string) =>
    (clave && c.listas[lista]?.find((o) => o.clave === clave)?.etiqueta) || "";
  const rubro = c.rubros.find((r) => r.id === a.categoria_id)?.nombre ?? "";
  let lugar = "";
  if (at.presencialidad === "remoto") lugar = "Remoto";
  else
    for (const p of c.provincias) {
      const l = p.localidades.find((x) => x.id === a.localidad_id);
      if (l) lugar = `${l.nombre} (${p.sigla})`;
    }
  const regimen = at.regimen && at.regimen !== "otro" ? etq("empleo_regimen", at.regimen) : "";
  const jornada = [etq("empleo_jornada", at.jornada), etq("empleo_presencialidad", at.presencialidad), regimen]
    .filter(Boolean)
    .join(" · ");
  const nombre = a.nombre_anunciante ?? "";
  const empresa = a.ocultar_anunciante ? `Empresa confidencial${rubro ? " · " + rubro : ""}` : nombre;
  const salario = textoSalario(a);
  return {
    titulo: a.titulo ?? "",
    empresa,
    confidencial: a.ocultar_anunciante,
    iniciales: iniciales(nombre),
    rubro,
    lugar,
    experiencia: etq("empleo_experiencia", at.experiencia),
    jornada,
    salario,
    conSalario: salario !== "Salario a convenir",
    lineaResultado: [
      a.ocultar_anunciante ? "Empresa confidencial" : nombre,
      lugar,
      etq("empleo_jornada", at.jornada),
      regimen,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
