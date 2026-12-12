import { useCallback, useEffect, useState, type ReactNode } from "react";
import { api, definirAoPerderSessao, lerToken, salvarToken } from "../api/api";
import type { ApiUsuario } from "../api/conversores";
import { AuthContext, temPerfil } from "./authContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<ApiUsuario | null>(null);
  // Se há um token salvo, precisa conferir com a API antes de liberar as telas
  const [carregando, setCarregando] = useState(() => !!lerToken());

  const sair = useCallback(() => {
    salvarToken(null);
    setUsuario(null);
  }, []);

  // Token salvo de uma visita anterior: confere se ainda vale
  useEffect(() => {
    if (!lerToken()) return;
    api<ApiUsuario>("GET", "/auth/me")
      .then(setUsuario)
      .catch(() => salvarToken(null))
      .finally(() => setCarregando(false));
  }, []);

  // Qualquer resposta 401 da API (token expirou, usuário desativado) desloga
  useEffect(() => {
    definirAoPerderSessao(sair);
    return () => definirAoPerderSessao(null);
  }, [sair]);

  const entrar = async (email: string, senha: string) => {
    const resposta = await api<{ token: string; usuario: ApiUsuario }>("POST", "/auth/login", {
      email,
      senha,
    });
    salvarToken(resposta.token);
    setUsuario(resposta.usuario);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        carregando,
        entrar,
        sair,
        ehAdmin: temPerfil(usuario, ["ADMIN"]),
        podeGerenciar: temPerfil(usuario, ["ADMIN", "GESTOR"]),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
