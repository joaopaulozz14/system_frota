import { app } from "./app.js";
import { env } from "./env.js";
import { prisma } from "./lib/prisma.js";

const servidor = app.listen(env.PORTA, () => {
  console.log(`🚍 API do Sistema de Frota rodando em http://localhost:${env.PORTA}/api`);
});

// Fecha as conexões com o banco ao parar a API (Ctrl+C)
async function encerrar() {
  servidor.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", encerrar);
process.on("SIGTERM", encerrar);
