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
import { comprasRoutes } from "./routes/compras.routes.js";
import { notasRoutes } from "./routes/notas.routes.js";
import { pedidosRoutes } from "./routes/pedidos.routes.js";
import { PASTA_UPLOADS } from "./services/fotos.js";

export const app = express();

app.use(cors({ origin: env.CORS_ORIGEM.split(",").map((o) => o.trim()) }));
// 4 MB porque as fotos chegam em base64 (a foto em si é limitada a 2 MB)
app.use(express.json({ limit: "4mb" }));

/** Para checar se a API está no ar */
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Fotos enviadas (públicas: a tag <img> não envia o token; os nomes são aleatórios)
app.use("/api/uploads", express.static(PASTA_UPLOADS, { maxAge: "7d" }));

// Única rota pública: o login
app.use("/api/auth", authRoutes);

// Daqui para baixo, tudo exige login
app.use("/api/usuarios", autenticar, exigirPerfil("ADMIN"), usuariosRoutes);
app.use("/api/onibus", autenticar, onibusRoutes);
app.use("/api/pecas", autenticar, pecasRoutes);
app.use("/api/ordens", autenticar, ordensRoutes);
app.use("/api/compras", autenticar, comprasRoutes);
app.use("/api/notas-fiscais", autenticar, notasRoutes);
app.use("/api/pedidos", autenticar, pedidosRoutes);
app.use("/api/config", autenticar, configRoutes);

app.use((_req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

app.use(tratarErros);
