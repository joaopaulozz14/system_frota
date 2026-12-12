/**
 * Popula o banco: npm run db:seed
 *
 * 1. Cria (ou mantém) o usuário administrador definido no .env (ADMIN_EMAIL / ADMIN_SENHA)
 * 2. Cria a linha de configurações
 * 3. Se ainda não houver nenhum ônibus, importa os dados de exemplo do front-end
 *    (src/data/banco.ts). Rodar de novo não duplica nada.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { prisma } from "../src/lib/prisma.js";
import * as exemplo from "../../src/data/banco.js";
import type { StatusOnibus, StatusOS } from "../src/generated/prisma/client.js";

const statusOS: Record<string, StatusOS> = {
  Aberto: "ABERTO",
  "Em andamento": "EM_ANDAMENTO",
  Fechado: "FECHADO",
};

/** "2024-01-10" ou "2024-01-10 09:10" → Date (horário local) */
function data(texto: string) {
  return new Date(texto.length === 10 ? `${texto}T12:00:00` : `${texto.replace(" ", "T")}:00`);
}

async function criarAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const senha = process.env.ADMIN_SENHA;
  if (!email || !senha || senha.length < 8) {
    throw new Error("Defina ADMIN_EMAIL e ADMIN_SENHA (mínimo 8 caracteres) no arquivo .env");
  }

  const admin = await prisma.usuario.upsert({
    where: { email },
    update: {}, // se já existe, não mexe (não sobrescreve a senha)
    create: {
      nome: process.env.ADMIN_NOME?.trim() || "Administrador",
      email,
      perfil: "ADMIN",
      senha_hash: await bcrypt.hash(senha, 10),
    },
  });
  console.log(`✔ Administrador: ${admin.email}`);
  return admin;
}

async function importarExemplo(adminId: number) {
  if ((await prisma.onibus.count()) > 0) {
    console.log("• Já existem ônibus no banco: dados de exemplo não importados.");
    return;
  }

  // Autores citados no exemplo viram usuários MECANICO com senha aleatória.
  // Para alguém entrar com um deles, o admin define uma senha na tela de usuários.
  const nomes = new Set<string>();
  for (const os of exemplo.ordensDeServico) for (const o of os.observacoes) nomes.add(o.autor);
  for (const lista of Object.values(exemplo.historicoOS)) for (const h of lista) nomes.add(h.autor);

  const autores = new Map<string, number>();
  for (const nome of nomes) {
    const login = nome
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ".");
    const usuario = await prisma.usuario.upsert({
      where: { email: `${login}@exemplo.local` },
      update: {},
      create: {
        nome,
        email: `${login}@exemplo.local`,
        perfil: "MECANICO",
        senha_hash: await bcrypt.hash(randomBytes(24).toString("hex"), 10),
      },
    });
    autores.set(nome, usuario.id);
  }
  const autor = (nome: string) => autores.get(nome) ?? adminId;

  await prisma.onibus.createMany({
    data: exemplo.onibus.map((b) => ({
      id: b.id,
      placa: b.placa,
      modelo: b.modelo,
      marca: b.marca,
      ano: b.ano,
      km_atual: b.km_atual,
      proxima_revisao: Number(b.proxima_revisao) || null,
      km_ultima_troca_oleo: b.km_ultima_troca_oleo ?? null,
      status: b.status.toUpperCase() as StatusOnibus,
    })),
  });

  for (const p of exemplo.pecas) {
    await prisma.peca.create({
      data: {
        id: p.id,
        nome: p.nome,
        codigo: p.codigo,
        fabricante: p.fabricante,
        categoria: p.categoria,
        descricao: p.descricao,
        unidade: p.unidade,
        valor: p.valor,
        quantidade: p.quantidade,
        estoque_minimo: p.estoque_minimo,
        aplicacoes: {
          create: [...new Set((p.aplicacao ?? []).map((a) => a.modelo))].map((modelo) => ({ modelo })),
        },
        movimentacoes:
          p.quantidade > 0
            ? {
                create: {
                  tipo: "ENTRADA",
                  quantidade: p.quantidade,
                  usuario_id: adminId,
                  observacao: "Estoque inicial (dados de exemplo)",
                },
              }
            : undefined,
      },
    });
  }

  for (const os of exemplo.ordensDeServico) {
    const historico = exemplo.historicoOS[os.id] ?? [];
    await prisma.ordemServico.create({
      data: {
        id: os.id,
        onibus_id: os.onibus_id,
        descricao: os.descricao,
        status: statusOS[os.status] ?? "ABERTO",
        km_registrado: os.km_registrado,
        data_abertura: data(os.data_abertura),
        data_fechamento: os.data_fechamento ? data(os.data_fechamento) : null,
        autor_abertura_id: historico[0] ? autor(historico[0].autor) : adminId,
        pecas: { create: os.pecas.map((p) => ({ peca_id: p.peca_id, quantidade: p.quantidade })) },
        observacoes: {
          create: os.observacoes.map((o) => ({
            texto: o.texto,
            data: data(o.data),
            usuario_id: autor(o.autor),
          })),
        },
        historico: {
          create: historico.map((h) => ({
            acao: h.acao,
            data: data(h.data),
            usuario_id: autor(h.autor),
          })),
        },
      },
    });
  }

  console.log(
    `✔ Dados de exemplo: ${exemplo.onibus.length} ônibus, ${exemplo.pecas.length} peças, ` +
      `${exemplo.ordensDeServico.length} OS, ${autores.size} usuários mecânicos`,
  );
}

async function main() {
  const admin = await criarAdmin();

  await prisma.configuracao.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, nome_organizacao: "Prefeitura de Corumbá" },
  });
  console.log("✔ Configurações");

  await importarExemplo(admin.id);
}

main()
  .catch((erro) => {
    console.error("❌ Erro no seed:", erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
