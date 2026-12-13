import express from "express";
import cors from "cors";
import { env } from "./env.js";
import { autenticar, exigirPerfil } from "./middlewares/autenticacao.js";
import { tratarErros } from "./middlewares/erros.js";
import { authRoutes } from "./routes/auth.routes.js";
import { usuariosRoutes } from "./routes/usuarios.routes.js";
import { onibusRoutes } from "./routes/onibus.routes.js";
import { pecasRoutes } from "./routes/pecas.routes.js";
import { ordensRoutes } from "./routes/ordens.routes.js";
import { configRoutes } from "./routes/config.routes.js";

export const app = express();

app.use(cors({ origin: env.CORS_ORIGEM.split(",").map((o) => o.trim()) }));
app.use(express.json({ limit: "1mb" }));

/** Para checar se a API está no ar */
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Única rota pública: o login
app.use("/api/auth", authRoutes);

// Daqui para baixo, tudo exige login
app.use("/api/usuarios", autenticar, exigirPerfil("ADMIN"), usuariosRoutes);
app.use("/api/onibus", autenticar, onibusRoutes);
app.use("/api/pecas", autenticar, pecasRoutes);
app.use("/api/ordens", autenticar, ordensRoutes);
app.use("/api/config", autenticar, configRoutes);

app.use((_req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

app.use(tratarErros);
