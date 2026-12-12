import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http.js";

/** Transforma qualquer erro lançado nas rotas numa resposta JSON { erro, detalhes? } */
export function tratarErros(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ erro: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      erro: "Dados inválidos",
      detalhes: err.issues.map((i) => ({ campo: i.path.join("."), mensagem: i.message })),
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({ erro: "Já existe um registro com esse valor (campo único)" });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ erro: "Registro não encontrado" });
      return;
    }
    if (err.code === "P2003") {
      res.status(409).json({ erro: "Este registro está ligado a outros e não pode ser alterado assim" });
      return;
    }
  }

  // JSON mal formado no corpo da requisição
  if (err instanceof SyntaxError && "status" in err && err.status === 400) {
    res.status(400).json({ erro: "JSON inválido no corpo da requisição" });
    return;
  }

  console.error(err);
  res.status(500).json({ erro: "Erro interno no servidor" });
}
