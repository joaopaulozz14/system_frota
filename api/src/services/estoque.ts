import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http.js";

export type ItemPeca = { peca_id: number; quantidade: number };

/**
 * Quanto o estoque de cada peça muda quando uma OS passa de "antes" para "depois".
 * Positivo = volta para o estoque; negativo = sai do estoque.
 */
function diferenca(antes: ItemPeca[], depois: ItemPeca[]) {
  const delta = new Map<number, number>();
  for (const i of antes) delta.set(i.peca_id, (delta.get(i.peca_id) ?? 0) + i.quantidade);
  for (const i of depois) delta.set(i.peca_id, (delta.get(i.peca_id) ?? 0) - i.quantidade);
  return delta;
}

/**
 * Aplica no estoque a mudança de peças de uma OS e registra cada movimentação.
 * Deve rodar dentro de uma transação: se faltar estoque de qualquer peça, nada é gravado.
 *
 * A saída usa "UPDATE ... WHERE quantidade >= X", então duas OS ao mesmo tempo
 * nunca conseguem deixar o estoque negativo.
 */
export async function aplicarPecasDaOS(
  tx: Prisma.TransactionClient,
  antes: ItemPeca[],
  depois: ItemPeca[],
  contexto: { usuario_id: number; os_id: number; observacao?: string },
) {
  for (const [peca_id, delta] of diferenca(antes, depois)) {
    if (delta === 0) continue;

    if (delta > 0) {
      await tx.peca.update({
        where: { id: peca_id },
        data: { quantidade: { increment: delta } },
      });
    } else {
      const saida = -delta;
      const { count } = await tx.peca.updateMany({
        where: { id: peca_id, quantidade: { gte: saida } },
        data: { quantidade: { decrement: saida } },
      });
      if (count === 0) {
        const peca = await tx.peca.findUnique({
          where: { id: peca_id },
          select: { nome: true, quantidade: true, unidade: true },
        });
        throw peca
          ? new HttpError(
              409,
              `Estoque insuficiente de ${peca.nome}: disponível ${peca.quantidade} ${peca.unidade}, pedido ${saida}`,
            )
          : new HttpError(400, `A peça ${peca_id} não existe`);
      }
    }

    await tx.movimentacaoEstoque.create({
      data: {
        peca_id,
        usuario_id: contexto.usuario_id,
        os_id: contexto.os_id,
        tipo: delta > 0 ? "DEVOLUCAO_OS" : "USO_OS",
        quantidade: Math.abs(delta),
        observacao: contexto.observacao,
      },
    });
  }
}
