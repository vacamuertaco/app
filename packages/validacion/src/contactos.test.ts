import { describe, expect, it } from "vitest";
import {
  CONSULTA_POR_SECCION,
  campoPregunta,
  esquemaConsulta,
  esquemaPostulacion,
  mensajeNormalizado,
  textoIntencion,
  validarRespuestas,
} from "./contactos";
import { msg } from "./mensajes";
import { validar } from "./cuenta";

const ok = { nombre: "Lucas Ferreyra", email: "Lucas@Example.com", telefono: "299 555-0101", mensaje: "Hola" };

describe("consulta (T61)", () => {
  it("valida y normaliza: correo en minúsculas, espacios simplificados", () => {
    const r = validar(esquemaConsulta, { ...ok, nombre: "  Lucas   Ferreyra  " });
    expect(r).toEqual({ ok: true, datos: { nombre: "Lucas Ferreyra", email: "lucas@example.com", telefono: "299 555-0101", mensaje: "Hola" } });
  });

  it("teléfono y mensaje son opcionales", () => {
    expect(validar(esquemaConsulta, { nombre: "Lu", email: "a@b.co", telefono: "", mensaje: "" }).ok).toBe(true);
    expect(validar(esquemaConsulta, { nombre: "Lu", email: "a@b.co" }).ok).toBe(true);
  });

  it("errores por campo con los mensajes del catálogo", () => {
    const r = validar(esquemaConsulta, { nombre: " ", email: "no-es-un-mail", telefono: "123", mensaje: "x".repeat(2001) });
    expect(r).toEqual({
      ok: false,
      errores: {
        nombre: msg("ctoNombre"),
        email: msg("emailFormato"),
        telefono: msg("ctoTelefonoFormato"),
        mensaje: msg("ctoMensajeLargo"),
      },
    });
  });

  it("correo vacío: pide el correo", () => {
    const r = validar(esquemaConsulta, { ...ok, email: "" });
    expect(r).toEqual({ ok: false, errores: { email: msg("emailObligatorio") } });
  });

  it("el nombre no puede llevar saltos de línea (inyección de cabeceras): se convierten en espacios", () => {
    const r = validar(esquemaConsulta, { ...ok, nombre: "Lucas\r\nBcc: robo@example.com" });
    expect(r.ok && r.datos.nombre).toBe("Lucas Bcc: robo@example.com");
  });

  it("un correo con salto de línea no es un correo", () => {
    expect(validar(esquemaConsulta, { ...ok, email: "a@b.com\nBcc: x@y.com" }).ok).toBe(false);
  });

  it("el mensaje conserva los saltos de línea y pierde los caracteres de control", () => {
    const r = validar(esquemaConsulta, { ...ok, mensaje: "uno\r\ndos\u0000\u0007" });
    expect(r.ok && r.datos.mensaje).toBe("uno\ndos");
  });

  it("el HTML del mensaje no se toca (se escapa al mostrarlo y al armar el correo)", () => {
    const r = validar(esquemaConsulta, { ...ok, mensaje: "<script>alert(1)</script>" });
    expect(r.ok && r.datos.mensaje).toBe("<script>alert(1)</script>");
  });

  it("un teléfono con letras o con más de 30 caracteres no pasa", () => {
    expect(validar(esquemaConsulta, { ...ok, telefono: "299 abcdefgh" }).ok).toBe(false);
    expect(validar(esquemaConsulta, { ...ok, telefono: "2".repeat(31) }).ok).toBe(false);
    expect(validar(esquemaConsulta, { ...ok, telefono: "+54 9 299 555-0101" }).ok).toBe(true);
  });
});

describe("postulación (T62)", () => {
  it("el teléfono es obligatorio y con al menos 8 dígitos", () => {
    expect(validar(esquemaPostulacion, { ...ok, telefono: "" })).toEqual({
      ok: false,
      errores: { telefono: msg("ctoTelefonoObligatorio") },
    });
    expect(validar(esquemaPostulacion, { ...ok, telefono: "1234567" })).toEqual({
      ok: false,
      errores: { telefono: msg("ctoTelefonoFormato") },
    });
    expect(validar(esquemaPostulacion, { ...ok, telefono: "12345678" }).ok).toBe(true);
  });

  it("pide nombre y apellido con el mensaje del PRD §7.11", () => {
    expect(validar(esquemaPostulacion, { ...ok, nombre: "" })).toEqual({ ok: false, errores: { nombre: msg("nombreObligatorio") } });
  });

  it("el mensaje es opcional", () => {
    expect(validar(esquemaPostulacion, { ...ok, mensaje: undefined }).ok).toBe(true);
  });
});

describe("respuestas a las preguntas del anunciante", () => {
  const ids = [11, 12];

  it("todas respondidas Sí o No", () => {
    expect(validarRespuestas(ids, { pregunta_11: "si", pregunta_12: "no" })).toEqual({
      ok: true,
      respuestas: [
        { pregunta_id: 11, respuesta: true },
        { pregunta_id: 12, respuesta: false },
      ],
    });
  });

  it("falta una: error en ese campo con el mensaje «Respondé Sí o No.»", () => {
    expect(validarRespuestas(ids, { pregunta_11: "si" })).toEqual({
      ok: false,
      errores: { [campoPregunta(12)]: msg("ctoRespuestaFalta") },
    });
  });

  it("solo vale «si» o «no» (nada de textos libres ni booleanos sueltos)", () => {
    expect(validarRespuestas(ids, { pregunta_11: "true", pregunta_12: "<b>no</b>" }).ok).toBe(false);
    expect(validarRespuestas(ids, { pregunta_11: true, pregunta_12: 1 }).ok).toBe(false);
  });

  it("una pregunta que no es del aviso no pasa (formulario armado a mano)", () => {
    const r = validarRespuestas(ids, { pregunta_11: "si", pregunta_12: "no", pregunta_99: "si" });
    expect(r.ok).toBe(false);
  });

  it("sin preguntas, no se pide nada", () => {
    expect(validarRespuestas([], {})).toEqual({ ok: true, respuestas: [] });
  });
});

describe("la sección es un dato", () => {
  it("Inmuebles, Vehículos y Servicios traen sus textos del PRD §5.5.4", () => {
    expect(msg(CONSULTA_POR_SECCION.inmuebles!.titulo)).toBe("Consultar por este aviso");
    expect(msg(CONSULTA_POR_SECCION.vehiculos!.titulo)).toBe("Consultar por este vehículo");
    expect(msg(CONSULTA_POR_SECCION.servicios!.titulo)).toBe("Contactar a este proveedor");
    expect(msg(CONSULTA_POR_SECCION.servicios!.boton)).toBe("Contactar");
    expect(msg(CONSULTA_POR_SECCION.servicios!.enviar)).toBe("Enviar mensaje");
    expect(msg(CONSULTA_POR_SECCION.servicios!.enviada)).toBe("Mensaje enviado");
    expect(msg(CONSULTA_POR_SECCION.vehiculos!.enviada)).toBe("Consulta enviada");
  });

  it("Empleos no es una sección de consulta (se postula)", () => {
    expect(CONSULTA_POR_SECCION.empleos).toBeUndefined();
  });

  it("el mensaje sugerido lleva el título y el código del aviso", () => {
    const i = CONSULTA_POR_SECCION.inmuebles!.intenciones[0]!;
    expect(textoIntencion(i, { titulo: "Casa en Añelo", codigo: "VM-2045" })).toBe(
      "Hola, ¿«Casa en Añelo» (VM-2045) sigue disponible? Me interesa alquilarla.",
    );
    expect(textoIntencion(CONSULTA_POR_SECCION.inmuebles!.intenciones[3]!, { titulo: "x", codigo: "y" })).toBe("");
  });
});

describe("mensajes repetidos", () => {
  it("se comparan sin mayúsculas ni espacios de más", () => {
    expect(mensajeNormalizado("  Hola   MUNDO\n")).toBe("hola mundo");
  });
});
