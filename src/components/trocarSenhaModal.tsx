import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { api, mensagemDeErro } from "../api/api";
import { useFrota } from "../data/frotaContext";

type FormSenha = { senha_atual: string; nova_senha: string; confirmacao: string };

/** O próprio usuário troca a senha (PUT /api/auth/me/senha) */
function TrocarSenhaModal({ onFechar }: { onFechar: () => void }) {
  const { notificar } = useFrota();
  const {
    register,
    handleSubmit,
    setError,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormSenha>();

  const onSubmit = async ({ senha_atual, nova_senha }: FormSenha) => {
    try {
      await api("PUT", "/auth/me/senha", { senha_atual, nova_senha });
      notificar("Senha alterada");
      onFechar();
    } catch (erro) {
      setError("senha_atual", { message: mensagemDeErro(erro) });
    }
  };

  return (
    <Modal show onHide={onFechar} centered>
      <Form noValidate onSubmit={handleSubmit(onSubmit)}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">Alterar minha senha</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex flex-column gap-3">
          <Form.Group controlId="senha-atual">
            <Form.Label>Senha atual</Form.Label>
            <Form.Control
              type="password"
              autoComplete="current-password"
              isInvalid={!!errors.senha_atual}
              {...register("senha_atual", { required: "Informe a senha atual" })}
            />
            <Form.Control.Feedback type="invalid">{errors.senha_atual?.message}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="senha-nova">
            <Form.Label>Nova senha</Form.Label>
            <Form.Control
              type="password"
              autoComplete="new-password"
              isInvalid={!!errors.nova_senha}
              {...register("nova_senha", {
                required: "Informe a nova senha",
                minLength: { value: 8, message: "Mínimo 8 caracteres" },
              })}
            />
            <Form.Control.Feedback type="invalid">{errors.nova_senha?.message}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="senha-confirmacao">
            <Form.Label>Repita a nova senha</Form.Label>
            <Form.Control
              type="password"
              autoComplete="new-password"
              isInvalid={!!errors.confirmacao}
              {...register("confirmacao", {
                validate: (v) => v === getValues("nova_senha") || "As senhas não são iguais",
              })}
            />
            <Form.Control.Feedback type="invalid">{errors.confirmacao?.message}</Form.Control.Feedback>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Alterar senha"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default TrocarSenhaModal;
