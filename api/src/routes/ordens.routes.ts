import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, textoBusca, usuarioLogado } from "../lib/http.js";
import { aplicarPecasDaOS } from "../services/estoque.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";
import type { Prisma } from "../generated/prisma/client.js";

export const ordensRoutes = Router();

const statusOS = z.enum(["ABERTO", "EM_ANDAMENTO", "FECHADO"]);
const tipoManutencao = z.enum(["PREVENTIVA", "PREDITIVA", "CORRETIVA"]);

const itensSchema = z
  .array(
    z.object({
      peca_id: z.number().int().positive(),
      quantidade: z.number().int().positive("Quantidade deve ser maior que zero"),
    }),
  )
  .default([])
  .refine(
    (itens) => new Set(itens.map((i) => i.peca_id)).size === itens.length,
    "A mesma peça foi informada mais de uma vez",
  );

const osSchema = z.object({
  onibus_id: z.number().int().positive(),
  km_registrado: z.number().int().min(0),
  descricao: z.string().trim().min(1, "Informe a descrição").max(255),
  tipo_manutencao: tipoManutencao.default("CORRETIVA"),
  /** Ao finalizar a OS, registra a troca de óleo no veículo com o km da OS */
  troca_oleo: z.boolean().default(false),
  pecas: itensSchema,
});

const nomesTipo = { PREVENTIVA: "preventiva", PREDITIVA: "preditiva", CORRETIVA: "corretiva" };

/** Tudo o que a tela de detalhes da OS precisa */
const detalhesOS = {
  onibus: true,
  autor_abertura: { select: { id: true, nome: true } },
  pecas: {
    include: {
      peca: {
        select: { id: true, nome: true, codigo: true, categoria: true, unidade: true, valor: true },
      },
    },
  },
  observacoes: {
    include: { usuario: { select: { id: true, nome: true } } },
    orderBy: { data: "asc" },
  },
  historico: {
    include: { usuario: { select: { id: true, nome: true } } },
    orderBy: { data: "asc" },
  },
} satisfies Prisma.OrdemServicoInclude;

type OSDetalhada = Prisma.OrdemServicoGetPayload<{ include: typeof detalhesOS }>;

/** Converte os valores Decimal para número e soma o custo das peças */
function osJson(os: OSDetalhada) {
  const pecas = os.pecas.map((item) => ({
    ...item,
    peca: { ...item.peca, valor: Number(item.peca.valor) },
    subtotal: Number(item.peca.valor) * item.quantidade,
  }));
  return { ...os, pecas, custo_total: pecas.reduce((soma, p) => soma + p.subtotal, 0) };
}

async function buscarOS(id: number) {
  const os = await prisma.ordemServico.findUnique({ where: { id }, include: detalhesOS });
  if (!os) throw new HttpError(404, "OS não encontrada");
  return osJson(os);
}

/** Atualiza o km do ônibus se o registrado na OS for maior */
async function atualizarKmOnibus(tx: Prisma.TransactionClient, onibus_id: number, km: number) {
  await tx.onibus.updateMany({
    where: { id: onibus_id, km_atual: { lt: km } },
    data: { km_atual: km },
  });
}

const filtrosSchema = z.object({
  status: statusOS.optional(),
  tipo_manutencao: tipoManutencao.optional(),
  onibus_id: z.coerce.number().int().positive().optional(),
  busca: textoBusca,
});

/** GET /api/ordens?status=&onibus_id=&busca=   (busca: nº da OS, descrição ou placa) */
ordensRoutes.get("/", async (req, res) => {
  const { status, tipo_manutencao, onibus_id, busca } = filtrosSchema.parse(req.query);
  const numero = busca && /^#?\d+$/.test(busca) ? Number(busca.replace("#", "")) : undefined;

  const ordens = await prisma.ordemServico.findMany({
    where: {
      status,
      tipo_manutencao,
      onibus_id,
      ...(busca
        ? {
            OR: [
              ...(numero ? [{ id: numero }] : []),
              { descricao: { contains: busca } },
              { onibus: { placa: { contains: busca } } },
            ],
          }
        : {}),
    },
    include: {
      onibus: { select: { id: true, placa: true, modelo: true } },
      autor_abertura: { select: { id: true, nome: true } },
      pecas: { include: { peca: { select: { id: true, nome: true } } } },
    },
    orderBy: [{ data_abertura: "desc" }, { id: "desc" }],
  });
  res.json(ordens);
});

ordensRoutes.get("/:id", async (req, res) => {
  res.json(await buscarOS(idParam(req)));
});

/** POST  { onibus_id, km_registrado, descricao, pecas: [{ peca_id, quantidade }], observacao? } */
ordensRoutes.post("/", async (req, res) => {
  const { observacao, ...dados } = osSchema
    .extend({ observacao: z.string().trim().max(5000).optional() })
    .parse(req.body);
  const usuario = usuarioLogado(req);

  const id = await prisma.$transaction(async (tx) => {
    const onibus = await tx.onibus.findUnique({ where: { id: dados.onibus_id } });
    if (!onibus) throw new HttpError(400, "Ônibus não encontrado");
    if (dados.km_registrado < onibus.km_atual) {
      throw new HttpError(
        400,
        `KM registrado (${dados.km_registrado}) é menor que o KM atual do ônibus (${onibus.km_atual})`,
      );
    }

    const os = await tx.ordemServico.create({
      data: {
        onibus_id: dados.onibus_id,
        km_registrado: dados.km_registrado,
        descricao: dados.descricao,
        tipo_manutencao: dados.tipo_manutencao,
        troca_oleo: dados.troca_oleo,
        autor_abertura_id: usuario.id,
        pecas: { create: dados.pecas },
        observacoes: observacao ? { create: { texto: observacao, usuario_id: usuario.id } } : undefined,
        historico: {
          create: [
            {
              acao: `OS de manutenção ${nomesTipo[dados.tipo_manutencao]} criada${dados.troca_oleo ? " (com troca de óleo)" : ""}`,
              usuario_id: usuario.id,
            },
            ...(dados.pecas.length
              ? [{ acao: "Peças adicionadas na OS", usuario_id: usuario.id }]
              : []),
          ],
        },
      },
    });

    await aplicarPecasDaOS(tx, [], dados.pecas, { usuario_id: usuario.id, os_id: os.id });
    await atualizarKmOnibus(tx, dados.onibus_id, dados.km_registrado);
    return os.id;
  });

  res.status(201).json(await buscarOS(id));
});

/** PUT — edita ônibus, km, descrição e peças. OS fechada precisa ser reaberta antes. */
ordensRoutes.put("/:id", async (req, res) => {
  const id = idParam(req);
  const dados = osSchema.parse(req.body);
  const usuario = usuarioLogado(req);

  await prisma.$transaction(async (tx) => {
    const atual = await tx.ordemServico.findUnique({ where: { id }, include: { pecas: true } });
    if (!atual) throw new HttpError(404, "OS não encontrada");
    if (atual.status === "FECHADO") throw new HttpError(409, "Reabra a OS para poder editá-la");

    const onibus = await tx.onibus.findUnique({ where: { id: dados.onibus_id }, select: { id: true } });
    if (!onibus) throw new HttpError(400, "Ônibus não encontrado");

    await aplicarPecasDaOS(tx, atual.pecas, dados.pecas, { usuario_id: usuario.id, os_id: id });

    await tx.osPeca.deleteMany({ where: { os_id: id } });
    await tx.ordemServico.update({
      where: { id },
      data: {
        onibus_id: dados.onibus_id,
        km_registrado: dados.km_registrado,
        descricao: dados.descricao,
        tipo_manutencao: dados.tipo_manutencao,
        troca_oleo: dados.troca_oleo,
        pecas: { create: dados.pecas },
        historico: { create: { acao: "OS editada", usuario_id: usuario.id } },
      },
    });
    await atualizarKmOnibus(tx, dados.onibus_id, dados.km_registrado);
  });

  res.json(await buscarOS(id));
});

/** PATCH /api/ordens/:id/status  { status: ABERTO | EM_ANDAMENTO | FECHADO } */
ordensRoutes.patch("/:id/status", async (req, res) => {
  const id = idParam(req);
  const { status } = z.object({ status: statusOS }).parse(req.body);
  const usuario = usuarioLogado(req);

  await prisma.$transaction(async (tx) => {
    const atual = await tx.ordemServico.findUnique({
      where: { id },
      select: { status: true, troca_oleo: true, onibus_id: true, km_registrado: true },
    });
    if (!atual) throw new HttpError(404, "OS não encontrada");
    if (atual.status === status) throw new HttpError(400, "A OS já está com esse status");

    const acao =
      status === "FECHADO"
        ? "OS finalizada"
        : status === "EM_ANDAMENTO"
          ? "Execução iniciada"
          : "OS reaberta";
    const historico = [{ acao, usuario_id: usuario.id }];

    // finalizar com pedido de peça pendente é permitido, mas fica registrado
    if (status === "FECHADO") {
      const pendentes = await tx.pedidoPeca.count({ where: { os_id: id, status: "PENDENTE" } });
      if (pendentes > 0) {
        historico.push({
          acao: `OS finalizada com ${pendentes} pedido(s) de peça pendente(s)`,
          usuario_id: usuario.id,
        });
      }
    }

    // troca de óleo: ao finalizar, o km da OS vira o da última troca (se for mais recente)
    if (status === "FECHADO" && atual.troca_oleo) {
      const { count } = await tx.onibus.updateMany({
        where: {
          id: atual.onibus_id,
          OR: [
            { km_ultima_troca_oleo: null },
            { km_ultima_troca_oleo: { lt: atual.km_registrado } },
          ],
        },
        data: { km_ultima_troca_oleo: atual.km_registrado },
      });
      historico.push({
        acao: count
          ? `Troca de óleo registrada no veículo (${atual.km_registrado.toLocaleString("pt-BR")} km)`
          : "Troca de óleo não registrada: o veículo já tem uma troca mais recente",
        usuario_id: usuario.id,
      });
    }

    await tx.ordemServico.update({
      where: { id },
      data: {
        status,
        data_fechamento: status === "FECHADO" ? new Date() : null,
        historico: { create: historico },
      },
    });
  });
  res.json(await buscarOS(id));
});

/** POST /api/ordens/:id/observacoes  { texto } */
ordensRoutes.post("/:id/observacoes", async (req, res) => {
  const id = idParam(req);
  const { texto } = z
    .object({ texto: z.string().trim().min(1, "Escreva a observação").max(5000) })
    .parse(req.body);
  const usuario = usuarioLogado(req);

  await prisma.ordemServico.update({
    where: { id },
    data: {
      observacoes: { create: { texto, usuario_id: usuario.id } },
      historico: { create: { acao: "Observação adicionada", usuario_id: usuario.id } },
    },
  });
  res.status(201).json(await buscarOS(id));
});

/** DELETE — apaga a OS e devolve as peças ao estoque */
ordensRoutes.delete("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const usuario = usuarioLogado(req);

  await prisma.$transaction(async (tx) => {
    const os = await tx.ordemServico.findUnique({ where: { id }, include: { pecas: true } });
    if (!os) throw new HttpError(404, "OS não encontrada");

    await aplicarPecasDaOS(tx, os.pecas, [], {
      usuario_id: usuario.id,
      os_id: id,
      observacao: `OS #${id} excluída`,
    });
    await tx.ordemServico.delete({ where: { id } });
  });

  res.status(204).end();
});
