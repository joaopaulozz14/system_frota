import type { Perfil } from "../generated/prisma/client.js";

declare global {
  namespace Express {
    interface Request {
      /** Preenchido pelo middleware autenticar */
      usuario?: { id: number; nome: string; perfil: Perfil };
    }
  }
}

export {};
