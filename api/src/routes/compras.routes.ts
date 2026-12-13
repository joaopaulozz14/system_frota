import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, usuarioLogado } from "../lib/http.js";
import { notaFiscalSchema, verificarDuplicada } from "./notas.routes.js";

export const comprasRoutes = Router();

const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

const compraSchema = z
  .object({
    /** Nota já cadastrada */
    nota_fiscal_id: z.number().int().positive().optional(),
    /** Ou uma nota nova, cadastrada junto com a compra */
    nota_fiscal: notaFiscalSchema.optional(),
    /** Só para compras sem nota */
    fornecedor: textoOpcional(120),
    observacao: textoOpcional(255),
    /** OS para a qual a compra foi feita */
    os_id: z.number().int().positive().nullable().optional(),
    /** Grava o preço pago como o novo valor de cada peça */
    atualizar_valor: z.boolean().default(false),
    itens: z
      .array(
        z.object({
          peca_id: z.number().int().positive(),
          quantidade: z.number().int().positive("A quantidade deve ser maior que zero"),
          valor_unitario: z.number().min(0).max(99_999_999).nullable().optional(),
        }),
      )
      .min(1, "Adicione pelo menos uma peça")
      .refine(
        (itens) => new Set(itens.map((i) => i.peca_id)).size === itens.length,
        "A mesma peça aparece mais de uma vez",
      ),
  })
  .refine((c) => !(c.nota_fiscal_id && c.nota_fiscal), {
    message: "Escolha uma nota existente ou cadastre uma nova, não as duas",
    path: ["nota_fiscal"],
  });

/**
 * POST /api/compras — registra a entrada de uma ou várias peças de uma vez,
 * com ou sem nota fiscal. Liberado para todos os perfis (por enquanto).
 * Tudo numa transação: entra tudo ou nada (inclusive a nota nova).
 */
comprasRoutes.post("/", async (req, res) => {
  const { itens, atualizar_valor, os_id, nota_fiscal, nota_fiscal_id, ...dados } =
    compraSchema.parse(req.body);
  const usuario = usuarioLogado(req);

  const compra = await prisma.$transaction(async (tx) => {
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
        data: { ...nota_fiscal, usuario_id: usuario.id },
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
        usuario_id: usuario.id,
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
          usuario_id: usuario.id,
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
  });

  res.status(201).json(compra);
});
