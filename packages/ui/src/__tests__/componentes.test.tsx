import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Aviso, Boton, Cabecera, Campo, CampoContrasena, Casilla, Pasos, SelectorSegmentado, iniciales } from "../index";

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

describe("Campo", () => {
  it("asocia etiqueta, ayuda y error, y marca aria-invalid", () => {
    render(<Campo id="email" name="email" etiqueta="Email" ayuda="Te mandamos un link." error="Escribí tu email." />);
    const input = screen.getByLabelText("Email");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("email-error email-ayuda");
    expect(document.getElementById("email-error")?.textContent).toContain("Escribí tu email.");
  });

  it("sin error no marca aria-invalid", () => {
    render(<Campo id="n" name="n" etiqueta="Nombre" />);
    expect(screen.getByLabelText("Nombre").hasAttribute("aria-invalid")).toBe(false);
  });
});

describe("CampoContrasena", () => {
  it("alterna entre mostrar y ocultar", () => {
    render(<CampoContrasena id="c" name="c" etiqueta="Contraseña" />);
    const input = screen.getByLabelText("Contraseña");
    expect(input.getAttribute("type")).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(input.getAttribute("type")).toBe("text");
    expect(screen.getByRole("button", { name: "Ocultar contraseña" }).getAttribute("aria-pressed")).toBe("true");
  });
});

describe("SelectorSegmentado", () => {
  it("son radios nativos agrupados con leyenda", () => {
    render(
      <SelectorSegmentado
        name="tipo"
        leyenda="Vas a publicar como"
        valor="particular"
        opciones={[
          { valor: "particular", titulo: "Particular" },
          { valor: "empresa", titulo: "Empresa" },
        ]}
      />,
    );
    expect(screen.getByRole("group", { name: "Vas a publicar como" })).toBeTruthy();
    expect((screen.getByRole("radio", { name: "Particular" }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("radio", { name: "Empresa" }) as HTMLInputElement).checked).toBe(false);
  });
});

describe("Aviso", () => {
  it("error usa role=alert y el resto role=status", () => {
    render(
      <>
        <Aviso tipo="error" titulo="No pudimos enviar el link" />
        <Aviso tipo="exito">Listo</Aviso>
      </>,
    );
    expect(screen.getByRole("alert").textContent).toContain("No pudimos enviar el link");
    expect(screen.getByRole("status").textContent).toContain("Listo");
  });
});

describe("Casilla y Pasos", () => {
  it("la casilla se asocia a su etiqueta", () => {
    render(<Casilla id="t" name="t">Acepto</Casilla>);
    expect((screen.getByLabelText("Acepto") as HTMLInputElement).type).toBe("checkbox");
  });

  it("marca el paso actual", () => {
    render(<Pasos pasos={["1 · Tus datos", "2 · Activar email"]} actual={1} />);
    expect(screen.getByText("2 · Activar email").closest("li")?.getAttribute("aria-current")).toBe("step");
  });
});

describe("Cabecera", () => {
  it("muestra el enlace de cuenta según la sesión", () => {
    render(<Cabecera enlaces={[]} sesion={null} cuenta={{ href: "/cuenta/ingresar", etiqueta: "Ingresar" }} />);
    expect(screen.getByRole("link", { name: "Ingresar" }).getAttribute("href")).toBe("/cuenta/ingresar");
  });
});

describe("iniciales", () => {
  it("toma primera y última palabra", () => {
    expect(iniciales("María Fernanda López")).toBe("ML");
    expect(iniciales("acme")).toBe("A");
    expect(iniciales("  ")).toBe("?");
  });
});
