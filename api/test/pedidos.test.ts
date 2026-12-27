import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { api, criarOnibus, criarOS, criarPeca, criarUsuario, quantidadeEmEstoque } from "./fabricas.js";

type Usuario = Awaited<ReturnType<typeof criarUsuario>>;

/** Dados de uma peça catalogada no recebimento */
const pecaNova = (codigo = "PAST-001") => ({
  nome: "Pastilha de freio dianteira",
  codigo,
  fabricante: "Fras-le",
  categoria: "Freios",
  unidade: "jogo",
  aplicacoes: ["Modelo Teste"],
});

describe("Pedidos de peça", () => {
  let gestor: Usuario;
  let mecanico: Usuario;
  let osId: number;

  beforeEach(async () => {
    gestor = await criarUsuario("GESTOR");
    mecanico = await criarUsuario("MECANICO");
    const onibus = await criarOnibus();
    osId = (await criarOS(gestor.token, { onibus_id: onibus.id })).id;
  });

  /** O mecânico pede uma peça para a OS (como na tela) */
  async function pedir(dados: Record<string, unknown> = {}) {
    const res = await api(mecanico.token)
      .post("/api/pedidos")
      .send({ os_id: osId, descricao: "Pastilha de freio dianteira", quantidade: 2, ...dados });
    expect(res.status).toBe(201);
    return res.body as { id: number };
  }

  describe("pedir", () => {
    it("registra o pedido pendente sem mexer no catálogo nem no estoque", async () => {
      const res = await api(mecanico.token)
        .post("/api/pedidos")
        .send({
          os_id: osId,
          descricao: "Pastilha de freio dianteira",
          quantidade: 2,
          fornecedor: "Auto Peças X",
          previsao_entrega: "2027-01-10",
        });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        status: "PENDENTE",
        quantidade: 2,
        fornecedor: "Auto Peças X",
        previsao_entrega: "2027-01-10",
        peca_id: null,
        compra_id: null,
      });
      expect(await prisma.peca.count()).toBe(0);
      expect(await prisma.movimentacaoEstoque.count()).toBe(0);

      const historico = await prisma.historicoOS.findMany({ where: { os_id: osId } });
      expect(historico.map((h) => h.acao)).toContain("Pedido de peça: Pastilha de freio dianteira (2 un)");
    });

    it("não deixa pedir peça para uma OS fechada", async () => {
      await prisma.ordemServico.update({ where: { id: osId }, data: { status: "FECHADO" } });

      const res = await api(mecanico.token)
        .post("/api/pedidos")
        .send({ os_id: osId, descricao: "Filtro", quantidade: 1 });

      expect(res.status).toBe(409);
      expect(await prisma.pedidoPeca.count()).toBe(0);
    });

    it("exige a descrição da peça", async () => {
      const res = await api(mecanico.token)
        .post("/api/pedidos")
        .send({ os_id: osId, descricao: "  ", quantidade: 1 });

      expect(res.status).toBe(400);
    });
  });

  describe("receber", () => {
    it("com peça nova: cataloga, dá entrada no estoque e coloca a peça na OS", async () => {
      const pedido = await pedir();

      const res = await api(gestor.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ peca: pecaNova(), quantidade: 2, valor_unitario: 150, fornecedor: "Auto Peças X" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ status: "RECEBIDO", recebido_por: { id: gestor.id } });

      // a peça entrou no catálogo com os dados da entrega e o preço pago
      const peca = await prisma.peca.findUniqueOrThrow({
        where: { codigo: "PAST-001" },
        include: { aplicacoes: true },
      });
      expect(peca.fabricante).toBe("Fras-le");
      expect(Number(peca.valor)).toBe(150);
      expect(peca.aplicacoes.map((a) => a.modelo)).toEqual(["Modelo Teste"]);

      // entrou (compra) e saiu (uso na OS): o estoque fica como estava
      expect(peca.quantidade).toBe(0);
      const movimentos = await prisma.movimentacaoEstoque.findMany({
        where: { peca_id: peca.id },
        orderBy: { id: "asc" },
      });
      expect(movimentos.map((m) => [m.tipo, m.quantidade])).toEqual([
        ["ENTRADA", 2],
        ["USO_OS", 2],
      ]);

      // a peça está na OS e o pedido aponta para ela e para a compra
      const naOS = await prisma.osPeca.findUnique({
        where: { os_id_peca_id: { os_id: osId, peca_id: peca.id } },
      });
      expect(naOS?.quantidade).toBe(2);
      const recebido = await prisma.pedidoPeca.findUniqueOrThrow({ where: { id: pedido.id } });
      expect(recebido.peca_id).toBe(peca.id);
      const compra = await prisma.compra.findUniqueOrThrow({ where: { id: recebido.compra_id! } });
      expect(compra).toMatchObject({ os_id: osId, fornecedor: "Auto Peças X" });
    });

    it("com peça já cadastrada que já está na OS: soma a quantidade", async () => {
      const peca = await criarPeca({ quantidade: 1 });
      const onibus = await criarOnibus();
      const os = await criarOS(gestor.token, {
        onibus_id: onibus.id,
        pecas: [{ peca_id: peca.id, quantidade: 1 }],
      });
      osId = os.id;
      const pedido = await pedir({ quantidade: 3 });

      const res = await api(gestor.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ peca_id: peca.id, quantidade: 3, valor_unitario: 20 });

      expect(res.status).toBe(200);
      const naOS = await prisma.osPeca.findUniqueOrThrow({
        where: { os_id_peca_id: { os_id: os.id, peca_id: peca.id } },
      });
      expect(naOS.quantidade).toBe(4);
      expect(await quantidadeEmEstoque(peca.id)).toBe(0);
    });

    it("se a OS já foi fechada, a peça vai só para o estoque", async () => {
      const pedido = await pedir();
      await api(gestor.token).patch(`/api/ordens/${osId}/status`).send({ status: "FECHADO" });

      const res = await api(gestor.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ peca: pecaNova(), quantidade: 2, valor_unitario: 150 });

      expect(res.status).toBe(200);
      const peca = await prisma.peca.findUniqueOrThrow({ where: { codigo: "PAST-001" } });
      expect(peca.quantidade).toBe(2);
      expect(await prisma.osPeca.count({ where: { os_id: osId } })).toBe(0);
    });

    it("mecânico não pode receber", async () => {
      const pedido = await pedir();

      const res = await api(mecanico.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ peca: pecaNova(), quantidade: 2, valor_unitario: 150 });

      expect(res.status).toBe(403);
      expect(await prisma.peca.count()).toBe(0);
    });

    it("o mesmo pedido não pode ser recebido duas vezes", async () => {
      const pedido = await pedir();
      const receber = (codigo: string) =>
        api(gestor.token)
          .post(`/api/pedidos/${pedido.id}/receber`)
          .send({ peca: pecaNova(codigo), quantidade: 2, valor_unitario: 150 });

      expect((await receber("A-1")).status).toBe(200);
      const segunda = await receber("A-2");

      expect(segunda.status).toBe(409);
      expect(await prisma.peca.count()).toBe(1);
      expect(await prisma.compra.count()).toBe(1);
    });

    it("dois recebimentos ao mesmo tempo: só um passa", async () => {
      const pedido = await pedir();
      const receber = (codigo: string) =>
        api(gestor.token)
          .post(`/api/pedidos/${pedido.id}/receber`)
          .send({ peca: pecaNova(codigo), quantidade: 2, valor_unitario: 150 });

      const respostas = await Promise.all([receber("B-1"), receber("B-2")]);

      expect(respostas.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(await prisma.compra.count()).toBe(1);
      expect(await prisma.peca.count()).toBe(1);
    });

    it("se algo falhar, nada é gravado e o pedido continua pendente", async () => {
      await criarPeca({ codigo: "JA-EXISTE" });
      const pedido = await pedir();

      const res = await api(gestor.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ peca: pecaNova("JA-EXISTE"), quantidade: 2, valor_unitario: 150 });

      expect(res.status).toBe(409);
      const depois = await prisma.pedidoPeca.findUniqueOrThrow({ where: { id: pedido.id } });
      expect(depois.status).toBe("PENDENTE");
      expect(depois.recebido_por_id).toBeNull();
      expect(await prisma.compra.count()).toBe(0);
      expect(await prisma.movimentacaoEstoque.count()).toBe(0);
    });

    it("exige escolher uma peça do catálogo ou catalogar uma nova", async () => {
      const pedido = await pedir();

      const res = await api(gestor.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ quantidade: 2, valor_unitario: 150 });

      expect(res.status).toBe(400);
    });
  });

  describe("cancelar", () => {
    it("quem pediu pode cancelar, e o estoque não muda", async () => {
      const pedido = await pedir();

      const res = await api(mecanico.token).patch(`/api/pedidos/${pedido.id}/cancelar`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("CANCELADO");
      expect(res.body.data_conclusao).not.toBeNull();
      expect(await prisma.movimentacaoEstoque.count()).toBe(0);
    });

    it("outro mecânico não pode cancelar", async () => {
      const pedido = await pedir();
      const outro = await criarUsuario("MECANICO");

      const res = await api(outro.token).patch(`/api/pedidos/${pedido.id}/cancelar`);

      expect(res.status).toBe(403);
    });

    it("pedido já recebido não pode ser cancelado", async () => {
      const pedido = await pedir();
      await api(gestor.token)
        .post(`/api/pedidos/${pedido.id}/receber`)
        .send({ peca: pecaNova(), quantidade: 2, valor_unitario: 150 });

      const res = await api(gestor.token).patch(`/api/pedidos/${pedido.id}/cancelar`);

      expect(res.status).toBe(409);
    });
  });

  it("finalizar a OS com pedido pendente é permitido, mas fica no histórico", async () => {
    await pedir();

    const res = await api(gestor.token).patch(`/api/ordens/${osId}/status`).send({ status: "FECHADO" });

    expect(res.status).toBe(200);
    const historico = await prisma.historicoOS.findMany({ where: { os_id: osId } });
    expect(historico.map((h) => h.acao)).toContain(
      "OS finalizada com 1 pedido(s) de peça pendente(s)",
    );
  });
});
