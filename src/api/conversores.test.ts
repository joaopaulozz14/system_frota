import { describe, expect, it } from "vitest";
import {
  configDaApi,
  configParaApi,
  historicoDaApi,
  movimentacaoDaApi,
  notaDaApi,
  notaDetalhadaDaApi,
  notaParaApi,
  onibusDaApi,
  onibusParaApi,
  osDaApi,
  osParaApi,
  pecaDaApi,
  pecaParaApi,
  pedidoDaApi,
  perfilParaApi,
  statusOSParaApi,
  usuarioDaApi,
} from "./conversores";

describe("conversores da API", () => {
  it("converte usuário e perfil entre API e front-end", () => {
    expect(
      usuarioDaApi({
        id: 1,
        nome: "Ana",
        email: "ana@frota.local",
        perfil: "ADMIN",
        ativo: true,
      }),
    ).toEqual({
      id: 1,
      nome: "Ana",
      email: "ana@frota.local",
      perfil: "Admin",
      ativo: true,
    });

    expect(perfilParaApi("Admin")).toBe("ADMIN");
    expect(perfilParaApi("Gestor")).toBe("GESTOR");
    expect(perfilParaApi("Mecânico")).toBe("MECANICO");
  });

  it("converte ônibus entre API e front-end", () => {
    const daApi = onibusDaApi({
      id: 10,
      tipo: "ONIBUS",
      foto: null,
      placa: "ABC1D23",
      modelo: "Apache",
      marca: "Caio",
      ano: 2022,
      km_atual: 50000,
      proxima_revisao: null,
      km_ultima_troca_oleo: null,
      status: "EM_REVISAO",
    });

    expect(daApi).toEqual({
      id: 10,
      tipo: "onibus",
      foto: undefined,
      placa: "ABC1D23",
      modelo: "Apache",
      marca: "Caio",
      ano: 2022,
      km_atual: 50000,
      proxima_revisao: "",
      km_ultima_troca_oleo: undefined,
      status: "em_revisao",
    });

    expect(onibusParaApi(daApi)).toEqual({
      tipo: "ONIBUS",
      placa: "ABC1D23",
      modelo: "Apache",
      marca: "Caio",
      ano: 2022,
      km_atual: 50000,
      proxima_revisao: null,
      km_ultima_troca_oleo: null,
      status: "EM_REVISAO",
    });
  });

  it("converte peça entre API e front-end", () => {
    const daApi = pecaDaApi({
      id: 5,
      nome: "Filtro de ar",
      codigo: "FA-01",
      fabricante: "Mann",
      categoria: "Motor",
      descricao: null,
      unidade: "un",
      valor: 85,
      quantidade: 2,
      estoque_minimo: 5,
      status: "BAIXO_ESTOQUE",
      aplicacoes: ["Apache", "Torino"],
    });

    expect(daApi.status).toBe("Baixo estoque");
    expect(daApi.descricao).toBe("");
    expect(daApi.aplicacao).toEqual([
      { id: 1, modelo: "Apache" },
      { id: 2, modelo: "Torino" },
    ]);

    expect(pecaParaApi(daApi)).toEqual({
      nome: "Filtro de ar",
      codigo: "FA-01",
      fabricante: "Mann",
      categoria: "Motor",
      descricao: null,
      unidade: "un",
      valor: 85,
      estoque_minimo: 5,
      aplicacoes: ["Apache", "Torino"],
    });
  });

  it("converte status e dados de OS entre API e front-end", () => {
    expect(statusOSParaApi("Aberto")).toBe("ABERTO");
    expect(statusOSParaApi("Em andamento")).toBe("EM_ANDAMENTO");
    expect(statusOSParaApi("Fechado")).toBe("FECHADO");

    const os = osDaApi({
      id: 7,
      onibus_id: 1,
      descricao: "Troca de óleo",
      status: "EM_ANDAMENTO",
      tipo_manutencao: "PREVENTIVA",
      troca_oleo: true,
      km_registrado: 52000,
      data_abertura: "2026-05-10T15:30:00",
      data_fechamento: null,
      autor_abertura: { id: 1, nome: "Carlos" },
      pecas: [{ peca_id: 3, quantidade: 2 }],
    });

    expect(os.status).toBe("Em andamento");
    expect(os.tipo_manutencao).toBe("preventiva");
    expect(os.autor_abertura).toBe("Carlos");
    expect(os.data_abertura).toBe("2026-05-10");
    expect(os.data_fechamento).toBeNull();

    expect(osParaApi({ tipo_manutencao: "corretiva", descricao: "Freio" })).toEqual({
      tipo_manutencao: "CORRETIVA",
      descricao: "Freio",
    });
  });

  it("converte movimentação de estoque com valor Decimal em texto", () => {
    const mov = movimentacaoDaApi({
      id: 1,
      tipo: "ENTRADA",
      quantidade: 4,
      valor_unitario: "12.50",
      observacao: null,
      data: "2026-05-10T08:05:00",
      os_id: null,
      usuario: { id: 1, nome: "Ana" },
      compra: null,
    });

    expect(mov.tipo).toBe("entrada");
    expect(mov.valor_unitario).toBe(12.5);
    expect(mov.data).toBe("2026-05-10 08:05");
    expect(mov.usuario).toBe("Ana");
  });

  it("converte nota fiscal entre API e front-end", () => {
    const nota = notaDaApi({
      id: 1,
      numero: "123",
      serie: null,
      chave_acesso: null,
      fornecedor: "Auto Peças",
      cnpj_fornecedor: null,
      data_emissao: "2026-05-10T00:00:00.000Z",
      valor_total: 500,
      observacao: null,
      valor_lancado: 500,
      qtd_itens: 2,
      situacao: "CONFERIDA",
    });

    expect(nota.data_emissao).toBe("2026-05-10");
    expect(nota.situacao).toBe("conferida");

    expect(
      notaParaApi({
        numero: "123",
        serie: "",
        chave_acesso: "",
        fornecedor: "Auto Peças",
        cnpj_fornecedor: "",
        data_emissao: "2026-05-10",
        valor_total: 500,
        observacao: "",
      }),
    ).toEqual({
      numero: "123",
      serie: undefined,
      chave_acesso: undefined,
      fornecedor: "Auto Peças",
      cnpj_fornecedor: undefined,
      data_emissao: "2026-05-10",
      valor_total: 500,
      observacao: undefined,
    });
  });

  it("converte configurações entre API e front-end", () => {
    const cfg = configDaApi({
      nome_organizacao: "Prefeitura",
      intervalo_troca_oleo_km: 10000,
      aviso_antecedencia_km: 2000,
      itens_por_pagina: 15,
    });

    expect(cfg).toEqual({
      nomeOrganizacao: "Prefeitura",
      intervaloTrocaOleoKm: 10000,
      avisoAntecedenciaKm: 2000,
      itensPorPagina: 15,
    });

    expect(configParaApi(cfg)).toEqual({
      nome_organizacao: "Prefeitura",
      intervalo_troca_oleo_km: 10000,
      aviso_antecedencia_km: 2000,
      itens_por_pagina: 15,
    });
  });

  it("converte histórico da OS, nota detalhada e pedido de peça", () => {
    const historico = historicoDaApi({
      id: 7,
      onibus_id: 1,
      descricao: "Troca",
      status: "ABERTO",
      tipo_manutencao: "PREVENTIVA",
      troca_oleo: false,
      km_registrado: 10000,
      data_abertura: "2026-05-10T10:00:00",
      data_fechamento: null,
      pecas: [],
      historico: [{ acao: "OS criada", data: "2026-05-10T10:05:00", usuario: { nome: "Ana" } }],
    });
    expect(historico).toEqual([{ acao: "OS criada", data: "2026-05-10 10:05", autor: "Ana" }]);

    const notaDet = notaDetalhadaDaApi({
      id: 1,
      numero: "123",
      serie: null,
      chave_acesso: null,
      fornecedor: "Auto Peças",
      cnpj_fornecedor: null,
      data_emissao: "2026-05-10T00:00:00.000Z",
      valor_total: 100,
      observacao: null,
      valor_lancado: 100,
      qtd_itens: 1,
      situacao: "CONFERIDA",
      usuario: { nome: "Carlos" },
      compras: [
        {
          id: 9,
          data: "2026-05-10T11:30:00",
          os_id: 7,
          usuario: { nome: "Ana" },
          itens: [
            {
              id: 2,
              quantidade: 2,
              valor_unitario: 50,
              subtotal: 100,
              peca: { id: 3, nome: "Filtro", codigo: "F-1", unidade: "un" },
            },
          ],
        },
      ],
    });
    expect(notaDet.cadastrada_por).toBe("Carlos");
    expect(notaDet.itens).toHaveLength(1);
    expect(notaDet.itens[0]).toMatchObject({
      compra_id: 9,
      os_id: 7,
      data: "2026-05-10 11:30",
      usuario: "Ana",
      subtotal: 100,
    });

    const pedido = pedidoDaApi({
      id: 4,
      os_id: 7,
      descricao: "Pastilha",
      quantidade: 2,
      unidade: "jogo",
      fornecedor: null,
      previsao_entrega: null,
      observacao: null,
      status: "PENDENTE",
      data_pedido: "2026-05-10T09:00:00",
      usuario_id: 2,
      compra_id: null,
      data_conclusao: null,
      usuario: { id: 2, nome: "Marcos" },
      recebido_por: null,
      peca: null,
      os: { id: 7, descricao: "Freio", status: "EM_ANDAMENTO", onibus: { placa: "ABC1D23" } },
    });
    expect(pedido.status).toBe("pendente");
    expect(pedido.data_pedido).toBe("2026-05-10 09:00");
    expect(pedido.os).toEqual({ descricao: "Freio", status: "Em andamento", placa: "ABC1D23" });
    expect(pedido.pedido_por).toBe("Marcos");
  });
});
