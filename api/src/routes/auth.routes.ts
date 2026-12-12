import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import { env } from "../env.js";
import { prisma } from "../lib/prisma.js";
import { HttpError, usuarioLogado } from "../lib/http.js";
import { autenticar } from "../middlewares/autenticacao.js";

export const authRoutes = Router();

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, "Informe o e-mail"),
  senha: z.string().min(1, "Informe a senha"),
});

/** POST /api/auth/login  { email, senha } → { token, usuario } */
authRoutes.post("/login", async (req, res) => {
  const { email, senha } = loginSchema.parse(req.body);

  const usuario = await prisma.usuario.findUnique({
    where: { email },
    omit: { senha_hash: false },
  });

  // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails existem
  const senhaOk = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false;
  if (!usuario || !senhaOk || !usuario.ativo) {
    throw new HttpError(401, "E-mail ou senha incorretos");
  }

  const token = jwt.sign({ nome: usuario.nome, perfil: usuario.perfil }, env.JWT_SECRET, {
    subject: String(usuario.id),
    expiresIn: env.JWT_EXPIRA_EM as SignOptions["expiresIn"],
  });

  const { senha_hash: _senha, ...semSenha } = usuario;
  res.json({ token, usuario: semSenha });
});

/** GET /api/auth/me → dados do usuário logado */
authRoutes.get("/me", autenticar, async (req, res) => {
  const usuario = await prisma.usuario.findUnique({ where: { id: usuarioLogado(req).id } });
  res.json(usuario);
});

const trocaSenhaSchema = z.object({
  senha_atual: z.string().min(1),
  nova_senha: z.string().min(8, "A nova senha deve ter pelo menos 8 caracteres"),
});

/** PUT /api/auth/me/senha  { senha_atual, nova_senha } */
authRoutes.put("/me/senha", autenticar, async (req, res) => {
  const { senha_atual, nova_senha } = trocaSenhaSchema.parse(req.body);
  const usuario = await prisma.usuario.findUniqueOrThrow({
    where: { id: usuarioLogado(req).id },
    omit: { senha_hash: false },
  });

  if (!(await bcrypt.compare(senha_atual, usuario.senha_hash))) {
    throw new HttpError(400, "Senha atual incorreta");
  }

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { senha_hash: await bcrypt.hash(nova_senha, 10) },
  });
  res.status(204).end();
});
