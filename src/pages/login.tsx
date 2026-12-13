import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import { Truck } from "react-bootstrap-icons";
import { useAuth } from "../auth/authContext";
import { mensagemDeErro } from "../api/api";

type FormLogin = { email: string; senha: string };

function Login() {
  const { usuario, entrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [erro, setErro] = useState("");

  // Página que a pessoa tentou abrir antes de ser mandada para o login
  const destino = (location.state as { de?: string } | null)?.de ?? "/";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormLogin>();

  if (usuario) return <Navigate to={destino} replace />;

  const onSubmit = async ({ email, senha }: FormLogin) => {
    setErro("");
    try {
      await entrar(email.trim(), senha);
      navigate(destino, { replace: true });
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };

  return (
    <div className="login-pagina min-vh-100 d-flex align-items-center justify-content-center p-3">
      <div className="card shadow-sm login-card w-100">
        <div className="card-body p-4 p-sm-5">
          <div className="text-center mb-4">
            <div className="login-icone rounded-circle bg-primary text-white d-inline-flex align-items-center justify-content-center mb-3">
              <Truck size={28} />
            </div>
            <h1 className="h4 mb-1">Sistema de Frota</h1>
            <p className="text-muted mb-0">Entre com seu e-mail e senha</p>
          </div>

          {erro && (
            <Alert variant="danger" className="py-2">
              {erro}
            </Alert>
          )}

          <Form noValidate onSubmit={handleSubmit(onSubmit)}>
            <Form.Group className="mb-3" controlId="login-email">
              <Form.Label>E-mail</Form.Label>
              <Form.Control
                type="email"
                autoComplete="username"
                autoFocus
                isInvalid={!!errors.email}
                {...register("email", { required: "Informe o e-mail" })}
              />
              <Form.Control.Feedback type="invalid">{errors.email?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-4" controlId="login-senha">
              <Form.Label>Senha</Form.Label>
              <Form.Control
                type="password"
                autoComplete="current-password"
                isInvalid={!!errors.senha}
                {...register("senha", { required: "Informe a senha" })}
              />
              <Form.Control.Feedback type="invalid">{errors.senha?.message}</Form.Control.Feedback>
            </Form.Group>

            <Button type="submit" className="w-100" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </Button>
          </Form>
        </div>
      </div>
    </div>
  );
}

export default Login;
