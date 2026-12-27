import { afterAll, beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma.js";

/** Apaga os dados de todas as tabelas (menos o controle de migrações do Prisma) */
async function limparBanco() {
  const tabelas = await prisma.$queryRaw<{ nome: string }[]>`
    SELECT TABLE_NAME AS nome FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME <> '_prisma_migrations'`;

  // trava de segurança extra: confere o banco em que a conexão está de fato
  const [{ banco }] = await prisma.$queryRaw<{ banco: string }[]>`SELECT DATABASE() AS banco`;
  if (!banco.endsWith("_teste")) throw new Error(`Recusando limpar o banco "${banco}"`);

  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0");
    for (const { nome } of tabelas) await tx.$executeRawUnsafe(`TRUNCATE TABLE \`${nome}\``);
    await tx.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1");
  });
}

beforeEach(limparBanco);

afterAll(async () => {
  await prisma.$disconnect();
});
