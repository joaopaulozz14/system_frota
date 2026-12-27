import { describe, expect, it } from "vitest";
import { statusDaPeca } from "../src/lib/formatos.js";

// teste unitário: função pura, não usa o banco
describe("statusDaPeca", () => {
  it.each([
    [0, 5, "ESGOTADO"],
    [-1, 5, "ESGOTADO"],
    [5, 5, "BAIXO_ESTOQUE"],
    [3, 5, "BAIXO_ESTOQUE"],
    [6, 5, "EM_ESTOQUE"],
    [1, 0, "EM_ESTOQUE"],
  ] as const)("quantidade %i com mínimo %i → %s", (quantidade, minimo, esperado) => {
    expect(statusDaPeca(quantidade, minimo)).toBe(esperado);
  });
});
