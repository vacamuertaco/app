import { describe, expect, it } from "vitest";
import {
  CV_MAXIMO_BYTES,
  detectarTipoCv,
  extensionCv,
  nombreCvVisible,
  revisarCv,
  validarDeclaracionCv,
} from "./cv";

const bytes = (...partes: (string | number[])[]) =>
  Uint8Array.from(partes.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));
const relleno = (n: number) => new Array<number>(n).fill(0x20);
const utf16 = (t: string) => [...t].flatMap((c) => [c.charCodeAt(0), 0]);

const PDF = bytes("%PDF-1.7\n", relleno(64), "%%EOF");
const DOCX = bytes([0x50, 0x4b, 0x03, 0x04], relleno(20), "[Content_Types].xml", relleno(10), "word/document.xml", relleno(10));
const DOC = bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], relleno(40), utf16("WordDocument"), relleno(10));

describe("CV: tipo real por la firma del archivo", () => {
  it("reconoce PDF, DOCX y DOC", () => {
    expect(detectarTipoCv(PDF)).toBe("pdf");
    expect(detectarTipoCv(DOCX)).toBe("docx");
    expect(detectarTipoCv(DOC)).toBe("doc");
  });

  it("un ZIP cualquiera, una planilla o un .xls viejo no son un CV", () => {
    const zip = bytes([0x50, 0x4b, 0x03, 0x04], relleno(40), "archivo.txt");
    const xlsx = bytes([0x50, 0x4b, 0x03, 0x04], relleno(20), "[Content_Types].xml", relleno(10), "xl/workbook.xml", relleno(10));
    const xls = bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], relleno(40), utf16("Workbook"), relleno(10));
    expect(detectarTipoCv(zip)).toBeNull();
    expect(detectarTipoCv(xlsx)).toBeNull();
    expect(detectarTipoCv(xls)).toBeNull();
  });

  it("scripts, ejecutables, imágenes y HTML con extensión falsa no pasan", () => {
    expect(detectarTipoCv(bytes("<html><script>alert(1)</script></html>", relleno(30)))).toBeNull();
    expect(detectarTipoCv(bytes("MZ", [0x90, 0x00], relleno(40)))).toBeNull();
    expect(detectarTipoCv(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], relleno(40)))).toBeNull();
    expect(detectarTipoCv(bytes("#!/bin/sh\nrm -rf /\n", relleno(30)))).toBeNull();
    expect(detectarTipoCv(bytes("%PD", relleno(30)))).toBeNull();
  });

  it("un PDF con texto antes de la firma no pasa (la firma va al principio)", () => {
    expect(detectarTipoCv(bytes("hola\n%PDF-1.4\n", relleno(30)))).toBeNull();
  });

  it("vacío o demasiado corto no pasa", () => {
    expect(detectarTipoCv(new Uint8Array())).toBeNull();
    expect(detectarTipoCv(bytes("%PDF-1"))).toBeNull();
  });
});

describe("CV: revisión completa", () => {
  it("acepta el tipo real igual al declarado", () => {
    expect(revisarCv(PDF, "pdf")).toEqual({ ok: true, tipo: "pdf" });
    expect(revisarCv(DOCX, "docx")).toEqual({ ok: true, tipo: "docx" });
    expect(revisarCv(DOC, "doc")).toEqual({ ok: true, tipo: "doc" });
  });

  it("extensión falsa: un DOCX llamado .pdf (o al revés) no pasa", () => {
    expect(revisarCv(DOCX, "pdf")).toEqual({ ok: false, error: "tipo" });
    expect(revisarCv(PDF, "docx")).toEqual({ ok: false, error: "tipo" });
    expect(revisarCv(DOC, "docx")).toEqual({ ok: false, error: "tipo" });
  });

  it("peso real mayor a 5 MB no pasa, aunque se haya declarado menos", () => {
    const grande = new Uint8Array(CV_MAXIMO_BYTES + 1);
    grande.set(PDF);
    expect(revisarCv(grande, "pdf")).toEqual({ ok: false, error: "peso" });
    const justo = new Uint8Array(CV_MAXIMO_BYTES);
    justo.set(PDF);
    expect(revisarCv(justo, "pdf")).toEqual({ ok: true, tipo: "pdf" });
  });

  it("archivo vacío no pasa", () => {
    expect(revisarCv(new Uint8Array(), "pdf")).toEqual({ ok: false, error: "tipo" });
  });
});

describe("CV: lo declarado antes de subir", () => {
  it("extensión admitida, sin importar mayúsculas", () => {
    expect(extensionCv("CV Lucas.PDF")).toBe("pdf");
    expect(extensionCv("cv.docx")).toBe("docx");
    expect(extensionCv("cv.doc")).toBe("doc");
    expect(extensionCv("cv.exe")).toBeNull();
    expect(extensionCv("cv.pdf.exe")).toBeNull();
    expect(extensionCv("cv")).toBeNull();
    expect(extensionCv("")).toBeNull();
  });

  it("peso: hasta 5 MB", () => {
    expect(validarDeclaracionCv("cv.pdf", 1000)).toEqual({ ok: true, tipo: "pdf" });
    expect(validarDeclaracionCv("cv.pdf", CV_MAXIMO_BYTES)).toEqual({ ok: true, tipo: "pdf" });
    expect(validarDeclaracionCv("cv.pdf", CV_MAXIMO_BYTES + 1)).toEqual({ ok: false, error: "peso" });
    expect(validarDeclaracionCv("cv.pdf", 0)).toEqual({ ok: false, error: "tipo" });
    expect(validarDeclaracionCv("cv.pdf", Number.NaN)).toEqual({ ok: false, error: "tipo" });
    expect(validarDeclaracionCv("cv.zip", 10)).toEqual({ ok: false, error: "tipo" });
  });
});

describe("CV: nombre para mostrar", () => {
  it("sin rutas, caracteres de control ni marcas HTML; con la extensión del tipo real", () => {
    expect(nombreCvVisible("../../etc/passwd.pdf", "pdf")).toBe("etcpasswd.pdf");
    expect(nombreCvVisible("<img src=x onerror=alert(1)>.pdf", "pdf")).toBe("img src=x onerror=alert(1).pdf");
    expect(nombreCvVisible("cv\r\nBcc: a@b.com.pdf", "pdf")).toBe("cvBcc a@b.com.pdf");
    expect(nombreCvVisible("   .pdf", "pdf")).toBe("cv.pdf");
    expect(nombreCvVisible("Mi CV.docx", "docx")).toBe("Mi CV.docx");
    expect(nombreCvVisible("x".repeat(500) + ".pdf", "pdf").length).toBeLessThanOrEqual(104);
  });
});
