/**
 * Máquina de estados mínima y genérica. Una máquina es solo una tabla
 * `estado -> estados siguientes`; las guardas de negocio viven en cada módulo.
 */
export type TablaTransiciones<E extends string> = Readonly<Record<E, readonly E[]>>;

export interface Maquina<E extends string> {
  readonly estados: readonly E[];
  readonly transiciones: TablaTransiciones<E>;
  /** ¿Existe la arista `de -> a` en la tabla? (sin guardas) */
  existe(de: E, a: E): boolean;
  siguientes(de: E): readonly E[];
  esFinal(estado: E): boolean;
}

export function crearMaquina<E extends string>(
  estados: readonly E[],
  transiciones: TablaTransiciones<E>,
): Maquina<E> {
  return {
    estados,
    transiciones,
    existe: (de, a) => transiciones[de].includes(a),
    siguientes: (de) => transiciones[de],
    esFinal: (estado) => transiciones[estado].length === 0,
  };
}
