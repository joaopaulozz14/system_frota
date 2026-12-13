import { Button, Modal } from "react-bootstrap";
import type { ReactNode } from "react";

type ConfirmarModalProps = {
  show: boolean;
  titulo: string;
  mensagem: ReactNode;
  textoConfirmar?: string;
  variante?: "danger" | "primary" | "success" | "warning";
  onConfirmar: () => void;
  onCancelar: () => void;
};

/** Janela de confirmação para ações que não dá para desfazer facilmente */
function ConfirmarModal({
  show,
  titulo,
  mensagem,
  textoConfirmar = "Confirmar",
  variante = "danger",
  onConfirmar,
  onCancelar,
}: ConfirmarModalProps) {
  return (
    <Modal show={show} onHide={onCancelar} centered>
      <Modal.Header closeButton>
        <Modal.Title as="h5">{titulo}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{mensagem}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button variant={variante} onClick={onConfirmar}>
          {textoConfirmar}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ConfirmarModal;
