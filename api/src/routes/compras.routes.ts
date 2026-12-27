import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { usuarioLogado } from "../lib/http.js";
import { notaFiscalSchema } from "./notas.routes.js";
import { registrarCompra } from "../services/compras.js";

export const comprasRoutes = Router();

export const textoOpcional = (max: number) =>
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
  const dados = compraSchema.parse(req.body);
  const usuario = usuarioLogado(req);
  const compra = await prisma.$transaction((tx) => registrarCompra(tx, usuario.id, dados));
  res.status(201).json(compra);
});
