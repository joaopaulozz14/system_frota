import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, textoBusca } from "../lib/http.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";

export const onibusRoutes = Router();

const statusOnibus = z.enum(["ATIVO", "EM_REVISAO", "EM_MANUTENCAO", "INATIVO"]);
const anoMaximo = new Date().getFullYear() + 1;

const onibusSchema = z.object({
  // Aceita "abc-1d23" e grava "ABC1D23". Formatos antigo (ABC1234) e Mercosul (ABC1D23).
  placa: z
    .string()
    .transform((v) => v.toUpperCase().replace(/[^A-Z0-9]/g, ""))
    .pipe(z.string().regex(/^[A-Z]{3}\d[A-Z0-9]\d{2}$/, "Placa inválida (ex.: ABC1D23)")),
  modelo: z.string().trim().min(1, "Informe o modelo").max(80),
  marca: z.string().trim().min(1, "Informe a marca").max(80),
  ano: z.number().int().min(1980).max(anoMaximo),
  km_atual: z.number().int().min(0),
  proxima_revisao: z.number().int().min(0).nullable().optional(),
  km_ultima_troca_oleo: z.number().int().min(0).nullable().optional(),
  status: statusOnibus.default("ATIVO"),
});

const filtrosSchema = z.object({
  busca: textoBusca,
  status: statusOnibus.optional(),
});

/** GET /api/onibus?busca=&status= */
onibusRoutes.get("/", async (req, res) => {
  const { busca, status } = filtrosSchema.parse(req.query);
  const onibus = await prisma.onibus.findMany({
    where: {
      status,
      ...(busca
        ? {
            OR: [
              { placa: { contains: busca } },
              { modelo: { contains: busca } },
              { marca: { contains: busca } },
            ],
          }
        : {}),
    },
    orderBy: { placa: "asc" },
  });
  res.json(onibus);
});

onibusRoutes.get("/:id", async (req, res) => {
  const onibus = await prisma.onibus.findUnique({
    where: { id: idParam(req) },
    include: { _count: { select: { ordens: true } } },
  });
  if (!onibus) throw new HttpError(404, "Ônibus não encontrado");
  res.json(onibus);
});

onibusRoutes.post("/", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const onibus = await prisma.onibus.create({ data: onibusSchema.parse(req.body) });
  res.status(201).json(onibus);
});

onibusRoutes.put("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const onibus = await prisma.onibus.update({
    where: { id: idParam(req) },
    data: onibusSchema.parse(req.body),
  });
  res.json(onibus);
});

onibusRoutes.delete("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const qtdOS = await prisma.ordemServico.count({ where: { onibus_id: id } });
  if (qtdOS > 0) {
    throw new HttpError(
      409,
      `Este ônibus tem ${qtdOS} OS registrada(s) e não pode ser excluído. Mude o status para Inativo.`,
    );
  }
  await prisma.onibus.delete({ where: { id } });
  res.status(204).end();
});

/** POST /api/onibus/:id/troca-oleo  { km? }  — sem km, usa o km atual do ônibus */
onibusRoutes.post("/:id/troca-oleo", async (req, res) => {
  const id = idParam(req);
  const { km } = z.object({ km: z.number().int().min(0).optional() }).parse(req.body ?? {});

  const atual = await prisma.onibus.findUnique({ where: { id }, select: { km_atual: true } });
  if (!atual) throw new HttpError(404, "Ônibus não encontrado");

  const onibus = await prisma.onibus.update({
    where: { id },
    data: { km_ultima_troca_oleo: km ?? atual.km_atual },
  });
  res.json(onibus);
});
