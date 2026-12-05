import type { InputHTMLAttributes, ReactNode } from "react";

export function Casilla({
  id,
  name,
  children,
  error,
  ...input
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {
  id: string;
  name: string;
  children: ReactNode;
  error?: string | null;
}) {
  const idError = error ? `${id}-error` : undefined;
  return (
    <div className="vm-campo">
      <div className="vm-casilla">
        <input
          {...input}
          type="checkbox"
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={idError}
        />
        <label htmlFor={id}>{children}</label>
      </div>
      {error && (
        <p className="vm-campo__error" id={idError}>
          <span aria-hidden="true">!</span>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
