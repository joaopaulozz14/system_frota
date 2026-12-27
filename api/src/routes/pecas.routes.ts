import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, textoBusca, usuarioLogado } from "../lib/http.js";
import { pecaJson, statusDaPeca } from "../lib/formatos.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";

export const pecasRoutes = Router();

export const pecaSchema = z.object({
  nome: z.string().trim().min(1, "Informe o nome").max(120),
  codigo: z.string().trim().toUpperCase().min(1, "Informe o código").max(40),
  fabricante: z.string().trim().min(1, "Informe o fabricante").max(80),
  categoria: z.string().trim().min(1, "Informe a categoria").max(60),
  descricao: z.string().trim().max(2000).nullable().optional(),
  unidade: z.enum(["un", "par", "jogo", "L", "kg", "m"]).default("un"),
  valor: z.number().min(0).max(99_999_999),
  estoque_minimo: z.number().int().min(0).default(0),
  /** Modelos de ônibus em que a peça serve */
  aplicacoes: z
    .array(z.string().trim().min(1).max(80))
    .default([])
    .transform((lista) => [...new Set(lista)]),
});

const filtrosSchema = z.object({
  busca: textoBusca,
  categoria: textoBusca,
  status: z.enum(["EM_ESTOQUE", "BAIXO_ESTOQUE", "ESGOTADO"]).optional(),
});

/** GET /api/pecas?busca=&categoria=&status= */
pecasRoutes.get("/", async (req, res) => {
  const { busca, categoria, status } = filtrosSchema.parse(req.query);
  const pecas = await prisma.peca.findMany({
    where: {
      categoria,
      ...(busca
        ? {
            OR: [
              { nome: { contains: busca } },
              { codigo: { contains: busca } },
              { fabricante: { contains: busca } },
            ],
          }
        : {}),
    },
    include: { aplicacoes: { select: { modelo: true } } },
    orderBy: { nome: "asc" },
  });

  // O status é calculado, então o filtro por ele é feito aqui
  res.json(
    pecas
      .filter((p) => !status || statusDaPeca(p.quantidade, p.estoque_minimo) === status)
      .map(pecaJson),
  );
});

pecasRoutes.get("/:id", async (req, res) => {
  const peca = await prisma.peca.findUnique({
    where: { id: idParam(req) },
    include: { aplicacoes: { select: { modelo: true } } },
  });
  if (!peca) throw new HttpError(404, "Peça não encontrada");
  res.json(pecaJson(peca));
});

/**
 * POST  { ...peça, quantidade_inicial? }
 * A quantidade só muda por movimentações (para ficar registrado quem mexeu).
 * Na criação, a quantidade inicial vira uma movimentação de ENTRADA.
 */
pecasRoutes.post("/", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const { aplicacoes, quantidade_inicial, ...dados } = pecaSchema
    .extend({ quantidade_inicial: z.number().int().min(0).default(0) })
    .parse(req.body);
  const usuario = usuarioLogado(req);

  const peca = await prisma.peca.create({
    data: {
      ...dados,
      quantidade: quantidade_inicial,
      aplicacoes: { create: aplicacoes.map((modelo) => ({ modelo })) },
      ...(quantidade_inicial > 0
        ? {
            movimentacoes: {
              create: {
                tipo: "ENTRADA",
                quantidade: quantidade_inicial,
                usuario_id: usuario.id,
                observacao: "Estoque inicial",
              },
            },
          }
        : {}),
    },
    include: { aplicacoes: { select: { modelo: true } } },
  });
  res.status(201).json(pecaJson(peca));
});

/** PUT — altera o cadastro (para mudar a quantidade use /:id/movimentacoes) */
pecasRoutes.put("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const { aplicacoes, ...dados } = pecaSchema.parse(req.body);

  const peca = await prisma.$transaction(async (tx) => {
    await tx.pecaAplicacao.deleteMany({ where: { peca_id: id } });
    return tx.peca.update({
      where: { id },
      data: { ...dados, aplicacoes: { create: aplicacoes.map((modelo) => ({ modelo })) } },
      include: { aplicacoes: { select: { modelo: true } } },
    });
  });
  res.json(pecaJson(peca));
});

pecasRoutes.delete("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const usos = await prisma.osPeca.findMany({ where: { peca_id: id }, select: { os_id: true } });
  if (usos.length > 0) {
    throw new HttpError(
      409,
      `Esta peça é usada na(s) OS ${usos.map((u) => `#${u.os_id}`).join(", ")} e não pode ser excluída.`,
    );
  }
  await prisma.peca.delete({ where: { id } });
  res.status(204).end();
});

// ===== Movimentações de estoque =====

/** GET /api/pecas/:id/movimentacoes — últimas 100, mais recentes primeiro */
pecasRoutes.get("/:id/movimentacoes", async (req, res) => {
  const movimentacoes = await prisma.movimentacaoEstoque.findMany({
    where: { peca_id: idParam(req) },
    include: {
      usuario: { select: { id: true, nome: true } },
      compra: {
        select: {
          id: true,
          fornecedor: true,
          nota_fiscal: { select: { id: true, numero: true, fornecedor: true } },
        },
      },
    },
    orderBy: [{ data: "desc" }, { id: "desc" }],
    take: 100,
  });
  res.json(movimentacoes);
});

const movimentacaoSchema = z.object({
  tipo: z.enum(["ENTRADA", "SAIDA"]),
  quantidade: z.number().int().positive("A quantidade deve ser maior que zero"),
  observacao: z.string().trim().max(255).optional(),
});

/** POST /api/pecas/:id/movimentacoes  { tipo: ENTRADA|SAIDA, quantidade, observacao? } */
pecasRoutes.post("/:id/movimentacoes", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const { tipo, quantidade, observacao } = movimentacaoSchema.parse(req.body);
  const usuario = usuarioLogado(req);

  const peca = await prisma.$transaction(async (tx) => {
    if (tipo === "ENTRADA") {
      await tx.peca.update({ where: { id }, data: { quantidade: { increment: quantidade } } });
    } else {
      // só tira se houver o suficiente (seguro mesmo com duas pessoas ao mesmo tempo)
      const { count } = await tx.peca.updateMany({
        where: { id, quantidade: { gte: quantidade } },
        data: { quantidade: { decrement: quantidade } },
      });
      if (count === 0) {
        const atual = await tx.peca.findUnique({ where: { id }, select: { quantidade: true } });
        if (!atual) throw new HttpError(404, "Peça não encontrada");
        throw new HttpError(409, `Estoque insuficiente: há apenas ${atual.quantidade}`);
      }
    }

    await tx.movimentacaoEstoque.create({
      data: { peca_id: id, usuario_id: usuario.id, tipo, quantidade, observacao },
    });

    return tx.peca.findUniqueOrThrow({
      where: { id },
      include: { aplicacoes: { select: { modelo: true } } },
    });
  });

  res.status(201).json(pecaJson(peca));
});
