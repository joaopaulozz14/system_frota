import { useState, type FormEvent } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { useFrota } from "../data/frotaContext";
import type { PecaType } from "../types/pecaType";

type EstoqueModalProps = {
  peca: PecaType;
  onFechar: () => void;
};

/** Registra entrada (compra) ou saída (perda, uso fora de OS) de uma peça */
function EstoqueModal({ peca, onFechar }: EstoqueModalProps) {
  const { movimentarEstoque, notificar } = useFrota();
  const [tipo, setTipo] = useState<"entrada" | "saida">("entrada");
  const [quantidade, setQuantidade] = useState(1);
  const [observacao, setObservacao] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const confirmar = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      setErro("Informe uma quantidade maior que zero");
      return;
    }
    setSalvando(true);
    const resultado = await movimentarEstoque(
      peca.id,
      tipo === "entrada" ? quantidade : -quantidade,
      observacao.trim(),
    );
    setSalvando(false);
    if (!resultado.ok) {
      setErro(resultado.motivo);
      return;
    }
    notificar(
      `${tipo === "entrada" ? "Entrada" : "Saída"} de ${quantidade} ${peca.unidade} registrada`,
    );
    onFechar();
  };

  return (
    <Modal show onHide={onFechar} centered>
      <Form noValidate onSubmit={confirmar}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">Movimentar estoque</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-3">
            <strong>{peca.nome}</strong>
            <br />
            <span className="text-muted">
              Em estoque: {peca.quantidade} {peca.unidade}
            </span>
          </p>

          <div className="d-flex gap-3 mb-3">
            <Form.Check
              type="radio"
              id="mov-entrada"
              label="Entrada"
              checked={tipo === "entrada"}
              onChange={() => setTipo("entrada")}
            />
            <Form.Check
              type="radio"
              id="mov-saida"
              label="Saída"
              checked={tipo === "saida"}
              onChange={() => setTipo("saida")}
            />
          </div>

          <Form.Group controlId="mov-quantidade">
            <Form.Label>Quantidade</Form.Label>
            <Form.Control
              type="number"
              min={1}
              value={Number.isNaN(quantidade) ? "" : quantidade}
              isInvalid={!!erro}
              onChange={(e) => {
                setErro("");
                setQuantidade(Number(e.target.value === "" ? NaN : e.target.value));
              }}
            />
            <Form.Control.Feedback type="invalid">{erro}</Form.Control.Feedback>
          </Form.Group>

          <Form.Group controlId="mov-observacao" className="mt-3">
            <Form.Label>Motivo (opcional)</Form.Label>
            <Form.Control
              placeholder={tipo === "entrada" ? "Ex.: nota fiscal 1234" : "Ex.: peça danificada"}
              maxLength={255}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={salvando}>
            {salvando ? "Salvando..." : "Confirmar"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default EstoqueModal;
