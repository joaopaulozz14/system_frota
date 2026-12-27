import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { Prisma } from "../src/generated/prisma/client.js";
import { HttpError } from "../src/lib/http.js";
import { tratarErros } from "../src/middlewares/erros.js";

function criarRespostaMock() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

const req = {} as Request;
const next = vi.fn() as NextFunction;

describe("middleware tratarErros", () => {
  it("responde com status e mensagem para HttpError", () => {
    const res = criarRespostaMock();
    tratarErros(new HttpError(409, "Conflito"), req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ erro: "Conflito" });
  });

  it("responde 400 com detalhes para ZodError", () => {
    const res = criarRespostaMock();
    const parse = z.object({ email: z.string().min(1, "Obrigatório") }).safeParse({ email: "" });
    expect(parse.success).toBe(false);

    tratarErros(parse.error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      erro: "Dados inválidos",
      detalhes: [{ campo: "email", mensagem: "Obrigatório" }],
    });
  });

  it("mapeia erros conhecidos do Prisma (P2002, P2025, P2003)", () => {
    const casos: [string, number][] = [
      ["P2002", 409],
      ["P2025", 404],
      ["P2003", 409],
    ];

    for (const [code, statusEsperado] of casos) {
      const res = criarRespostaMock();
      const err = new Prisma.PrismaClientKnownRequestError("erro", {
        code,
        clientVersion: "7.0.0",
      });
      tratarErros(err, req, res, next);
      expect(res.status).toHaveBeenCalledWith(statusEsperado);
    }
  });

  it("responde 400 para JSON mal formado", () => {
    const res = criarRespostaMock();
    const err = Object.assign(new SyntaxError("Unexpected token"), { status: 400 });

    tratarErros(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ erro: "JSON inválido no corpo da requisição" });
  });

  it("responde 500 para erro inesperado", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = criarRespostaMock();

    tratarErros(new Error("boom"), req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ erro: "Erro interno no servidor" });
    spy.mockRestore();
  });
});
