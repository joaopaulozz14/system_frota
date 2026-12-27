import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http.js";
import { verificarDuplicada, type DadosNotaFiscal } from "../routes/notas.routes.js";

export type DadosCompra = {
  /** Nota já cadastrada */
  nota_fiscal_id?: number;
  /** Ou uma nota nova, cadastrada junto com a compra */
  nota_fiscal?: DadosNotaFiscal;
  /** Só para compras sem nota */
  fornecedor: string | null;
  observacao: string | null;
  /** OS para a qual a compra foi feita */
  os_id?: number | null;
  /** Grava o preço pago como o novo valor de cada peça */
  atualizar_valor: boolean;
  itens: { peca_id: number; quantidade: number; valor_unitario?: number | null }[];
};

/**
 * Registra a entrada de uma ou várias peças no estoque (com ou sem nota fiscal).
 * Cada peça vira uma movimentação de ENTRADA. Deve rodar dentro de uma transação.
 * Usado pela rota de compras e pelo recebimento de pedidos de peça.
 */
export async function registrarCompra(
  tx: Prisma.TransactionClient,
  usuario_id: number,
  { itens, atualizar_valor, os_id, nota_fiscal, nota_fiscal_id, ...dados }: DadosCompra,
) {
  if (os_id && !(await tx.ordemServico.findUnique({ where: { id: os_id }, select: { id: true } }))) {
    throw new HttpError(400, `A OS #${os_id} não existe`);
  }

  const ids = itens.map((i) => i.peca_id);
  const encontradas = await tx.peca.count({ where: { id: { in: ids } } });
  if (encontradas !== ids.length) throw new HttpError(400, "Alguma das peças não existe mais");

  let nota: { id: number; numero: string; fornecedor: string } | null = null;
  if (nota_fiscal_id) {
    nota = await tx.notaFiscal.findUnique({
      where: { id: nota_fiscal_id },
      select: { id: true, numero: true, fornecedor: true },
    });
    if (!nota) throw new HttpError(400, "Nota fiscal não encontrada");
  } else if (nota_fiscal) {
    await verificarDuplicada(tx, nota_fiscal);
    nota = await tx.notaFiscal.create({
      data: { ...nota_fiscal, usuario_id },
      select: { id: true, numero: true, fornecedor: true },
    });
  }

  const fornecedor = nota ? null : dados.fornecedor;
  const descricao =
    dados.observacao ??
    [
      "Compra",
      nota && `NF ${nota.numero}`,
      nota?.fornecedor ?? fornecedor,
      os_id && `para a OS #${os_id}`,
    ]
      .filter(Boolean)
      .join(" · ");

  const criada = await tx.compra.create({
    data: {
      observacao: dados.observacao,
      fornecedor,
      nota_fiscal_id: nota?.id ?? null,
      os_id: os_id ?? null,
      usuario_id,
    },
  });

  for (const item of itens) {
    await tx.peca.update({
      where: { id: item.peca_id },
      data: {
        quantidade: { increment: item.quantidade },
        ...(atualizar_valor && item.valor_unitario != null ? { valor: item.valor_unitario } : {}),
      },
    });
    await tx.movimentacaoEstoque.create({
      data: {
        peca_id: item.peca_id,
        usuario_id,
        compra_id: criada.id,
        os_id: os_id ?? null,
        tipo: "ENTRADA",
        quantidade: item.quantidade,
        valor_unitario: item.valor_unitario ?? null,
        observacao: descricao.slice(0, 255),
      },
    });
  }
  return { ...criada, nota_fiscal_id: nota?.id ?? null };
}
