import { beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/prisma.js";
import { api, criarOnibus, criarOS, criarPeca, criarUsuario, quantidadeEmEstoque } from "./fabricas.js";

describe("OS e estoque", () => {
  let gestor: Awaited<ReturnType<typeof criarUsuario>>;
  let onibus: Awaited<ReturnType<typeof criarOnibus>>;

  beforeEach(async () => {
    gestor = await criarUsuario("GESTOR");
    onibus = await criarOnibus({ km_atual: 10_000 });
  });

  it("criar uma OS com peças dá baixa no estoque e registra o uso", async () => {
    const peca = await criarPeca({ quantidade: 5 });

    const os = await criarOS(gestor.token, {
      onibus_id: onibus.id,
      pecas: [{ peca_id: peca.id, quantidade: 3 }],
    });

    expect(await quantidadeEmEstoque(peca.id)).toBe(2);
    const usos = await prisma.movimentacaoEstoque.findMany({ where: { os_id: os.id } });
    expect(usos).toMatchObject([{ tipo: "USO_OS", quantidade: 3, peca_id: peca.id }]);
  });

  it("não deixa a OS usar mais peças do que há no estoque, e não grava nada", async () => {
    const peca = await criarPeca({ quantidade: 2 });

    const res = await api(gestor.token)
      .post("/api/ordens")
      .send({
        onibus_id: onibus.id,
        km_registrado: 10_000,
        descricao: "Sem estoque",
        pecas: [{ peca_id: peca.id, quantidade: 5 }],
      });

    expect(res.status).toBe(409);
    expect(res.body.erro).toMatch(/Estoque insuficiente/);
    expect(await quantidadeEmEstoque(peca.id)).toBe(2);
    expect(await prisma.ordemServico.count()).toBe(0);
  });

  it("não aceita KM menor que o atual do ônibus", async () => {
    const res = await api(gestor.token)
      .post("/api/ordens")
      .send({ onibus_id: onibus.id, km_registrado: 9_000, descricao: "KM errado" });

    expect(res.status).toBe(400);
    expect(await prisma.ordemServico.count()).toBe(0);
  });

  it("editar a OS diminuindo as peças devolve a diferença ao estoque", async () => {
    const peca = await criarPeca({ quantidade: 5 });
    const os = await criarOS(gestor.token, {
      onibus_id: onibus.id,
      pecas: [{ peca_id: peca.id, quantidade: 4 }],
    });

    const res = await api(gestor.token)
      .put(`/api/ordens/${os.id}`)
      .send({
        onibus_id: onibus.id,
        km_registrado: 10_000,
        descricao: "Editada",
        pecas: [{ peca_id: peca.id, quantidade: 1 }],
      });

    expect(res.status).toBe(200);
    expect(await quantidadeEmEstoque(peca.id)).toBe(4);
    const devolucao = await prisma.movimentacaoEstoque.findFirst({
      where: { os_id: os.id, tipo: "DEVOLUCAO_OS" },
    });
    expect(devolucao?.quantidade).toBe(3);
  });

  it("excluir a OS devolve as peças ao estoque", async () => {
    const peca = await criarPeca({ quantidade: 5 });
    const os = await criarOS(gestor.token, {
      onibus_id: onibus.id,
      pecas: [{ peca_id: peca.id, quantidade: 5 }],
    });
    expect(await quantidadeEmEstoque(peca.id)).toBe(0);

    const res = await api(gestor.token).delete(`/api/ordens/${os.id}`);

    expect(res.status).toBe(204);
    expect(await quantidadeEmEstoque(peca.id)).toBe(5);
  });

  it("mecânico não pode excluir OS", async () => {
    const mecanico = await criarUsuario("MECANICO");
    const os = await criarOS(gestor.token, { onibus_id: onibus.id });

    const res = await api(mecanico.token).delete(`/api/ordens/${os.id}`);

    expect(res.status).toBe(403);
    expect(await prisma.ordemServico.count()).toBe(1);
  });

  it("com token inválido, a API recusa", async () => {
    const res = await api("token-invalido").get("/api/ordens");
    expect(res.status).toBe(401);
  });

  it("finalizar uma OS com troca de óleo registra a troca no veículo", async () => {
    const os = await criarOS(gestor.token, {
      onibus_id: onibus.id,
      km_registrado: 12_000,
      troca_oleo: true,
    });

    const res = await api(gestor.token).patch(`/api/ordens/${os.id}/status`).send({ status: "FECHADO" });

    expect(res.status).toBe(200);
    const veiculo = await prisma.onibus.findUniqueOrThrow({ where: { id: onibus.id } });
    expect(veiculo.km_ultima_troca_oleo).toBe(12_000);
  });

  it("não volta a troca de óleo para trás se o veículo já tem uma mais recente", async () => {
    await prisma.onibus.update({ where: { id: onibus.id }, data: { km_ultima_troca_oleo: 15_000 } });
    const os = await criarOS(gestor.token, {
      onibus_id: onibus.id,
      km_registrado: 12_000,
      troca_oleo: true,
    });

    await api(gestor.token).patch(`/api/ordens/${os.id}/status`).send({ status: "FECHADO" });

    const veiculo = await prisma.onibus.findUniqueOrThrow({ where: { id: onibus.id } });
    expect(veiculo.km_ultima_troca_oleo).toBe(15_000);
  });
});
