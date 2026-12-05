export interface OpcionSelector {
  valor: string;
  titulo: string;
  detalle?: string;
}

/**
 * Selector de una opción entre pocas. Son radios nativos dentro de un fieldset: funcionan sin JS,
 * con teclado (flechas) y con lectores de pantalla. El estilo de "tarjeta elegida" usa :has().
 */
export function SelectorSegmentado({
  name,
  leyenda,
  opciones,
  valor,
  onCambio,
}: {
  name: string;
  leyenda: string;
  opciones: readonly OpcionSelector[];
  valor?: string;
  onCambio?: (valor: string) => void;
}) {
  return (
    <fieldset className="vm-selector">
      <legend className="vm-selector__leyenda">{leyenda}</legend>
      <div className="vm-selector__opciones">
        {opciones.map((o) => (
          <label key={o.valor} className="vm-selector__opcion">
            <input
              type="radio"
              name={name}
              value={o.valor}
              {...(onCambio
                ? { checked: valor === o.valor, onChange: () => onCambio(o.valor) }
                : { defaultChecked: valor === o.valor })}
            />
            <span className="vm-selector__titulo">{o.titulo}</span>
            {o.detalle && <span className="vm-selector__detalle">{o.detalle}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
