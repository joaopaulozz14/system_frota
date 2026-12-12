import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import { useAuth } from "../auth/authContext";
import type { UsuarioType } from "../types/usuarioType";

type UsuarioModalProps = {
  usuario?: UsuarioType;
  onFechar: () => void;
};

type FormUsuario = Omit<UsuarioType, "id"> & { senha: string };

/** Formulário de cadastro/edição de usuário. Renderize só quando for abrir. */
function UsuarioModal({ usuario, onFechar }: UsuarioModalProps) {
  const { usuarios, salvarUsuario, notificar } = useFrota();
  const { usuario: logado } = useAuth();
  const ehVoceMesmo = usuario?.id === logado?.id;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormUsuario>({
    defaultValues: usuario
      ? { ...usuario, senha: "" }
      : { perfil: "Mecânico", ativo: true, senha: "" },
  });

  const onSubmit = async (dados: FormUsuario) => {
    const resultado = await salvarUsuario(
      {
        ...dados,
        email: dados.email.trim().toLowerCase(),
        senha: dados.senha || undefined,
        // campos desabilitados chegam vazios: ao editar a si mesmo, mantém perfil e situação
        ...(ehVoceMesmo && usuario ? { perfil: usuario.perfil, ativo: usuario.ativo } : {}),
      },
      usuario?.id,
    );
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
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
              autoComplete="off"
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

          <Form.Group controlId="usuario-senha">
            <Form.Label>{usuario ? "Nova senha" : "Senha"}</Form.Label>
            <Form.Control
              type="password"
              autoComplete="new-password"
              placeholder={usuario ? "Deixe em branco para manter a atual" : "Mínimo 8 caracteres"}
              isInvalid={!!errors.senha}
              {...register("senha", {
                validate: (v) => {
                  if (!v) return usuario ? true : "Informe a senha";
                  return v.length >= 8 || "A senha deve ter pelo menos 8 caracteres";
                },
              })}
            />
            <Form.Control.Feedback type="invalid">{errors.senha?.message}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="usuario-perfil">
            <Form.Label>Perfil</Form.Label>
            <Form.Select disabled={ehVoceMesmo} {...register("perfil")}>
              <option value="Admin">Admin — acesso total</option>
              <option value="Gestor">Gestor — cadastros, estoque e OS</option>
              <option value="Mecânico">Mecânico — OS e consultas</option>
            </Form.Select>
            {ehVoceMesmo && (
              <Form.Text>Você não pode mudar o próprio perfil.</Form.Text>
            )}
          </Form.Group>

          <Form.Check
            type="switch"
            id="usuario-ativo"
            label="Usuário ativo (pode entrar no sistema)"
            disabled={ehVoceMesmo}
            {...register("ativo")}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Salvar"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default UsuarioModal;
