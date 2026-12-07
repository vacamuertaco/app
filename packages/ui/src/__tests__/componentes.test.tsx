import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Boton, Cabecera } from "../index";
import { AlertaAviso, AlertaError, ErrorCampo, css } from "../diseno";

afterEach(cleanup);

describe("Boton", () => {
  it("con href es un enlace; sin href, un botón type=button", () => {
    render(
      <>
        <Boton href="/x">Ir</Boton>
        <Boton>Acción</Boton>
        <Boton type="submit" variante="oscuro" bloque>
          Enviar
        </Boton>
      </>,
    );
    expect(screen.getByRole("link", { name: "Ir" }).getAttribute("href")).toBe("/x");
    expect(screen.getByRole("button", { name: "Acción" }).getAttribute("type")).toBe("button");
    const enviar = screen.getByRole("button", { name: "Enviar" });
    expect(enviar.getAttribute("type")).toBe("submit");
    expect(enviar.className).toContain("vm-boton--oscuro");
    expect(enviar.className).toContain("vm-boton--bloque");
  });
});

describe("Cabecera", () => {
  it("muestra el enlace de cuenta según la sesión", () => {
    render(<Cabecera enlaces={[]} sesion={null} cuenta={{ href: "/cuenta/ingresar", etiqueta: "Ingresar" }} />);
    expect(screen.getByRole("link", { name: "Ingresar" }).getAttribute("href")).toBe("/cuenta/ingresar");
  });
});

describe("css()", () => {
  it("convierte declaraciones a estilo de React, respetando paréntesis y variables", () => {
    expect(css("min-height: 44px; background: var(--vm-mist); --x: 1; font: 600 15px/1.4 var(--f, a;b)")).toEqual({
      minHeight: "44px",
      background: "var(--vm-mist)",
      "--x": "1",
      font: "600 15px/1.4 var(--f, a;b)",
    });
  });
  it("ignora vacíos", () => {
    expect(css(undefined)).toEqual({});
    expect(css(";;color:;x")).toEqual({});
  });
});

describe("piezas del diseño", () => {
  it("ErrorCampo no renderiza sin mensaje y usa el id para aria-describedby", () => {
    const { container, rerender } = render(<ErrorCampo id="e-email" />);
    expect(container.innerHTML).toBe("");
    rerender(<ErrorCampo id="e-email" mensaje="Escribí tu email." />);
    const p = container.querySelector("#e-email");
    expect(p?.className).toBe("ferr");
    expect(p?.textContent).toBe("Escribí tu email.");
  });
  it("AlertaError es role=alert y enfocable, con acción opcional", () => {
    render(
      <AlertaError titulo="No pudimos enviar el link" texto="Probá de nuevo." accion={<button>Reintentar</button>} />,
    );
    const alerta = screen.getByRole("alert");
    expect(alerta.getAttribute("tabindex")).toBe("-1");
    expect(alerta.textContent).toContain("No pudimos enviar el link");
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
  });
  it("AlertaAviso es role=status", () => {
    render(<AlertaAviso titulo="El link ya no es válido" />);
    expect(screen.getByRole("status").textContent).toContain("El link ya no es válido");
  });
});
