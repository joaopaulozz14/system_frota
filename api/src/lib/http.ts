import type { Request } from "express";
import { z } from "zod";

/** Erro com status HTTP. Lançado nas rotas e transformado em resposta pelo tratarErros. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const idSchema = z.coerce.number().int().positive();

/** Lê o :id da rota como número (400 se não for válido) */
export function idParam(req: Request, nome = "id") {
  const resultado = idSchema.safeParse(req.params[nome]);
  if (!resultado.success) throw new HttpError(400, `Parâmetro ${nome} inválido`);
  return resultado.data;
}

/** Usuário logado (garantido pelo middleware autenticar) */
export function usuarioLogado(req: Request) {
  if (!req.usuario) throw new HttpError(401, "Faça login para continuar");
  return req.usuario;
}

/** Texto de busca opcional vindo da query string: vazio vira undefined */
export const textoBusca = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));
