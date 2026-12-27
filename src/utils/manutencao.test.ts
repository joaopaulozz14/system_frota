import { describe, expect, it } from "vitest";
import { custoEmPecas, kmMedioPorDia, situacaoManutencao, textoFalta } from "./manutencao";
import type { ConfigType } from "../types/configType";
import type { OnibusType } from "../types/onibusType";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { PecaType } from "../types/pecaType";

const configBase: ConfigType = {
  nomeOrganizacao: "Prefeitura de Corumbá",
  intervaloTrocaOleoKm: 10000,
  avisoAntecedenciaKm: 2000,
  itensPorPagina: 10,
};

function criarOnibus(overrides: Partial<OnibusType> = {}): OnibusType {
  return {
    id: 1,
    tipo: "onibus",
    placa: "ABC1D23",
    modelo: "Apache",
    marca: "Caio",
    ano: 2022,
    km_atual: 50000,
    proxima_revisao: "60000",
    status: "ativo",
    km_ultima_troca_oleo: 45000,
    ...overrides,
  };
}

function criarOS(overrides: Partial<OrdemServicoType> = {}): OrdemServicoType {
  return {
    id: 1,
    onibus_id: 1,
    descricao: "Manutenção",
    status: "Fechado",
    tipo_manutencao: "preventiva",
    troca_oleo: false,
    km_registrado: 50000,
    data_abertura: "2026-01-01",
    autor_abertura: "Admin",
    data_fechamento: "2026-01-02",
    pecas: [],
    observacoes: [],
    ...overrides,
  };
}

describe("manutencao", () => {
  describe("situacaoManutencao", () => {
    it("identifica troca de óleo e revisão em dia (ok)", () => {
      const bus = criarOnibus({
        km_atual: 48000,
        km_ultima_troca_oleo: 45000,
        proxima_revisao: "60000",
      });

      const res = situacaoManutencao(bus, configBase);
      expect(res.proximaTrocaOleo).toBe(55000);
      expect(res.faltaOleo).toBe(7000);
      expect(res.nivelOleo).toBe("ok");
      expect(res.proximaRevisao).toBe(60000);
      expect(res.faltaRevisao).toBe(12000);
      expect(res.nivelRevisao).toBe("ok");
    });

    it("marca como 'proxima' quando falta <= avisoAntecedenciaKm", () => {
      const bus = criarOnibus({
        km_atual: 53000,
        km_ultima_troca_oleo: 45000,
        proxima_revisao: "55000",
      });

      const res = situacaoManutencao(bus, configBase);
      expect(res.faltaOleo).toBe(2000);
      expect(res.nivelOleo).toBe("proxima");
      expect(res.faltaRevisao).toBe(2000);
      expect(res.nivelRevisao).toBe("proxima");
    });

    it("marca como 'atrasada' quando falta <= 0", () => {
      const bus = criarOnibus({
        km_atual: 56000,
        km_ultima_troca_oleo: 45000,
        proxima_revisao: "55000",
      });

      const res = situacaoManutencao(bus, configBase);
      expect(res.faltaOleo).toBe(-1000);
      expect(res.nivelOleo).toBe("atrasada");
      expect(res.faltaRevisao).toBe(-1000);
      expect(res.nivelRevisao).toBe("atrasada");
    });

    it("usa km_atual quando não há troca de óleo registrada e ignora revisão vazia", () => {
      const bus = criarOnibus({
        km_atual: 50000,
        km_ultima_troca_oleo: undefined,
        proxima_revisao: "",
      });

      const res = situacaoManutencao(bus, configBase);
      expect(res.proximaTrocaOleo).toBe(60000);
      expect(res.faltaOleo).toBe(10000);
      expect(res.nivelOleo).toBe("ok");
      expect(res.proximaRevisao).toBe(0);
      expect(res.nivelRevisao).toBe("ok");
    });
  });

  describe("textoFalta", () => {
    it("formata texto para km restante ou atrasado", () => {
      expect(textoFalta(1200)).toBe("faltam 1.200 km");
      expect(textoFalta(0)).toBe("atrasada em 0 km");
      expect(textoFalta(-3000)).toBe("atrasada em 3.000 km");
    });
  });

  describe("kmMedioPorDia", () => {
    it("retorna null quando há menos de 2 OS ou todas na mesma data", () => {
      expect(kmMedioPorDia([])).toBeNull();
      expect(kmMedioPorDia([criarOS()])).toBeNull();
      expect(
        kmMedioPorDia([
          criarOS({ id: 1, data_abertura: "2026-01-10", km_registrado: 1000 }),
          criarOS({ id: 2, data_abertura: "2026-01-10", km_registrado: 1200 }),
        ]),
      ).toBeNull();
    });

    it("calcula a média arredondada independente da ordem de entrada", () => {
      const ordens = [
        criarOS({ id: 2, data_abertura: "2026-01-11", km_registrado: 2500 }),
        criarOS({ id: 1, data_abertura: "2026-01-01", km_registrado: 1000 }),
      ];

      expect(kmMedioPorDia(ordens)).toBe(150);
    });

    it("nunca retorna valor negativo se o km cair", () => {
      const ordens = [
        criarOS({ id: 1, data_abertura: "2026-01-01", km_registrado: 5000 }),
        criarOS({ id: 2, data_abertura: "2026-01-11", km_registrado: 4000 }),
      ];

      expect(kmMedioPorDia(ordens)).toBe(0);
    });
  });

  describe("custoEmPecas", () => {
    it("soma o valor total das peças usadas nas OS e ignora peças não encontradas", () => {
      const pecas: PecaType[] = [
        {
          id: 1,
          nome: "Filtro de óleo",
          codigo: "FO-1",
          fabricante: "Tecfil",
          descricao: "",
          unidade: "un",
          quantidade: 10,
          estoque_minimo: 2,
          status: "Em estoque",
          categoria: "Motor",
          valor: 50,
        },
        {
          id: 2,
          nome: "Óleo 15W40",
          codigo: "OL-2",
          fabricante: "Lubrax",
          descricao: "",
          unidade: "L",
          quantidade: 20,
          estoque_minimo: 5,
          status: "Em estoque",
          categoria: "Lubrificantes",
          valor: 30,
        },
      ];

      const ordens = [
        criarOS({
          id: 1,
          pecas: [
            { peca_id: 1, quantidade: 2 },
            { peca_id: 2, quantidade: 3 },
          ],
        }),
        criarOS({
          id: 2,
          pecas: [{ peca_id: 999, quantidade: 5 }],
        }),
      ];

      expect(custoEmPecas(ordens, pecas)).toBe(190);
    });
  });
});
