import { describe, expect, it } from "vitest";
import { leerVuelta, textosMantenimiento } from "@/lib/mantenimiento";

// 05/12/2026 es sábado. Argentina es UTC-3.
const ahora = new Date("2026-12-05T15:00:00-03:00");

describe("textosMantenimiento", () => {
  it("vuelve hoy: mismos textos que el diseño", () => {
    expect(textosMantenimiento(new Date("2026-12-05T23:30:00-03:00"), ahora)).toEqual({
      texto:
        "El sitio vuelve hoy a las 23:30. Tus avisos y tus datos están a salvo y siguen publicados cuando volvamos.",
      pildora: "Vuelve hoy, sábado 05/12, a las 23:30",
    });
  });

  it("vuelve otro día", () => {
    const t = textosMantenimiento(new Date("2026-12-07T08:05:00-03:00"), ahora);
    expect(t.pildora).toBe("Vuelve el lunes 07/12 a las 08:05");
    expect(t.texto).toMatch(/^El sitio vuelve el lunes 07\/12 a las 08:05\. /);
  });

  it("usa la hora de Argentina aunque la fecha venga en UTC", () => {
    expect(textosMantenimiento(new Date("2026-12-06T02:30:00Z"), ahora).pildora).toBe(
      "Vuelve hoy, sábado 05/12, a las 23:30",
    );
  });

  it("sin fecha, fecha inválida o ya pasada: no muestra hora", () => {
    const sin = { texto: "Tus avisos y tus datos están a salvo y siguen publicados cuando volvamos.", pildora: null };
    expect(textosMantenimiento(null, ahora)).toEqual(sin);
    expect(textosMantenimiento(leerVuelta("mañana"), ahora)).toEqual(sin);
    expect(textosMantenimiento(leerVuelta(undefined), ahora)).toEqual(sin);
    expect(textosMantenimiento(new Date("2026-12-05T10:00:00-03:00"), ahora)).toEqual(sin);
  });
});
