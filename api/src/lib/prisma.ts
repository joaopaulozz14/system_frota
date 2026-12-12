import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../env.js";

// O adaptador "mariadb" é o que o Prisma usa para falar com MySQL e MariaDB.
const url = new URL(env.DATABASE_URL);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
  connectionLimit: 10,
  // Necessário para o login padrão do MySQL 8 (caching_sha2_password) quando não há SSL
  allowPublicKeyRetrieval: true,
});

export const prisma = new PrismaClient({
  adapter,
  // A senha nunca sai do banco, a não ser que uma consulta peça explicitamente (só o login)
  omit: { usuario: { senha_hash: true } },
});
