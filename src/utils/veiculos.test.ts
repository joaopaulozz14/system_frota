import { describe, expect, it } from "vitest";
import { formatarTipoVeiculo, fotoDoVeiculo, prepararFoto, tiposVeiculo } from "./veiculos";

describe("veiculos", () => {
  describe("formatarTipoVeiculo", () => {
    it("retorna o rótulo correto para cada tipo conhecido", () => {
      for (const tipo of tiposVeiculo) {
        expect(formatarTipoVeiculo(tipo.valor)).toBe(tipo.rotulo);
      }
    });

    it("retorna 'Ônibus' como padrão para tipo desconhecido", () => {
      expect(formatarTipoVeiculo("desconhecido")).toBe("Ônibus");
      expect(formatarTipoVeiculo("")).toBe("Ônibus");
    });
  });

  describe("fotoDoVeiculo", () => {
    it("retorna a foto padrão quando o veículo não tem foto", () => {
      const padrao = fotoDoVeiculo(undefined);
      expect(padrao).toBeTruthy();
      expect(fotoDoVeiculo({})).toBe(padrao);
      expect(fotoDoVeiculo({ foto: "" })).toBe(padrao);
    });

    it("retorna a URL da foto quando cadastrada", () => {
      const url = fotoDoVeiculo({ foto: "onibus/abc.jpg" });
      expect(url).toContain("onibus/abc.jpg");
    });
  });

  describe("prepararFoto", () => {
    it("rejeita arquivos que não são JPG, PNG ou WEBP", async () => {
      const pdf = new File(["conteudo"], "arquivo.pdf", { type: "application/pdf" });
      await expect(prepararFoto(pdf)).rejects.toThrow("Escolha uma imagem JPG, PNG ou WEBP");
    });
  });
});
