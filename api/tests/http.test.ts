import type { Request } from "express";
import { describe, expect, it } from "vitest";
import { HttpError, idParam, textoBusca, usuarioLogado } from "../src/lib/http.js";

describe("helpers HTTP", () => {
  describe("idParam", () => {
    it("converte parâmetro numérico positivo", () => {
      const req = { params: { id: "42" } } as unknown as Request;
      expect(idParam(req)).toBe(42);
    });

    it("lança 400 para valores inválidos", () => {
      for (const invalido of ["abc", "0", "-5", "1.5", ""]) {
        const req = { params: { id: invalido } } as unknown as Request;
        expect(() => idParam(req)).toThrow(HttpError);
      }
    });
  });

  describe("usuarioLogado", () => {
    it("retorna o usuário quando presente", () => {
      const req = {
        usuario: { id: 1, nome: "Ana", perfil: "ADMIN" },
      } as unknown as Request;
      expect(usuarioLogado(req)).toEqual({ id: 1, nome: "Ana", perfil: "ADMIN" });
    });

    it("lança 401 quando não há usuário", () => {
      const req = {} as Request;
      expect(() => usuarioLogado(req)).toThrow("Faça login para continuar");
    });
  });

  describe("textoBusca", () => {
    it("remove espaços e transforma string vazia em undefined", () => {
      expect(textoBusca.parse("  filtro  ")).toBe("filtro");
      expect(textoBusca.parse("   ")).toBeUndefined();
      expect(textoBusca.parse(undefined)).toBeUndefined();
    });
  });
});
