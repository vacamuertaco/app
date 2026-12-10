import { describe, expect, it } from "vitest";
import { esquemaEmpresa, inicialesPerfil, normalizarSitioWeb, sitioWebParaMostrar } from "./empresa";
import { detectarTipoImagen, LOGO_MAXIMO_BYTES, prepararLogo } from "./imagen";
import { msg } from "./mensajes";
import { validar } from "./cuenta";

const base = {
  tipo: "empresa",
  nombre: "  Logística   del Sur ",
  descripcion: "Transporte de cargas.",
  anios: "14",
  personal: "51_200",
  sitioWeb: "logisticadelsur.com.ar",
  emailConsultas: "Mariela@LogisticaDelSur.com.ar",
  whatsapp: "9 299 555-0101",
  localidad: "12",
  direccion: "Parque Industrial Neuquén, lote 14",
  razonSocial: "Logística del Sur S.R.L.",
  cuit: "20-12345678-6",
  condicionIva: "responsable_inscripto",
  emailFacturas: "administracion@logisticadelsur.com.ar",
  domicilioFiscal: "Av. Argentina 1450, Neuquén Capital (NQ)",
};

describe("Mi empresa: esquema", () => {
  it("separa el perfil público (empresa) de lo privado (anunciante) y normaliza", () => {
    const r = validar(esquemaEmpresa, base);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.datos.empresa).toEqual({
      nombre: "Logística del Sur",
      descripcion: "Transporte de cargas.",
      anios_en_la_zona: 14,
      personal: "51_200",
      sitio_web: "https://logisticadelsur.com.ar/",
      localidad_id: 12,
      direccion: "Parque Industrial Neuquén, lote 14",
    });
    expect(r.datos.anunciante).toEqual({
      tipo: "empresa",
      razon_social: "Logística del Sur S.R.L.",
      cuit: "20123456786",
      email_consultas: "mariela@logisticadelsur.com.ar",
      whatsapp: "92995550101",
      condicion_iva: "responsable_inscripto",
      email_facturas: "administracion@logisticadelsur.com.ar",
      domicilio_fiscal: "Av. Argentina 1450, Neuquén Capital (NQ)",
    });
  });

  it("los opcionales vacíos quedan en null", () => {
    const r = validar(esquemaEmpresa, {
      ...base,
      descripcion: "",
      anios: "",
      personal: "",
      sitioWeb: "",
      emailConsultas: "",
      whatsapp: "",
      localidad: "",
      direccion: "",
      cuit: "",
      condicionIva: "",
      emailFacturas: "",
      domicilioFiscal: "",
    });
    expect(r.ok && Object.values(r.datos.empresa).filter((v) => v === null).length).toBe(6);
    expect(r.ok && r.datos.anunciante.cuit).toBe(null);
  });

  it("nombre obligatorio, con el texto de cada tipo", () => {
    expect(validar(esquemaEmpresa, { ...base, nombre: " " })).toEqual({ ok: false, errores: { nombre: msg("empresaNombre") } });
    expect(validar(esquemaEmpresa, { ...base, tipo: "persona", nombre: "" })).toEqual({
      ok: false,
      errores: { nombre: msg("nombreObligatorio") },
    });
  });

  it("una empresa necesita razón social; una persona no", () => {
    expect(validar(esquemaEmpresa, { ...base, razonSocial: "" })).toEqual({
      ok: false,
      errores: { razonSocial: msg("razonSocialObligatoria") },
    });
    const p = validar(esquemaEmpresa, { ...base, tipo: "persona", razonSocial: "" });
    expect(p.ok && p.datos.anunciante).toMatchObject({ tipo: "particular", razon_social: null });
  });

  it("una persona no guarda «Personal»", () => {
    const p = validar(esquemaEmpresa, { ...base, tipo: "persona" });
    expect(p.ok && p.datos.empresa.personal).toBe(null);
  });

  it("CUIT: largo y dígito verificador", () => {
    expect(validar(esquemaEmpresa, { ...base, cuit: "20-1234567" })).toEqual({ ok: false, errores: { cuit: msg("cuitLargo") } });
    expect(validar(esquemaEmpresa, { ...base, cuit: "20-12345678-0" })).toEqual({
      ok: false,
      errores: { cuit: msg("cuitInvalido") },
    });
  });

  it.each([
    ["anios", "200", "empresaAnios"],
    ["anios", "-1", "empresaAnios"],
    ["personal", "mil", "avisoOpcionInvalida"],
    ["sitioWeb", "javascript:alert(1)", "empresaWeb"],
    ["sitioWeb", "sin-punto", "empresaWeb"],
    ["emailConsultas", "no-es-mail", "empresaMail"],
    ["emailFacturas", "a@b", "empresaMail"],
    ["whatsapp", "123", "empresaWhatsapp"],
    ["localidad", "x1", "avisoOpcionInvalida"],
    ["condicionIva", "otra", "avisoOpcionInvalida"],
    ["descripcion", "x".repeat(601), "empresaPresentacionLarga"],
    ["direccion", "x".repeat(201), "empresaDireccionLarga"],
    ["domicilioFiscal", "x".repeat(201), "empresaDomicilioLargo"],
  ] as const)("%s = %s → %s", (campo, valor, clave) => {
    expect(validar(esquemaEmpresa, { ...base, [campo]: valor })).toEqual({ ok: false, errores: { [campo]: msg(clave) } });
  });

  it("sitio web: acepta dominio o URL http(s), nada más", () => {
    expect(normalizarSitioWeb("instagram.com/logisticadelsur")).toBe("https://instagram.com/logisticadelsur");
    expect(normalizarSitioWeb("http://ejemplo.com.ar")).toBe("http://ejemplo.com.ar/");
    expect(normalizarSitioWeb("ftp://ejemplo.com")).toBe(false);
    expect(normalizarSitioWeb("https://usuario:clave@ejemplo.com")).toBe(false);
    expect(normalizarSitioWeb("  ")).toBe(null);
    expect(sitioWebParaMostrar("https://logisticadelsur.com.ar/")).toBe("logisticadelsur.com.ar");
  });

  it("iniciales como el diseño", () => {
    expect(inicialesPerfil("Logística del Sur")).toBe("LD");
    expect(inicialesPerfil("mariela quiroga")).toBe("MQ");
  });
});

// ---------------------------------------------------------------- imágenes
const bytes = (...partes: (number[] | string | Uint8Array)[]) => {
  const out: number[] = [];
  for (const p of partes) {
    if (typeof p === "string") for (const c of p) out.push(c.charCodeAt(0));
    else out.push(...p);
  }
  return new Uint8Array(out);
};
const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const le32 = (n: number) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
const pngChunk = (tipo: string, datos: string | number[]) => {
  const d = typeof datos === "string" ? bytes(datos) : new Uint8Array(datos);
  return bytes(be32(d.length), tipo, d, [0, 0, 0, 0]);
};
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const contiene = (b: Uint8Array, t: string) => new TextDecoder("latin1").decode(b).includes(t);

describe("logo: tipo real y metadatos", () => {
  const png = bytes(
    FIRMA_PNG,
    pngChunk("IHDR", Array(13).fill(1)),
    pngChunk("tEXt", "Author\0Mariela"),
    pngChunk("eXIf", "GPS-27.1"),
    pngChunk("IDAT", [1, 2, 3]),
    pngChunk("IEND", []),
  );
  const jpg = bytes(
    [0xff, 0xd8],
    [0xff, 0xe0, 0, 7],
    "JFIF\0",
    [0xff, 0xe1, 0, 13],
    "Exif\0GPS-27",
    [0xff, 0xfe, 0, 7],
    "Hola!",
    [0xff, 0xdb, 0, 4, 9, 9],
    [0xff, 0xda, 0, 4, 1, 2],
    [5, 6, 7, 0xff, 0xd9],
  );
  const vp8l = bytes("VP8L", le32(4), [1, 2, 3, 4]);
  const exif = bytes("EXIF", le32(6), "GPS-27");
  const vp8x = bytes("VP8X", le32(10), [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const cuerpo = bytes(vp8x, vp8l, exif);
  const webp = bytes("RIFF", le32(cuerpo.length + 4), "WEBP", cuerpo);

  it("detecta por la firma, no por el nombre", () => {
    expect(detectarTipoImagen(png)).toBe("png");
    expect(detectarTipoImagen(jpg)).toBe("jpg");
    expect(detectarTipoImagen(webp)).toBe("webp");
    expect(detectarTipoImagen(bytes('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg">'))).toBe("svg");
    expect(detectarTipoImagen(bytes("\uFEFF  <svg onload=alert(1)>"))).toBe("svg");
    expect(detectarTipoImagen(bytes("<html><script>alert(1)</script>"))).toBe(null);
    expect(detectarTipoImagen(bytes("GIF89a"))).toBe(null);
  });

  it("rechaza SVG, otros tipos, vacíos y más de 2 MB", () => {
    expect(prepararLogo(bytes("<svg></svg>"))).toEqual({ ok: false, error: "logoSvg" });
    expect(prepararLogo(bytes("GIF89a......"))).toEqual({ ok: false, error: "logoTipo" });
    expect(prepararLogo(new Uint8Array())).toEqual({ ok: false, error: "logoTipo" });
    const grande = new Uint8Array(LOGO_MAXIMO_BYTES + 1);
    grande.set(FIRMA_PNG);
    expect(prepararLogo(grande)).toEqual({ ok: false, error: "logoPeso" });
  });

  it("rechaza un archivo con la firma correcta pero roto", () => {
    expect(prepararLogo(bytes(FIRMA_PNG, pngChunk("IDAT", [1])))).toEqual({ ok: false, error: "logoTipo" });
    expect(prepararLogo(bytes(FIRMA_PNG, pngChunk("IHDR", Array(13).fill(1))))).toEqual({ ok: false, error: "logoTipo" });
    expect(prepararLogo(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 90]))).toEqual({ ok: false, error: "logoTipo" });
    expect(prepararLogo(bytes("RIFF", le32(200), "WEBP"))).toEqual({ ok: false, error: "logoTipo" });
  });

  it("PNG: quita texto y EXIF, conserva la imagen", () => {
    const r = prepararLogo(png);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.mime).toBe("image/png");
    expect(contiene(r.datos, "Mariela") || contiene(r.datos, "GPS")).toBe(false);
    expect(contiene(r.datos, "IHDR") && contiene(r.datos, "IDAT") && contiene(r.datos, "IEND")).toBe(true);
  });

  it("JPG: quita EXIF y comentarios, conserva JFIF y el escaneo", () => {
    const r = prepararLogo(jpg);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.mime).toBe("image/jpeg");
    expect(contiene(r.datos, "GPS") || contiene(r.datos, "Hola")).toBe(false);
    expect(contiene(r.datos, "JFIF")).toBe(true);
    expect(Array.from(r.datos.slice(-5))).toEqual([5, 6, 7, 0xff, 0xd9]);
  });

  it("WebP: quita EXIF, apaga la bandera y corrige el tamaño", () => {
    const r = prepararLogo(webp);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.mime).toBe("image/webp");
    expect(contiene(r.datos, "GPS")).toBe(false);
    const tamano = r.datos[4]! | (r.datos[5]! << 8) | (r.datos[6]! << 16) | (r.datos[7]! << 24);
    expect(tamano + 8).toBe(r.datos.length);
    expect(r.datos[20]! & 0x0c).toBe(0);
  });
});
