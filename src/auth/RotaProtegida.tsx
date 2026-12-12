import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Spinner } from "react-bootstrap";
import type { ApiPerfil } from "../api/conversores";
import { temPerfil, useAuth } from "./authContext";

type RotaProtegidaProps = {
  children: ReactNode;
  /** Se informado, só esses perfis podem abrir a página */
  perfis?: ApiPerfil[];
};

/** Sem login → manda para /login (e volta para cá depois de entrar) */
export function RotaProtegida({ children, perfis }: RotaProtegidaProps) {
  const { usuario, carregando } = useAuth();
  const location = useLocation();

  if (carregando) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <Spinner animation="border" variant="primary" role="status">
          <span className="visually-hidden">Carregando...</span>
        </Spinner>
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" replace state={{ de: location.pathname + location.search }} />;
  }

  if (perfis && !temPerfil(usuario, perfis)) {
    return (
      <div className="container-fluid px-3 px-md-4 py-5 text-center">
        <h1 className="h4">Acesso restrito</h1>
        <p className="text-muted">Seu perfil não tem permissão para abrir esta página.</p>
        <Link to="/" className="btn btn-primary">
          Ir para o Dashboard
        </Link>
      </div>
    );
  }

  return children;
}
