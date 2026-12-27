import { describe, expect, it } from "vitest";
import { Prisma } from "../src/generated/prisma/client.js";
import { pecaJson, statusDaPeca } from "../src/lib/formatos.js";

describe("formatos", () => {
  describe("statusDaPeca", () => {
    it("retorna ESGOTADO quando quantidade <= 0", () => {
      expect(statusDaPeca(0, 5)).toBe("ESGOTADO");
      expect(statusDaPeca(-1, 5)).toBe("ESGOTADO");
    });

    it("retorna BAIXO_ESTOQUE quando quantidade <= estoque_minimo", () => {
      expect(statusDaPeca(5, 5)).toBe("BAIXO_ESTOQUE");
      expect(statusDaPeca(2, 5)).toBe("BAIXO_ESTOQUE");
    });

    it("retorna EM_ESTOQUE quando quantidade > estoque_minimo", () => {
      expect(statusDaPeca(6, 5)).toBe("EM_ESTOQUE");
      expect(statusDaPeca(1, 0)).toBe("EM_ESTOQUE");
    });
  });

  describe("pecaJson", () => {
    it("converte valor Decimal em número, achata aplicacoes e calcula status", () => {
      const json = pecaJson({
        id: 1,
        nome: "Filtro de óleo",
        valor: new Prisma.Decimal("49.90"),
        quantidade: 2,
        estoque_minimo: 5,
        aplicacoes: [{ modelo: "Apache" }, { modelo: "Torino" }],
      });

      expect(json).toEqual({
        id: 1,
        nome: "Filtro de óleo",
        valor: 49.9,
        quantidade: 2,
        estoque_minimo: 5,
        status: "BAIXO_ESTOQUE",
        aplicacoes: ["Apache", "Torino"],
      });
    });

    it("omite aplicacoes quando não foi carregada na consulta", () => {
      const json = pecaJson({
        id: 2,
        nome: "Óleo 15W40",
        valor: new Prisma.Decimal("30.00"),
        quantidade: 10,
        estoque_minimo: 5,
      });

      expect(json).not.toHaveProperty("aplicacoes");
      expect(json.valor).toBe(30);
      expect(json.status).toBe("EM_ESTOQUE");
    });
  });
});
