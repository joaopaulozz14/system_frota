import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, textoBusca } from "../lib/http.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";
import { apagarFoto, salvarFoto } from "../services/fotos.js";

export const onibusRoutes = Router();

const statusOnibus = z.enum(["ATIVO", "EM_REVISAO", "EM_MANUTENCAO", "INATIVO"]);
const tipoVeiculo = z.enum([
  "ONIBUS",
  "TRATOR",
  "MARRUA",
  "VAN",
  "CAMINHAO",
  "VEICULO_LEVE",
  "CAMINHONETE",
]);
const anoMaximo = new Date().getFullYear() + 1;

const onibusSchema = z.object({
  tipo: tipoVeiculo.default("ONIBUS"),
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
  /**
   * Foto nova em data URL ("data:image/jpeg;base64,...").
   * null remove a foto atual; sem o campo, a foto atual é mantida.
   */
  foto: z.string().nullable().optional(),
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
  const { foto, ...dados } = onibusSchema.parse(req.body);
  const arquivo = foto ? await salvarFoto(foto, "onibus") : null;
  try {
    const onibus = await prisma.onibus.create({ data: { ...dados, foto: arquivo } });
    res.status(201).json(onibus);
  } catch (erro) {
    await apagarFoto(arquivo); // não deixa arquivo órfão se o cadastro falhar
    throw erro;
  }
});

onibusRoutes.put("/:id", exigirPerfil("ADMIN", "GESTOR"), async (req, res) => {
  const id = idParam(req);
  const { foto, ...dados } = onibusSchema.parse(req.body);

  const atual = await prisma.onibus.findUnique({ where: { id }, select: { foto: true } });
  if (!atual) throw new HttpError(404, "Ônibus não encontrado");

  // undefined = mantém, null = remove, texto = foto nova
  const arquivo = foto === undefined ? atual.foto : foto ? await salvarFoto(foto, "onibus") : null;
  try {
    const onibus = await prisma.onibus.update({ where: { id }, data: { ...dados, foto: arquivo } });
    if (arquivo !== atual.foto) await apagarFoto(atual.foto);
    res.json(onibus);
  } catch (erro) {
    if (arquivo !== atual.foto) await apagarFoto(arquivo);
    throw erro;
  }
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
  const removido = await prisma.onibus.delete({ where: { id } });
  await apagarFoto(removido.foto);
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
