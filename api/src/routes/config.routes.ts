import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { exigirPerfil } from "../middlewares/autenticacao.js";

export const configRoutes = Router();

const configSchema = z.object({
  nome_organizacao: z.string().trim().min(1).max(120),
  intervalo_troca_oleo_km: z.number().int().min(1000),
  aviso_antecedencia_km: z.number().int().min(0),
  itens_por_pagina: z.number().int().min(5).max(100),
});

/** A configuração é uma linha só (id = 1); é criada com valores padrão se não existir */
async function obterConfig() {
  return prisma.configuracao.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, nome_organizacao: "Sistema de Frota" },
  });
}

configRoutes.get("/", async (_req, res) => {
  res.json(await obterConfig());
});

configRoutes.put("/", exigirPerfil("ADMIN"), async (req, res) => {
  const dados = configSchema.parse(req.body);
  const config = await prisma.configuracao.upsert({
    where: { id: 1 },
    update: dados,
    create: { id: 1, ...dados },
  });
  res.json(config);
});
