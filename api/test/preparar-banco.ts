import { execSync } from "node:child_process";
import { urlDoBancoDeTeste } from "./banco-teste.js";

/**
 * Roda uma vez antes de todos os testes: cria o banco de teste (se não existir)
 * e aplica as migrações nele.
 */
export default function prepararBanco() {
  try {
    execSync("npx prisma migrate deploy", {
      stdio: "pipe",
      env: { ...process.env, DATABASE_URL: urlDoBancoDeTeste() },
    });
  } catch (erro) {
    const saida = erro as { stdout?: Buffer; stderr?: Buffer };
    throw new Error(
      `Não foi possível preparar o banco de testes:\n${saida.stdout ?? ""}${saida.stderr ?? ""}`,
    );
  }
}
