import type { InputHTMLAttributes, ReactNode } from "react";

export interface PropsCampo extends Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "name" | "children"> {
  id: string;
  name: string;
  etiqueta: string;
  /** Texto chico al lado de la etiqueta, p. ej. «(opcional)». */
  opcional?: string;
  ayuda?: ReactNode;
  error?: string | null;
  /** Botón dentro del campo (mostrar contraseña). */
  accion?: ReactNode;
}

/** Campo con etiqueta, ayuda y error asociados por aria (WCAG 1.3.1 / 3.3.1). */
export function Campo({ id, name, etiqueta, opcional, ayuda, error, accion, className, ...input }: PropsCampo) {
  const idAyuda = ayuda ? `${id}-ayuda` : undefined;
  const idError = error ? `${id}-error` : undefined;
  const describe = [idError, idAyuda].filter(Boolean).join(" ") || undefined;
  return (
    <div className="vm-campo">
      <label className="vm-campo__etiqueta" htmlFor={id}>
        {etiqueta}
        {opcional && <span className="vm-campo__opcional"> {opcional}</span>}
      </label>
      <div className="vm-campo__control">
        <input
          {...input}
          id={id}
          name={name}
          className={["vm-input", accion && "vm-input--con-accion", className].filter(Boolean).join(" ")}
          aria-invalid={error ? true : undefined}
          aria-describedby={describe}
        />
        {accion}
      </div>
      {error && (
        <p className="vm-campo__error" id={idError}>
          <span aria-hidden="true">!</span>
          <span>{error}</span>
        </p>
      )}
      {ayuda && (
        <div className="vm-campo__ayuda" id={idAyuda}>
          {ayuda}
        </div>
      )}
    </div>
  );
}
