import { useEffect, useState } from "react";
import { Button, Modal, Spinner } from "react-bootstrap";
import { Link } from "react-router-dom";
import { useFrota, type Resultado } from "../data/frotaContext";
import type { MovimentacaoType, TipoMovimentacao } from "../types/movimentacaoType";
import type { PecaType } from "../types/pecaType";
import { corStatusPeca, formatarData, formatarMoeda } from "../utils/formatadores";

type HistoricoPecaModalProps = {
  peca: PecaType;
  onFechar: () => void;
  /** Mostra o botão "Registrar compra" no rodapé */
  onComprar?: () => void;
};

const tipos: Record<TipoMovimentacao, { rotulo: string; cor: string; sinal: "+" | "-" }> = {
  entrada: { rotulo: "Entrada", cor: "success", sinal: "+" },
  saida: { rotulo: "Saída", cor: "danger", sinal: "-" },
  uso_os: { rotulo: "Uso em OS", cor: "primary", sinal: "-" },
  devolucao_os: { rotulo: "Devolução de OS", cor: "secondary", sinal: "+" },
};

/** Todas as entradas, saídas e usos em OS de uma peça. Renderize só quando for abrir. */
function HistoricoPecaModal({ peca, onFechar, onComprar }: HistoricoPecaModalProps) {
  const { carregarMovimentacoes } = useFrota();
  // null = carregando
  const [carga, setCarga] = useState<Resultado<MovimentacaoType[]> | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarMovimentacoes(peca.id).then((r) => {
      if (ativo) setCarga(r);
    });
    return () => {
      ativo = false;
    };
  }, [carregarMovimentacoes, peca.id]);

  const movimentacoes = carga?.ok ? carga.valor : [];
  const ultimaCompra = movimentacoes.find((m) => m.tipo === "entrada" && m.valor_unitario != null);

  return (
    <Modal show onHide={onFechar} centered size="xl" scrollable>
      <Modal.Header closeButton>
        <Modal.Title as="h5">
          Histórico de estoque
          <span className="text-muted fs-6 fw-normal">
            {" "}
            · {peca.nome} ({peca.codigo})
          </span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="row g-3 mb-3">
          <div className="col-6 col-md-3">
            <div className="text-muted small">Em estoque</div>
            <div className="fw-semibold">
              {peca.quantidade} {peca.unidade}{" "}
              <span className={`badge ${corStatusPeca(peca.status)}`}>{peca.status}</span>
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="text-muted small">Estoque mínimo</div>
            <div className="fw-semibold">
              {peca.estoque_minimo} {peca.unidade}
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="text-muted small">Valor cadastrado</div>
            <div className="fw-semibold">{formatarMoeda(peca.valor)}</div>
          </div>
          <div className="col-6 col-md-3">
            <div className="text-muted small">Última compra</div>
            <div className="fw-semibold">
              {ultimaCompra
                ? `${formatarMoeda(ultimaCompra.valor_unitario ?? 0)} em ${formatarData(ultimaCompra.data)}`
                : "-"}
            </div>
          </div>
        </div>

        {carga === null && (
          <div className="d-flex align-items-center gap-2 text-muted py-4 justify-content-center">
            <Spinner animation="border" size="sm" /> Carregando histórico...
          </div>
        )}
        {carga && !carga.ok && <p className="text-danger">{carga.motivo}</p>}
        {carga?.ok && movimentacoes.length === 0 && (
          <p className="text-muted py-3 text-center mb-0">Nenhuma movimentação registrada.</p>
        )}

        {movimentacoes.length > 0 && (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th className="text-end">Qtd.</th>
                  <th className="text-end">Valor unit.</th>
                  <th>Detalhes</th>
                  <th>Usuário</th>
                </tr>
              </thead>
              <tbody>
                {movimentacoes.map((m) => {
                  const tipo = tipos[m.tipo];
                  return (
                    <tr key={m.id}>
                      <td className="text-nowrap">{formatarData(m.data)}</td>
                      <td>
                        <span className={`badge bg-${tipo.cor}`}>{tipo.rotulo}</span>
                      </td>
                      <td className={`text-end text-nowrap fw-semibold text-${tipo.cor}`}>
                        {tipo.sinal}
                        {m.quantidade} {peca.unidade}
                      </td>
                      <td className="text-end text-nowrap">
                        {m.valor_unitario != null ? formatarMoeda(m.valor_unitario) : "-"}
                      </td>
                      <td className="small">
                        {m.observacao && <div>{m.observacao}</div>}
                        {m.compra?.nota_fiscal && (
                          <div>
                            <Link to={`/notas-fiscais/${m.compra.nota_fiscal.id}`} onClick={onFechar}>
                              NF {m.compra.nota_fiscal.numero}
                            </Link>{" "}
                            <span className="text-muted">· {m.compra.nota_fiscal.fornecedor}</span>
                          </div>
                        )}
                        {m.compra && !m.compra.nota_fiscal && (
                          <div className="text-muted">
                            Sem nota fiscal{m.compra.fornecedor ? ` · ${m.compra.fornecedor}` : ""}
                          </div>
                        )}
                        {m.os_id && (
                          <Link to={`/os/${m.os_id}`} onClick={onFechar}>
                            Ver OS #{m.os_id}
                          </Link>
                        )}
                      </td>
                      <td className="text-nowrap">{m.usuario}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {movimentacoes.length === 100 && (
              <p className="text-muted small mt-2 mb-0">Mostrando as 100 movimentações mais recentes.</p>
            )}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        {onComprar && (
          <Button variant="outline-primary" onClick={onComprar}>
            Registrar compra
          </Button>
        )}
        <Button variant="secondary" onClick={onFechar}>
          Fechar
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default HistoricoPecaModal;
