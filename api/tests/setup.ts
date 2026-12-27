import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";

// Se existir .env.test, carrega ele (ideal para banco de teste separado, ex.: frota_test)
const envTest = resolve(process.cwd(), ".env.test");
if (existsSync(envTest)) {
  dotenv.config({ path: envTest, override: true });
}

// Valores padrão apenas para testes que não acessam o MySQL
process.env.DATABASE_URL ??= "mysql://root:root@localhost:3306/frota_test";
process.env.JWT_SECRET ??= "chave-de-teste-com-mais-de-32-caracteres-para-vitest";
process.env.JWT_EXPIRA_EM ??= "1h";
process.env.CORS_ORIGEM ??= "http://localhost:5173";
