import { createContext, useContext } from "react";
import type { ApiPerfil, ApiUsuario } from "../api/conversores";

export type AuthContextType = {
  /** Usuário logado (null = não logado) */
  usuario: ApiUsuario | null;
  /** true enquanto confere se o token salvo ainda é válido */
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => void;
  /** Perfil ADMIN: usuários e configurações */
  ehAdmin: boolean;
  /** ADMIN ou GESTOR: cadastros de ônibus e peças, estoque e exclusões */
  podeGerenciar: boolean;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth precisa estar dentro do <AuthProvider>");
  return ctx;
}

export function temPerfil(usuario: ApiUsuario | null, perfis: ApiPerfil[]) {
  return !!usuario && perfis.includes(usuario.perfil);
}
