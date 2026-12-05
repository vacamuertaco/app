export function Pasos({ pasos, actual }: { pasos: readonly string[]; actual: number }) {
  return (
    <ol className="vm-pasos" aria-label="Pasos">
      {pasos.map((p, i) => {
        const estado = i < actual ? "hecho" : i === actual ? "actual" : "pendiente";
        return (
          <li key={p} data-estado={estado} aria-current={estado === "actual" ? "step" : undefined}>
            <span className="vm-pasos__marca" aria-hidden="true">
              {estado === "hecho" ? "✓" : i + 1}
            </span>
            <span>{p}</span>
          </li>
        );
      })}
    </ol>
  );
}
