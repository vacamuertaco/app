import { ImagenMarca } from "./diseno/Marca";

/** Marca del sitio: logo horizontal Línea E, versión inversa (la cabecera es oscura). */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <a
      className={["vm-logo", className].filter(Boolean).join(" ")}
      href={href}
      aria-label="vacamuerta.co, ir al inicio"
    >
      <ImagenMarca variante="inverso" alto={36} />
    </a>
  );
}
