import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, textoBusca, usuarioLogado } from "../lib/http.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";
import type { Prisma } from "../generated/prisma/client.js";

export const notasRoutes = Router();

const soDigitos = (v: string) => v.replace(/\D/g, "");
const vazioParaNull = (v: string | undefined) => (v ? v : null);

/**
 * Dados de uma nota fiscal. Campos de demonstração: serão ajustados quando
 * o modelo real de nota for definido.
 */
export const notaFiscalSchema = z.object({
  numero: z
    .string()
    .trim()
    .transform(soDigitos)
    .pipe(z.string().min(1, "Informe o número da nota").max(20)),
  serie: z.string().trim().max(5).optional().transform(vazioParaNull),
  chave_acesso: z
    .string()
    .optional()
    .transform((v) => vazioParaNull(v ? soDigitos(v) : undefined))
    .pipe(z.string().length(44, "A chave de acesso tem 44 dígitos").nullable()),
  fornecedor: z.string().trim().min(1, "Informe o fornecedor").max(120),
  cnpj_fornecedor: z
    .string()
    .optional()
    .transform((v) => vazioParaNull(v ? soDigitos(v) : undefined))
    .pipe(z.string().length(14, "CNPJ deve ter 14 dígitos").nullable()),
  data_emissao: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
    .refine((d) => d <= new Date().toISOString().slice(0, 10), "A data de emissão está no futuro")
    .transform((d) => new Date(`${d}T00:00:00Z`)),
  valor_total: z.number().min(0).max(9_999_999_999),
  observacao: z.string().trim().max(255).optional().transform(vazioParaNull),
});

export type DadosNotaFiscal = z.infer<typeof notaFiscalSchema>;

/** Impede cadastrar a mesma nota duas vezes (mesmo número, série e fornecedor/CNPJ) */
export async function verificarDuplicada(
  tx: Prisma.TransactionClient,
  nota: DadosNotaFiscal,
  ignorarId?: number,
) {
  const existente = await tx.notaFiscal.findFirst({
    where: {
      id: ignorarId ? { not: ignorarId } : undefined,
      OR: [
        ...(nota.chave_acesso ? [{ chave_acesso: nota.chave_acesso }] : []),
        {
          numero: nota.numero,
          serie: nota.serie,
          ...(nota.cnpj_fornecedor
            ? { cnpj_fornecedor: nota.cnpj_fornecedor }
            : { fornecedor: nota.fornecedor }),
        },
      ],
    },
    select: { id: true, numero: true },
  });
  if (existente) {
    throw new HttpError(409, `Esta nota já está cadastrada (NF ${existente.numero}, registro #${existente.id})`);
  }
}

const itensDaNota = {
  compras: {
    select: {
      id: true,
      data: true,
      os_id: true,
      usuario: { select: { id: true, nome: true } },
      itens: {
        select: {
          id: true,
          quantidade: true,
          valor_unitario: true,
          peca: { select: { id: true, nome: true, codigo: true, unidade: true } },
        },
      },
    },
    orderBy: { data: "asc" },
  },
} satisfies Prisma.NotaFiscalInclude;

type NotaComItens = Prisma.NotaFiscalGetPayload<{ include: typeof itensDaNota }>;

/** Converte Decimal e data, e calcula quanto já foi lançado e a situação da nota */
function notaJson(nota: NotaComItens) {
  const compras = nota.compras.map((c) => ({
    ...c,
    itens: c.itens.map((i) => {
      const valor = i.valor_unitario === null ? null : Number(i.valor_unitario);
      return { ...i, valor_unitario: valor, subtotal: (valor ?? 0) * i.quantidade };
    }),
  }));
  const valor_total = Number(nota.valor_total);
  const valor_lancado = compras.flatMap((c) => c.itens).reduce((s, i) => s + i.subtotal, 0);
  const qtd_itens = compras.reduce((s, c) => s + c.itens.length, 0);
  const situacao =
    qtd_itens === 0
      ? "SEM_ITENS"
      : Math.abs(valor_total - valor_lancado) < 0.005
        ? "CONFERIDA"
        : "DIVERGENTE";

  return {
    ...nota,
    data_emissao: nota.data_emissao.toISOString().slice(0, 10),
    valor_total,
    valor_lancado: Math.round(valor_lancado * 100) / 100,
    qtd_itens,
    situacao,
    compras,
  };
}

async function buscarNota(id: number) {
  const nota = await prisma.notaFiscal.findUnique({
    where: { id },
    include: { ...itensDaNota, usuario: { select: { id: true, nome: true } } },
  });
  if (!nota) throw new HttpError(404, "Nota fiscal não encontrada");
  return { ...notaJson(nota), usuario: nota.usuario };
}

/** GET /api/notas-fiscais?busca=  (número, fornecedor, CNPJ ou chave) */
notasRoutes.get("/", async (req, res) => {
  const { busca } = z.object({ busca: textoBusca }).parse(req.query);
  const digitos = busca ? soDigitos(busca) : "";

  const notas = await prisma.notaFiscal.findMany({
    where: busca
      ? {
          OR: [
            { fornecedor: { contains: busca } },
            ...(digitos
              ? [
                  { numero: { contains: digitos } },
                  { cnpj_fornecedor: { contains: digitos } },
                  { chave_acesso: { contains: digitos } },
                ]
              : []),
          ],
        }
      : undefined,
    include: itensDaNota,
    orderBy: [{ data_emissao: "desc" }, { id: "desc" }],
  });
  // a lista não precisa dos itens, só dos totais
  res.json(notas.map((n) => ({ ...notaJson(n), compras: undefined })));
});

notasRoutes.get("/:id", async (req, res) => {
  res.json(await buscarNota(idParam(req)));
});

/** POST — qualquer perfil (quem registra compras também cadastra a nota) */
notasRoutes.post("/", async (req, res) => {
  const dados = notaFiscalSchema.parse(req.body);
  const usuario = usuarioLogado(req);
  const nota = await prisma.$transaction(async (tx) => {
    await verificarDuplicada(tx, dados);
    return tx.notaFiscal.create({ data: { ...dados, usuario_id: usuario.id } });
  });
  res.status(201).json(await buscarNota(nota.id));
});

notasRoutes.put("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const dados = notaFiscalSchema.parse(req.body);
  await prisma.$transaction(async (tx) => {
    if (!(await tx.notaFiscal.findUnique({ where: { id }, select: { id: true } }))) {
      throw new HttpError(404, "Nota fiscal não encontrada");
    }
    await verificarDuplicada(tx, dados, id);
    await tx.notaFiscal.update({ where: { id }, data: dados });
  });
  res.json(await buscarNota(id));
});

/** DELETE — só se nenhum item tiver sido lançado (senão o estoque ficaria sem origem) */
notasRoutes.delete("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const compras = await prisma.compra.count({ where: { nota_fiscal_id: id } });
  if (compras > 0) {
    throw new HttpError(409, "Esta nota já tem itens lançados no estoque e não pode ser excluída.");
  }
  await prisma.notaFiscal.delete({ where: { id } });
  res.status(204).end();
});
