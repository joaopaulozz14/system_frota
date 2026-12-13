import { useState } from "react";
import { Form, ListGroup, Modal } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import { useFrota } from "../data/frotaContext";

type PesquisaModalProps = {
  show: boolean;
  onFechar: () => void;
};

const LIMITE = 5;

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Pesquisa global: ônibus, ordens de serviço e peças */
function PesquisaModal({ show, onFechar }: PesquisaModalProps) {
  const { onibus, ordens, pecas } = useFrota();
  const navigate = useNavigate();
  const [termo, setTermo] = useState("");

  const busca = normalizar(termo.trim());
  const contem = (...campos: (string | number | undefined)[]) =>
    campos.some((c) => c !== undefined && normalizar(String(c)).includes(busca));

  const grupos = busca
    ? [
        {
          titulo: "Ônibus",
          itens: onibus
            .filter((b) => contem(b.placa, b.modelo, b.marca))
            .slice(0, LIMITE)
            .map((b) => ({
              chave: `b${b.id}`,
              texto: `${b.placa} — ${b.marca} ${b.modelo}`,
              destino: `/onibus/${b.id}`,
            })),
        },
        {
          titulo: "Ordens de serviço",
          itens: ordens
            .filter((o) => contem(`#${o.id}`, o.id, o.descricao))
            .slice(0, LIMITE)
            .map((o) => ({
              chave: `o${o.id}`,
              texto: `OS #${o.id} — ${o.descricao}`,
              destino: `/os/${o.id}`,
            })),
        },
        {
          titulo: "Peças",
          itens: pecas
            .filter((p) => contem(p.nome, p.codigo, p.fabricante, p.categoria))
            .slice(0, LIMITE)
            .map((p) => ({
              chave: `p${p.id}`,
              texto: `${p.nome} (${p.codigo})`,
              destino: `/pecas?busca=${encodeURIComponent(p.codigo)}`,
            })),
        },
      ].filter((g) => g.itens.length > 0)
    : [];

  const fechar = () => {
    setTermo("");
    onFechar();
  };

  const abrir = (destino: string) => {
    navigate(destino);
    fechar();
  };

  return (
    <Modal show={show} onHide={fechar} size="lg">
      <Modal.Header closeButton>
        <Modal.Title as="h5">Pesquisar</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form.Control
          autoFocus
          placeholder="Placa, nº da OS, descrição, peça, código..."
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          onKeyDown={(e) => {
            // Enter abre o primeiro resultado
            if (e.key === "Enter" && grupos[0]) abrir(grupos[0].itens[0].destino);
          }}
        />

        {busca && grupos.length === 0 && (
          <p className="text-muted mt-3 mb-0">Nenhum resultado para "{termo}".</p>
        )}

        {grupos.map((g) => (
          <div key={g.titulo} className="mt-3">
            <div className="small fw-bold text-secondary text-uppercase mb-1">{g.titulo}</div>
            <ListGroup>
              {g.itens.map((item) => (
                <ListGroup.Item
                  key={item.chave}
                  action
                  className="text-truncate"
                  onClick={() => abrir(item.destino)}
                >
                  {item.texto}
                </ListGroup.Item>
              ))}
            </ListGroup>
          </div>
        ))}
      </Modal.Body>
    </Modal>
  );
}

export default PesquisaModal;
