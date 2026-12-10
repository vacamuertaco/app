import { describe, expect, it } from "vitest";
import robots from "../app/robots";

describe("robots.txt del BackOffice", () => {
  it("bloquea todo para todos los robots", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
  });
});
