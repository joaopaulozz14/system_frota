export type PerfilUsuario = "Admin" | "Gestor" | "Mecânico";

export type UsuarioType = {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
};
