import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../env.js";
import { prisma } from "../lib/prisma.js";
import { HttpError } from "../lib/http.js";
import type { Perfil } from "../generated/prisma/client.js";

/**
 * Exige o cabeçalho "Authorization: Bearer <token>".
 * Confere no banco se o usuário ainda existe e está ativo: desativar alguém corta o acesso na hora.
 */
export async function autenticar(req: Request, _res: Response, next: NextFunction) {
  const cabecalho = req.headers.authorization;
  if (!cabecalho?.startsWith("Bearer ")) throw new HttpError(401, "Faça login para continuar");

  let id: number;
  try {
    const payload = jwt.verify(cabecalho.slice(7), env.JWT_SECRET);
    id = Number(typeof payload === "string" ? NaN : payload.sub);
  } catch {
    throw new HttpError(401, "Sessão expirada ou inválida. Faça login novamente.");
  }

  const usuario = Number.isInteger(id)
    ? await prisma.usuario.findUnique({
        where: { id },
        select: { id: true, nome: true, perfil: true, ativo: true },
      })
    : null;
  if (!usuario?.ativo) throw new HttpError(401, "Usuário inativo ou removido");

  req.usuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil };
  next();
}

/** Libera a rota só para os perfis informados (use depois de autenticar) */
export function exigirPerfil(...perfis: Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      throw new HttpError(403, "Você não tem permissão para esta ação");
    }
    next();
  };
}
