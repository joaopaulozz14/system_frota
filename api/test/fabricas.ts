import jwt from "jsonwebtoken";
import request from "supertest";
import { app } from "../src/app.js";
import { env } from "../src/env.js";
import { prisma } from "../src/lib/prisma.js";
import type { Perfil } from "../src/generated/prisma/client.js";

/**
 * Fábricas: criam no banco de teste só o que cada teste precisa.
 * Cada chamada gera valores únicos (e-mail, placa, código).
 */

let sequencia = 0;
const proximo = () => ++sequencia;

export async function criarUsuario(perfil: Perfil = "GESTOR") {
  const n = proximo();
  const usuario = await prisma.usuario.create({
    data: { nome: `${perfil} ${n}`, email: `usuario${n}@teste.local`, senha_hash: "x", perfil },
  });
  // mesmo formato do token do login (auth.routes.ts)
  const token = jwt.sign({ nome: usuario.nome, perfil }, env.JWT_SECRET, {
    subject: String(usuario.id),
    expiresIn: "1h",
  });
  return { ...usuario, token };
}

export async function criarOnibus(dados: { km_atual?: number; modelo?: string } = {}) {
  const n = proximo();
  return prisma.onibus.create({
    data: {
      placa: `TST${String(n).padStart(4, "0")}`,
      modelo: dados.modelo ?? "Modelo Teste",
      marca: "Marca",
      ano: 2020,
      km_atual: dados.km_atual ?? 10_000,
    },
  });
}

export async function criarPeca(dados: { quantidade?: number; valor?: number; codigo?: string } = {}) {
  const n = proximo();
  return prisma.peca.create({
    data: {
      nome: `Peça ${n}`,
      codigo: dados.codigo ?? `COD-${n}`,
      fabricante: "Fabricante",
      categoria: "Outros",
      valor: dados.valor ?? 10,
      quantidade: dados.quantidade ?? 0,
    },
  });
}

/** Requisição autenticada: api(token).post("/api/...").send(...) */
export function api(token: string) {
  const comToken = <T extends { set: (k: string, v: string) => T }>(req: T) =>
    req.set("Authorization", `Bearer ${token}`);
  return {
    get: (rota: string) => comToken(request(app).get(rota)),
    post: (rota: string) => comToken(request(app).post(rota)),
    put: (rota: string) => comToken(request(app).put(rota)),
    patch: (rota: string) => comToken(request(app).patch(rota)),
    delete: (rota: string) => comToken(request(app).delete(rota)),
  };
}

/** Cria uma OS pela API (como o sistema faz), já com as peças */
export async function criarOS(
  token: string,
  dados: {
    onibus_id: number;
    km_registrado?: number;
    troca_oleo?: boolean;
    pecas?: { peca_id: number; quantidade: number }[];
  },
) {
  const res = await api(token)
    .post("/api/ordens")
    .send({
      descricao: "OS de teste",
      km_registrado: 10_000,
      pecas: [],
      ...dados,
    });
  if (res.status !== 201) throw new Error(`Falha ao criar OS: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body as { id: number };
}

export async function quantidadeEmEstoque(pecaId: number) {
  return (await prisma.peca.findUniqueOrThrow({ where: { id: pecaId } })).quantidade;
}
