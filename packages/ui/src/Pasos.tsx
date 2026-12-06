/** Pasos de un flujo. Las etiquetas van sin número: se muestran como «1 · Tus datos». */
export function Pasos({ pasos, actual }: { pasos: readonly string[]; actual: number }) {
  return (
    <ol className="vm-pasos" aria-label="Pasos">
      {pasos.map((p, i) => {
        const estado = i < actual ? "hecho" : i === actual ? "actual" : "pendiente";
        return (
          <li key={p} data-estado={estado} aria-current={estado === "actual" ? "step" : undefined}>
            {estado === "hecho" && (
              <span className="vm-pasos__marca" aria-hidden="true">
                ✓
              </span>
            )}
            <span>{`${i + 1} · ${p}`}</span>
            {estado === "hecho" && <span className="vm-sr"> (hecho)</span>}
          </li>
        );
      })}
    </ol>
  );
}
