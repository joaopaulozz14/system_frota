import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../src/app.js";

describe("API (rotas básicas e proteção)", () => {
  it("GET /api/health responde status ok", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("retorna 404 para rota inexistente", async () => {
    const res = await request(app).get("/api/rota-que-nao-existe");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ erro: "Rota não encontrada" });
  });

  it("bloqueia rotas protegidas sem token (401)", async () => {
    const res = await request(app).get("/api/onibus");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ erro: "Faça login para continuar" });
  });

  it("bloqueia rotas protegidas com token inválido (401)", async () => {
    const res = await request(app)
      .get("/api/pecas")
      .set("Authorization", "Bearer token-invalido");

    expect(res.status).toBe(401);
    expect(res.body.erro).toMatch(/Sessão expirada ou inválida/);
  });

  it("valida body no POST /api/auth/login (400)", async () => {
    const res = await request(app).post("/api/auth/login").send({});

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("erro");
    expect(res.body).toHaveProperty("detalhes");
  });
});
