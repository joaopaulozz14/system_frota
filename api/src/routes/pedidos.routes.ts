import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, usuarioLogado } from "../lib/http.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";
import { aplicarPecasDaOS } from "../services/estoque.js";
import { registrarCompra } from "../services/compras.js";
import { notaFiscalSchema } from "./notas.routes.js";
import { pecaSchema } from "./pecas.routes.js";
import { textoOpcional } from "./compras.routes.js";
import type { Prisma } from "../generated/prisma/client.js";

/**
 * Pedidos de peça para uma OS: registram o que foi encomendado antes da peça chegar.
 * O pedido não mexe no catálogo nem no estoque; ao ser recebido vira uma compra
 * (entrada no estoque) e a peça é colocada na OS.
 */
export const pedidosRoutes = Router();

const unidade = z.enum(["un", "par", "jogo", "L", "kg", "m"]);

const dataOpcional = z
  .string()
  .optional()
  .transform((v) => v || null)
  .pipe(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
      .transform((d) => new Date(`${d}T00:00:00Z`))
      .nullable(),
  );

const pedidoSchema = z.object({
  os_id: z.number().int().positive(),
  descricao: z.string().trim().min(1, "Descreva a peça").max(160),
  quantidade: z.number().int().positive("A quantidade deve ser maior que zero"),
  unidade: unidade.default("un"),
  fornecedor: textoOpcional(120),
  previsao_entrega: dataOpcional,
  observacao: textoOpcional(255),
});

const recebimentoSchema = z
  .object({
    /** Peça que já está no catálogo... */
    peca_id: z.number().int().positive().optional(),
    /** ...ou a peça catalogada agora, com os dados que vieram na entrega (o valor é o pago) */
    peca: pecaSchema.omit({ valor: true }).optional(),
    quantidade: z.number().int().positive("A quantidade deve ser maior que zero"),
    valor_unitario: z.number().min(0).max(99_999_999),
    nota_fiscal_id: z.number().int().positive().optional(),
    nota_fiscal: notaFiscalSchema.optional(),
    fornecedor: textoOpcional(120),
    /** Grava o preço pago como o novo valor da peça (peça já cadastrada) */
    atualizar_valor: z.boolean().default(true),
  })
  .refine((r) => !!r.peca_id !== !!r.peca, {
    message: "Escolha uma peça do catálogo ou catalogue uma nova",
    path: ["peca_id"],
  })
  .refine((r) => !(r.nota_fiscal_id && r.nota_fiscal), {
    message: "Escolha uma nota existente ou cadastre uma nova, não as duas",
    path: ["nota_fiscal"],
  });

const usuarioResumo = { select: { id: true, nome: true } } as const;

const detalhesPedido = {
  usuario: usuarioResumo,
  recebido_por: usuarioResumo,
  peca: { select: { id: true, nome: true, codigo: true } },
  os: {
    select: {
      id: true,
      descricao: true,
      status: true,
      onibus: { select: { id: true, placa: true } },
    },
  },
} satisfies Prisma.PedidoPecaInclude;

type PedidoDetalhado = Prisma.PedidoPecaGetPayload<{ include: typeof detalhesPedido }>;

function pedidoJson(p: PedidoDetalhado) {
  return { ...p, previsao_entrega: p.previsao_entrega?.toISOString().slice(0, 10) ?? null };
}

async function buscarPedido(id: number) {
  const pedido = await prisma.pedidoPeca.findUnique({ where: { id }, include: detalhesPedido });
  if (!pedido) throw new HttpError(404, "Pedido não encontrado");
  return pedidoJson(pedido);
}

const filtrosSchema = z.object({
  status: z.enum(["PENDENTE", "RECEBIDO", "CANCELADO"]).optional(),
  os_id: z.coerce.number().int().positive().optional(),
});

/** GET /api/pedidos?status=&os_id= — pendentes primeiro, depois os mais recentes */
pedidosRoutes.get("/", async (req, res) => {
  const { status, os_id } = filtrosSchema.parse(req.query);
  const pedidos = await prisma.pedidoPeca.findMany({
    where: { status, os_id },
    include: detalhesPedido,
    orderBy: [{ data_pedido: "desc" }, { id: "desc" }],
  });
  res.json(pedidos.map(pedidoJson));
});

/** POST /api/pedidos — qualquer perfil. A OS não pode estar fechada. */
pedidosRoutes.post("/", async (req, res) => {
  const dados = pedidoSchema.parse(req.body);
  const usuario = usuarioLogado(req);

  const pedido = await prisma.$transaction(async (tx) => {
    const os = await tx.ordemServico.findUnique({
      where: { id: dados.os_id },
      select: { status: true },
    });
    if (!os) throw new HttpError(400, `A OS #${dados.os_id} não existe`);
    if (os.status === "FECHADO") throw new HttpError(409, "Reabra a OS para pedir peças");

    const criado = await tx.pedidoPeca.create({ data: { ...dados, usuario_id: usuario.id } });
    await tx.historicoOS.create({
      data: {
        os_id: dados.os_id,
        usuario_id: usuario.id,
        acao: `Pedido de peça: ${dados.descricao} (${dados.quantidade} ${dados.unidade})`.slice(0, 160),
      },
    });
    return criado;
  });

  res.status(201).json(await buscarPedido(pedido.id));
});

/**
 * POST /api/pedidos/:id/receber — ADMIN e GESTOR.
 * Numa transação só: cataloga a peça (se for nova), registra a compra (entrada no estoque),
 * coloca a peça na OS (saída do estoque) e marca o pedido como recebido.
 * Se a OS já estiver fechada, a peça só entra no estoque.
 */
pedidosRoutes.post("/:id/receber", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const { peca, peca_id, quantidade, valor_unitario, atualizar_valor, ...compra } =
    recebimentoSchema.parse(req.body);
  const usuario = usuarioLogado(req);

  await prisma.$transaction(async (tx) => {
    // marca como recebido só se ainda estiver pendente: dois recebimentos ao mesmo tempo não passam
    const { count } = await tx.pedidoPeca.updateMany({
      where: { id, status: "PENDENTE" },
      data: { status: "RECEBIDO", recebido_por_id: usuario.id, data_conclusao: new Date() },
    });
    if (count === 0) {
      const existe = await tx.pedidoPeca.findUnique({ where: { id }, select: { status: true } });
      if (!existe) throw new HttpError(404, "Pedido não encontrado");
      throw new HttpError(409, "Este pedido não está mais pendente");
    }
    const pedido = await tx.pedidoPeca.findUniqueOrThrow({
      where: { id },
      include: { os: { select: { status: true } } },
    });

    // 1. a peça: do catálogo ou catalogada agora
    let pecaId: number;
    if (peca) {
      const { aplicacoes, ...dadosPeca } = peca;
      if (await tx.peca.findUnique({ where: { codigo: dadosPeca.codigo }, select: { id: true } })) {
        throw new HttpError(409, `Já existe uma peça com o código ${dadosPeca.codigo}`);
      }
      const criada = await tx.peca.create({
        data: {
          ...dadosPeca,
          valor: valor_unitario,
          aplicacoes: { create: aplicacoes.map((modelo) => ({ modelo })) },
        },
      });
      pecaId = criada.id;
    } else {
      pecaId = peca_id!;
    }

    // 2. entrada no estoque (compra ligada à OS)
    const criada = await registrarCompra(tx, usuario.id, {
      ...compra,
      fornecedor: compra.fornecedor ?? pedido.fornecedor,
      observacao: `Pedido #${id} recebido · OS #${pedido.os_id}`,
      os_id: pedido.os_id,
      atualizar_valor: atualizar_valor || !!peca,
      itens: [{ peca_id: pecaId, quantidade, valor_unitario }],
    });

    // 3. a peça vai para a OS (sai do estoque), a não ser que a OS já esteja fechada
    const osAberta = pedido.os.status !== "FECHADO";
    if (osAberta) {
      await aplicarPecasDaOS(tx, [], [{ peca_id: pecaId, quantidade }], {
        usuario_id: usuario.id,
        os_id: pedido.os_id,
        observacao: `Pedido #${id} recebido`,
      });
      await tx.osPeca.upsert({
        where: { os_id_peca_id: { os_id: pedido.os_id, peca_id: pecaId } },
        create: { os_id: pedido.os_id, peca_id: pecaId, quantidade },
        update: { quantidade: { increment: quantidade } },
      });
    }

    await tx.pedidoPeca.update({ where: { id }, data: { peca_id: pecaId, compra_id: criada.id } });
    await tx.historicoOS.create({
      data: {
        os_id: pedido.os_id,
        usuario_id: usuario.id,
        acao: (osAberta
          ? `Peça recebida e adicionada na OS: ${pedido.descricao} (${quantidade} ${pedido.unidade})`
          : `Peça recebida (OS já fechada, foi só para o estoque): ${pedido.descricao}`
        ).slice(0, 160),
      },
    });
  });

  res.json(await buscarPedido(id));
});

/** PATCH /api/pedidos/:id/cancelar — quem fez o pedido, ADMIN ou GESTOR */
pedidosRoutes.patch("/:id/cancelar", async (req, res) => {
  const id = idParam(req);
  const usuario = usuarioLogado(req);

  await prisma.$transaction(async (tx) => {
    const pedido = await tx.pedidoPeca.findUnique({ where: { id } });
    if (!pedido) throw new HttpError(404, "Pedido não encontrado");
    if (usuario.perfil === "MECANICO" && pedido.usuario_id !== usuario.id) {
      throw new HttpError(403, "Só quem fez o pedido, um gestor ou um admin pode cancelá-lo");
    }
    const { count } = await tx.pedidoPeca.updateMany({
      where: { id, status: "PENDENTE" },
      data: { status: "CANCELADO", data_conclusao: new Date() },
    });
    if (count === 0) throw new HttpError(409, "Este pedido não está mais pendente");
    await tx.historicoOS.create({
      data: {
        os_id: pedido.os_id,
        usuario_id: usuario.id,
        acao: `Pedido de peça cancelado: ${pedido.descricao}`.slice(0, 160),
      },
    });
  });

  res.json(await buscarPedido(id));
});
