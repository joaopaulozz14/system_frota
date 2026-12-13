import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { HttpError, idParam, usuarioLogado } from "../lib/http.js";

/** Rotas de usuários. Todas exigem perfil ADMIN (ver app.ts). */
export const usuariosRoutes = Router();

const perfil = z.enum(["ADMIN", "GESTOR", "MECANICO"]);

const usuarioSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome").max(120),
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(160),
  perfil,
  ativo: z.boolean().default(true),
});

usuariosRoutes.get("/", async (_req, res) => {
  res.json(await prisma.usuario.findMany({ orderBy: { nome: "asc" } }));
});

usuariosRoutes.get("/:id", async (req, res) => {
  const usuario = await prisma.usuario.findUnique({ where: { id: idParam(req) } });
  if (!usuario) throw new HttpError(404, "Usuário não encontrado");
  res.json(usuario);
});

/** POST  { nome, email, perfil, ativo?, senha } */
usuariosRoutes.post("/", async (req, res) => {
  const { senha, ...dados } = usuarioSchema
    .extend({ senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres") })
    .parse(req.body);

  const usuario = await prisma.usuario.create({
    data: { ...dados, senha_hash: await bcrypt.hash(senha, 10) },
  });
  res.status(201).json(usuario);
});

/** PUT  { nome, email, perfil, ativo, senha? }  (senha só se for trocar) */
usuariosRoutes.put("/:id", async (req, res) => {
  const id = idParam(req);
  const { senha, ...dados } = usuarioSchema
    .extend({ senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres").optional() })
    .parse(req.body);

  if (id === usuarioLogado(req).id && (!dados.ativo || dados.perfil !== "ADMIN")) {
    throw new HttpError(400, "Você não pode desativar nem tirar o perfil ADMIN de si mesmo");
  }

  const usuario = await prisma.usuario.update({
    where: { id },
    data: { ...dados, ...(senha ? { senha_hash: await bcrypt.hash(senha, 10) } : {}) },
  });
  res.json(usuario);
});

usuariosRoutes.delete("/:id", async (req, res) => {
  const id = idParam(req);
  if (id === usuarioLogado(req).id) {
    throw new HttpError(400, "Você não pode excluir o próprio usuário");
  }

  const registros = await prisma.usuario.findUnique({
    where: { id },
    select: {
      _count: {
        select: {
          ordens_abertas: true,
          observacoes: true,
          historico: true,
          movimentacoes: true,
          compras: true,
          notas_fiscais: true,
        },
      },
    },
  });
  if (!registros) throw new HttpError(404, "Usuário não encontrado");

  const total = Object.values(registros._count).reduce((a, b) => a + b, 0);
  if (total > 0) {
    throw new HttpError(
      409,
      "Este usuário já registrou ações no sistema e não pode ser excluído. Desative-o em vez disso.",
    );
  }

  await prisma.usuario.delete({ where: { id } });
  res.status(204).end();
});
