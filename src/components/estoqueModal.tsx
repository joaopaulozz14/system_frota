import { useState, type FormEvent } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { useFrota } from "../data/frotaContext";
import type { PecaType } from "../types/pecaType";

type EstoqueModalProps = {
  peca: PecaType;
  onFechar: () => void;
};

/** Registra a saída de uma peça fora de OS (perda, descarte, ajuste). Entradas são por "Registrar compra". */
function EstoqueModal({ peca, onFechar }: EstoqueModalProps) {
  const { movimentarEstoque, notificar } = useFrota();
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
    if (quantidade > peca.quantidade) {
      setErro(`Há apenas ${peca.quantidade} ${peca.unidade} em estoque`);
      return;
    }
    setSalvando(true);
    const resultado = await movimentarEstoque(
      peca.id,
      -quantidade,
      observacao.trim(),
    );
    setSalvando(false);
    if (!resultado.ok) {
      setErro(resultado.motivo);
      return;
    }
    notificar(`Saída de ${quantidade} ${peca.unidade} registrada`);
    onFechar();
  };

  return (
    <Modal show onHide={onFechar} centered>
      <Form noValidate onSubmit={confirmar}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">Registrar saída</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-3">
            <strong>{peca.nome}</strong>
            <br />
            <span className="text-muted">
              Em estoque: {peca.quantidade} {peca.unidade}
            </span>
          </p>

          <Form.Group controlId="mov-quantidade">
            <Form.Label>Quantidade</Form.Label>
            <Form.Control
              type="number"
              min={1}
              max={peca.quantidade}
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
              placeholder="Ex.: peça danificada, descarte, uso fora de OS"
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
            {salvando ? "Salvando..." : "Registrar saída"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default EstoqueModal;
