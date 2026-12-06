/** Lleva el foco al primer campo con error (o al aviso general) para teclado y lectores de pantalla. */
export function enfocarPrimerError(formulario: HTMLFormElement | null) {
  window.requestAnimationFrame(() => {
    const campo = formulario?.querySelector<HTMLElement>('[aria-invalid="true"]');
    campo?.focus();
  });
}
