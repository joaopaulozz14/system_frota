import { describe, expect, it, vi, afterEach } from "vitest";
import {
  agora,
  corStatusOS,
  corStatusPeca,
  corTipoManutencao,
  formatarChaveAcesso,
  formatarCnpj,
  formatarData,
  formatarKm,
  formatarMoeda,
  formatarStatusOnibus,
  formatarTipoManutencao,
  hoje,
} from "./formatadores";

describe("formatadores", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  describe("hoje e agora", () => {
    it("formata a data e hora atuais no padrão ISO local", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 11, 5, 9, 7)); // 05/12/2026 09:07 local

      expect(hoje()).toBe("2026-12-05");
      expect(agora()).toBe("2026-12-05 09:07");
    });
  });

  describe("formatarMoeda", () => {
    it("formata valores em reais (BRL)", () => {
      // toLocaleString usa espaço não separável (\u00a0) entre R$ e o número
      const normalizado = (v: string) => v.replace(/\u00a0/g, " ");
      expect(normalizado(formatarMoeda(1500))).toBe("R$ 1.500,00");
      expect(normalizado(formatarMoeda(0))).toBe("R$ 0,00");
      expect(normalizado(formatarMoeda(49.9))).toBe("R$ 49,90");
    });
  });

  describe("formatarKm", () => {
    it("formata números e strings numéricas com separador de milhar", () => {
      expect(formatarKm(185000)).toBe("185.000 km");
      expect(formatarKm("1234")).toBe("1.234 km");
      expect(formatarKm(0)).toBe("0 km");
    });

    it("retorna '-' para valores vazios e preserva texto não numérico", () => {
      expect(formatarKm(undefined)).toBe("-");
      expect(formatarKm(null)).toBe("-");
      expect(formatarKm("")).toBe("-");
      expect(formatarKm("abc")).toBe("abc");
    });
  });

  describe("formatarData", () => {
    it("converte ISO com ou sem hora para o padrão brasileiro", () => {
      expect(formatarData("2024-01-10")).toBe("10/01/2024");
      expect(formatarData("2024-01-10 09:10")).toBe("10/01/2024 09:10");
      expect(formatarData("2024-01-10T09:10:45Z")).toBe("10/01/2024 09:10");
    });

    it("retorna '-' para vazio e preserva formatos inválidos", () => {
      expect(formatarData(undefined)).toBe("-");
      expect(formatarData(null)).toBe("-");
      expect(formatarData("10/01/2024")).toBe("10/01/2024");
    });
  });

  describe("status e cores", () => {
    it("formata status do ônibus", () => {
      expect(formatarStatusOnibus("ativo")).toBe("Ativo");
      expect(formatarStatusOnibus("inativo")).toBe("Inativo");
      expect(formatarStatusOnibus("em_revisao")).toBe("Em revisão");
      expect(formatarStatusOnibus("em_manutencao")).toBe("Em manutenção");
      expect(formatarStatusOnibus(undefined)).toBe("-");
      expect(formatarStatusOnibus("desconhecido")).toBe("desconhecido");
    });

    it("retorna classes Bootstrap corretas para status de OS e peça", () => {
      expect(corStatusOS("Fechado")).toBe("bg-danger");
      expect(corStatusOS("Aberto")).toBe("bg-success");
      expect(corStatusOS("Em andamento")).toBe("bg-warning text-dark");

      expect(corStatusPeca("Esgotado")).toBe("bg-danger");
      expect(corStatusPeca("Em estoque")).toBe("bg-success");
      expect(corStatusPeca("Baixo estoque")).toBe("bg-warning text-dark");
    });

    it("formata e define cor para tipo de manutenção", () => {
      expect(formatarTipoManutencao("preventiva")).toBe("Preventiva");
      expect(formatarTipoManutencao("preditiva")).toBe("Preditiva");
      expect(formatarTipoManutencao("corretiva")).toBe("Corretiva");
      expect(formatarTipoManutencao(undefined)).toBe("-");

      expect(corTipoManutencao("preventiva")).toBe("bg-success");
      expect(corTipoManutencao("preditiva")).toBe("bg-info text-dark");
      expect(corTipoManutencao("corretiva")).toBe("bg-warning text-dark");
      expect(corTipoManutencao("outro")).toBe("bg-secondary");
    });
  });

  describe("formatarCnpj e formatarChaveAcesso", () => {
    it("formata CNPJ de 14 dígitos e preserva valores inválidos", () => {
      expect(formatarCnpj("12345678000190")).toBe("12.345.678/0001-90");
      expect(formatarCnpj("12.345.678/0001-90")).toBe("12.345.678/0001-90");
      expect(formatarCnpj("123")).toBe("123");
      expect(formatarCnpj(undefined)).toBe("-");
    });

    it("agrupa chave de acesso em blocos de 4 dígitos", () => {
      expect(formatarChaveAcesso("123456789012")).toBe("1234 5678 9012");
      expect(formatarChaveAcesso(undefined)).toBe("-");
    });
  });
});
