/** Nombre, nombre completo e iniciales para la cabecera y el menú de la cuenta. */
export function datosSesion(nombreVisible: string) {
  const nombreCompleto = nombreVisible.trim().replace(/\s+/g, " ");
  const partes = nombreCompleto.split(" ").filter(Boolean);
  const nombre = partes[0] ?? nombreCompleto;
  const iniciales = (
    partes.length > 1 ? (partes[0]![0] ?? "") + (partes[partes.length - 1]![0] ?? "") : nombre.slice(0, 2)
  ).toUpperCase();
  return { nombre, nombreCompleto, iniciales };
}
