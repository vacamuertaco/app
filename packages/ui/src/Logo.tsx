/** Marca del sitio: "vacamuerta" + ".co" en acento. */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <a
      className={["vm-logo", className].filter(Boolean).join(" ")}
      href={href}
      aria-label="vacamuerta.co, ir al inicio"
    >
      vacamuerta<span>.co</span>
    </a>
  );
}
