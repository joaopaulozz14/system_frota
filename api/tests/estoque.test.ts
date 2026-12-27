import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "../src/generated/prisma/client.js";
import { HttpError } from "../src/lib/http.js";
import { aplicarPecasDaOS } from "../src/services/estoque.js";

function criarTxMock() {
  return {
    peca: {
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findUnique: vi.fn().mockResolvedValue(null),
    },
    movimentacaoEstoque: {
      create: vi.fn().mockResolvedValue({}),
    },
  };
}

const contexto = { usuario_id: 1, os_id: 10, observacao: "OS #10" };

describe("serviço aplicarPecasDaOS", () => {
  it("não altera estoque quando a quantidade não mudou", async () => {
    const tx = criarTxMock();

    await aplicarPecasDaOS(
      tx as unknown as Prisma.TransactionClient,
      [{ peca_id: 1, quantidade: 2 }],
      [{ peca_id: 1, quantidade: 2 }],
      contexto,
    );

    expect(tx.peca.update).not.toHaveBeenCalled();
    expect(tx.peca.updateMany).not.toHaveBeenCalled();
    expect(tx.movimentacaoEstoque.create).not.toHaveBeenCalled();
  });

  it("dá baixa no estoque e registra USO_OS quando a quantidade aumenta", async () => {
    const tx = criarTxMock();

    await aplicarPecasDaOS(
      tx as unknown as Prisma.TransactionClient,
      [{ peca_id: 1, quantidade: 1 }],
      [{ peca_id: 1, quantidade: 4 }],
      contexto,
    );

    expect(tx.peca.updateMany).toHaveBeenCalledWith({
      where: { id: 1, quantidade: { gte: 3 } },
      data: { quantidade: { decrement: 3 } },
    });
    expect(tx.movimentacaoEstoque.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        peca_id: 1,
        tipo: "USO_OS",
        quantidade: 3,
      }),
    });
  });

  it("devolve ao estoque e registra DEVOLUCAO_OS quando a quantidade diminui", async () => {
    const tx = criarTxMock();

    await aplicarPecasDaOS(
      tx as unknown as Prisma.TransactionClient,
      [{ peca_id: 1, quantidade: 5 }],
      [{ peca_id: 1, quantidade: 2 }],
      contexto,
    );

    expect(tx.peca.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { quantidade: { increment: 3 } },
    });
    expect(tx.movimentacaoEstoque.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        peca_id: 1,
        tipo: "DEVOLUCAO_OS",
        quantidade: 3,
      }),
    });
  });

  it("lança 409 quando o estoque é insuficiente", async () => {
    const tx = criarTxMock();
    tx.peca.updateMany.mockResolvedValue({ count: 0 });
    tx.peca.findUnique.mockResolvedValue({
      nome: "Filtro de óleo",
      quantidade: 1,
      unidade: "un",
    });

    await expect(
      aplicarPecasDaOS(
        tx as unknown as Prisma.TransactionClient,
        [],
        [{ peca_id: 1, quantidade: 3 }],
        contexto,
      ),
    ).rejects.toMatchObject({
      status: 409,
      message: "Estoque insuficiente de Filtro de óleo: disponível 1 un, pedido 3",
    });
  });

  it("lança 400 quando a peça não existe", async () => {
    const tx = criarTxMock();
    tx.peca.updateMany.mockResolvedValue({ count: 0 });
    tx.peca.findUnique.mockResolvedValue(null);

    await expect(
      aplicarPecasDaOS(
        tx as unknown as Prisma.TransactionClient,
        [],
        [{ peca_id: 99, quantidade: 1 }],
        contexto,
      ),
    ).rejects.toBeInstanceOf(HttpError);
  });
});
