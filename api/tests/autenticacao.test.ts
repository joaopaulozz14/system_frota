import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "../src/lib/http.js";
import { exigirPerfil } from "../src/middlewares/autenticacao.js";

describe("middleware exigirPerfil", () => {
  const res = {} as Response;

  it("permite acesso quando o perfil está na lista", () => {
    const req = {
      usuario: { id: 1, nome: "Gestor", perfil: "GESTOR" },
    } as Request;
    const next = vi.fn() as NextFunction;

    exigirPerfil("ADMIN", "GESTOR")(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it("bloqueia com 403 quando o perfil não é permitido", () => {
    const req = {
      usuario: { id: 2, nome: "Mecânico", perfil: "MECANICO" },
    } as Request;
    const next = vi.fn() as NextFunction;

    expect(() => exigirPerfil("ADMIN", "GESTOR")(req, res, next)).toThrow(HttpError);
    expect(next).not.toHaveBeenCalled();
  });

  it("bloqueia com 403 quando não há usuário no request", () => {
    const req = {} as Request;
    const next = vi.fn() as NextFunction;

    expect(() => exigirPerfil("ADMIN")(req, res, next)).toThrow("Você não tem permissão para esta ação");
    expect(next).not.toHaveBeenCalled();
  });
});
