import type { Prisma } from "../generated/prisma/client.js";

export type StatusPeca = "EM_ESTOQUE" | "BAIXO_ESTOQUE" | "ESGOTADO";

/** O status da peça não é guardado no banco: é calculado pela quantidade */
export function statusDaPeca(quantidade: number, minimo: number): StatusPeca {
  if (quantidade <= 0) return "ESGOTADO";
  if (quantidade <= minimo) return "BAIXO_ESTOQUE";
  return "EM_ESTOQUE";
}

/**
 * Prepara uma peça para a resposta JSON:
 * - valor (Decimal no banco) vira número
 * - aplicacoes vira uma lista simples de modelos
 * - acrescenta o status calculado
 */
export function pecaJson<
  T extends {
    valor: Prisma.Decimal;
    quantidade: number;
    estoque_minimo: number;
    aplicacoes?: { modelo: string }[];
  },
>(peca: T) {
  const { aplicacoes, valor, ...resto } = peca;
  return {
    ...resto,
    valor: Number(valor),
    status: statusDaPeca(peca.quantidade, peca.estoque_minimo),
    ...(aplicacoes ? { aplicacoes: aplicacoes.map((a) => a.modelo) } : {}),
  };
}
