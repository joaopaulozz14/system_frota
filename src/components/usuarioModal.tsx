import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import type { UsuarioType } from "../types/usuarioType";

type UsuarioModalProps = {
  usuario?: UsuarioType;
  onFechar: () => void;
};

type FormUsuario = Omit<UsuarioType, "id">;

/** Formulário de cadastro/edição de usuário. Renderize só quando for abrir. */
function UsuarioModal({ usuario, onFechar }: UsuarioModalProps) {
  const { usuarios, salvarUsuario, notificar, config } = useFrota();
  const ehUsuarioAtual = usuario?.id === config.usuarioAtualId;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormUsuario>({
    defaultValues: usuario ?? { perfil: "Mecânico", ativo: true },
  });

  const onSubmit = (dados: FormUsuario) => {
    salvarUsuario({ ...dados, email: dados.email.trim().toLowerCase() }, usuario?.id);
    notificar(usuario ? "Usuário atualizado" : "Usuário cadastrado");
    onFechar();
  };

  return (
    <Modal show onHide={onFechar} centered>
      <Form noValidate onSubmit={handleSubmit(onSubmit)}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">{usuario ? "Editar usuário" : "Novo usuário"}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex flex-column gap-3">
          <Form.Group controlId="usuario-nome">
            <Form.Label>Nome</Form.Label>
            <Form.Control isInvalid={!!errors.nome} {...register("nome", { required: "Campo obrigatório" })} />
            <Form.Control.Feedback type="invalid">{errors.nome?.message}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="usuario-email">
            <Form.Label>E-mail</Form.Label>
            <Form.Control
              type="email"
              isInvalid={!!errors.email}
              {...register("email", {
                required: "Campo obrigatório",
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "E-mail inválido" },
                validate: (v) =>
                  !usuarios.some(
                    (u) => u.email.toLowerCase() === v.trim().toLowerCase() && u.id !== usuario?.id,
                  ) || "E-mail já cadastrado",
              })}
            />
            <Form.Control.Feedback type="invalid">{errors.email?.message}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="usuario-perfil">
            <Form.Label>Perfil</Form.Label>
            <Form.Select {...register("perfil")}>
              <option value="Admin">Admin</option>
              <option value="Gestor">Gestor</option>
              <option value="Mecânico">Mecânico</option>
            </Form.Select>
          </Form.Group>

          <Form.Check
            type="switch"
            id="usuario-ativo"
            label="Usuário ativo"
            disabled={ehUsuarioAtual}
            {...register("ativo")}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit">Salvar</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default UsuarioModal;
