import { describe, expect, it } from "vitest";
import { POLITICA_PAUSA, vencimientoAlReactivar } from "./pausa";

const venceEn = new Date("2026-12-31T00:00:00Z");
const pausadaEn = new Date("2026-12-10T00:00:00Z");
const ahora = new Date("2026-12-15T00:00:00Z");

describe("política de pausa (pendiente de aprobación DA-17)", () => {
  it("la vigente es la propuesta DA-17: el reloj sigue corriendo", () => {
    expect(POLITICA_PAUSA).toBe("reloj_corre");
  });

  it("reloj_corre: reactivar no toca vence_en", () => {
    expect(vencimientoAlReactivar("reloj_corre", { venceEn, pausadaEn, ahora })).toBeUndefined();
  });

  it("reloj_detenido (alternativa): corre vence_en lo que duró la pausa", () => {
    expect(vencimientoAlReactivar("reloj_detenido", { venceEn, pausadaEn, ahora })?.toISOString()).toBe(
      "2027-01-05T00:00:00.000Z",
    );
  });

  it("reloj_detenido sin datos suficientes no toca vence_en", () => {
    expect(vencimientoAlReactivar("reloj_detenido", { venceEn, pausadaEn: null, ahora })).toBeUndefined();
    expect(vencimientoAlReactivar("reloj_detenido", { venceEn: null, pausadaEn, ahora })).toBeUndefined();
  });
});
