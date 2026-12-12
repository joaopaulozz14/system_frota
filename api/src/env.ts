import "dotenv/config";
import { z } from "zod";

/** Variáveis de ambiente (.env), validadas ao iniciar. Se faltar algo, a API nem sobe. */
const schema = z.object({
  DATABASE_URL: z.string().startsWith("mysql://", "DATABASE_URL deve começar com mysql://"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET deve ter pelo menos 32 caracteres"),
  JWT_EXPIRA_EM: z.string().default("8h"),
  PORTA: z.coerce.number().int().positive().default(3333),
  CORS_ORIGEM: z.string().default("http://localhost:5173"),
});

const resultado = schema.safeParse(process.env);

if (!resultado.success) {
  console.error("❌ Configuração inválida no arquivo .env:");
  for (const issue of resultado.error.issues) {
    console.error(`   - ${issue.path.join(".")}: ${issue.message}`);
  }
  console.error("   Veja o modelo em api/.env.example");
  process.exit(1);
}

export const env = resultado.data;
