import { useState } from "react";
import { Button } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useFrota } from "../data/frotaContext";
import { useAuth } from "../auth/authContext";
import type { PedidoPecaType } from "../types/pedidoType";
import { formatarData, hoje } from "../utils/formatadores";
import { statusPedido } from "../utils/pecas";
import ConfirmarModal from "./confirmarModal";
import ReceberPedidoModal from "./receberPedidoModal";

type TabelaPedidosProps = {
  pedidos: PedidoPecaType[];
  /** Mostra a coluna da OS (na tela geral de pedidos) */
  mostrarOS?: boolean;
  /** false no formulário de edição da OS: receber mexe nas peças da OS que está sendo editada */
  permitirReceber?: boolean;
  vazio?: string;
};

/** Lista de pedidos de peça com as ações de receber (ADMIN/GESTOR) e cancelar */
function TabelaPedidos({
  pedidos,
  mostrarOS = false,
  permitirReceber = true,
  vazio = "Nenhum pedido de peça",
}: TabelaPedidosProps) {
  const { usuarioAtual, cancelarPedido, notificar } = useFrota();
  const { podeGerenciar } = useAuth();
  const [recebendo, setRecebendo] = useState<PedidoPecaType | null>(null);
  const [cancelando, setCancelando] = useState<PedidoPecaType | null>(null);

  const confirmarCancelamento = async () => {
    if (!cancelando) return;
    const resultado = await cancelarPedido(cancelando.id);
    setCancelando(null);
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar("Pedido cancelado", "info");
  };

  return (
    <>
      <div className="table-responsive">
        <table className="table border align-middle mb-0">
          <thead className="table-light">
            <tr>
              {mostrarOS && <th>OS</th>}
              <th>Peça pedida</th>
              <th className="text-end">Qtd.</th>
              <th>Pedido</th>
              <th>Previsão</th>
              <th>Situação</th>
              <th className="text-end">Ações</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.length === 0 && (
              <tr>
                <td colSpan={mostrarOS ? 7 : 6} className="text-muted text-center">
                  {vazio}
                </td>
              </tr>
            )}
            {pedidos.map((p) => {
              const pendente = p.status === "pendente";
              const atrasado = pendente && !!p.previsao_entrega && p.previsao_entrega < hoje();
              const podeCancelar = podeGerenciar || p.pedido_por_id === usuarioAtual?.id;
              return (
                <tr key={p.id}>
                  {mostrarOS && (
                    <td className="text-nowrap">
                      <Link to={`/os/${p.os_id}`}>#{p.os_id}</Link>
                      <div className="text-muted small">{p.os.placa}</div>
                    </td>
                  )}
                  <td>
                    <div className="fw-semibold">{p.descricao}</div>
                    <div className="text-muted small">
                      {[p.fornecedor, p.observacao].filter(Boolean).join(" · ")}
                      {p.peca && (
                        <>
                          {" "}
                          Recebida como {p.peca.nome} ({p.peca.codigo})
                        </>
                      )}
                    </div>
                  </td>
                  <td className="text-end text-nowrap">
                    {p.quantidade} {p.unidade}
                  </td>
                  <td className="small">
                    {formatarData(p.data_pedido.slice(0, 10))}
                    <div className="text-muted">{p.pedido_por}</div>
                  </td>
                  <td className={`small text-nowrap ${atrasado ? "text-danger fw-semibold" : ""}`}>
                    {formatarData(p.previsao_entrega)}
                    {atrasado && <div>Atrasado</div>}
                  </td>
                  <td>
                    <span className={`badge ${statusPedido[p.status].classe}`}>
                      {statusPedido[p.status].rotulo}
                    </span>
                    {!pendente && p.data_conclusao && (
                      <div className="text-muted small">
                        {formatarData(p.data_conclusao.slice(0, 10))}
                        {p.recebido_por && ` · ${p.recebido_por}`}
                      </div>
                    )}
                  </td>
                  <td className="text-end text-nowrap">
                    {pendente && podeGerenciar && permitirReceber && (
                      <Button
                        size="sm"
                        variant="outline-success"
                        className="me-2"
                        onClick={() => setRecebendo(p)}
                      >
                        Receber
                      </Button>
                    )}
                    {pendente && podeCancelar && (
                      <Button size="sm" variant="outline-danger" onClick={() => setCancelando(p)}>
                        Cancelar
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {recebendo && <ReceberPedidoModal pedido={recebendo} onFechar={() => setRecebendo(null)} />}

      <ConfirmarModal
        show={!!cancelando}
        titulo="Cancelar pedido"
        mensagem={`O pedido de "${cancelando?.descricao ?? ""}" será cancelado. Nada muda no estoque.`}
        textoConfirmar="Cancelar pedido"
        variante="danger"
        onConfirmar={confirmarCancelamento}
        onCancelar={() => setCancelando(null)}
      />
    </>
  );
}

export default TabelaPedidos;
