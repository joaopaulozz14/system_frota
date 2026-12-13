import { Dropdown } from "react-bootstrap";
import {
  BoxArrowInDown,
  BoxArrowUp,
  ClockHistory,
  PencilSquare,
  ThreeDotsVertical,
  TrashFill,
} from "react-bootstrap-icons";
import { useFrota } from "../data/frotaContext";
import type { PecaType } from "../types/pecaType";
import { corStatusPeca, formatarMoeda } from "../utils/formatadores";
import { usePaginacao } from "../utils/usePaginacao";
import Paginacao from "./paginacao";

type TablePecasProps = {
  pecas: PecaType[];
  /** Registrar compra (entrada) — liberado para todos */
  onComprar: (peca: PecaType) => void;
  onHistorico: (peca: PecaType) => void;
  onSaida: (peca: PecaType) => void;
  onEditar: (peca: PecaType) => void;
  onExcluir: (peca: PecaType) => void;
  /** Sem permissão (perfil MECANICO), saída, edição e exclusão não aparecem */
  podeGerenciar: boolean;
};

function TablePecas({
  pecas,
  onComprar,
  onHistorico,
  onSaida,
  onEditar,
  onExcluir,
  podeGerenciar,
}: TablePecasProps) {
  const { config } = useFrota();
  const { itens, paginaAtual, totalPaginas, setPagina } = usePaginacao(
    pecas,
    config.itensPorPagina,
  );

  return (
    <div className="bg-white p-3 rounded shadow-sm">
      <div className="table-responsive">
        <table className="table tabela-larga text-center align-middle table-hover mb-3">
          <thead>
            <tr>
              <th>Peça</th>
              <th>Código</th>
              <th>Aplicação</th>
              <th>Fabricante</th>
              <th>Categoria</th>
              <th>Valor</th>
              <th>Estoque</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {itens.length === 0 && (
              <tr>
                <td colSpan={9} className="text-muted py-4">
                  Nenhuma peça encontrada
                </td>
              </tr>
            )}
            {itens.map((peca) => (
              <tr key={peca.id}>
                <td className="text-ellipsis text-start" title={`${peca.nome} — ver histórico`}>
                  <button
                    type="button"
                    className="btn btn-link p-0 text-start text-decoration-none mw-100 text-truncate"
                    onClick={() => onHistorico(peca)}
                  >
                    {peca.nome}
                  </button>
                </td>
                <td className="text-nowrap" title={peca.codigo}>
                  {peca.codigo}
                </td>
                <td>
                  {!peca.aplicacao?.length ? (
                    <span className="text-muted small">Nenhuma aplicação</span>
                  ) : (
                    <select className="form-select form-select-sm" aria-label="Aplicação">
                      {peca.aplicacao.map((p) => (
                        <option key={p.modelo} value={p.modelo}>
                          {p.modelo}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td>{peca.fabricante}</td>
                <td>{peca.categoria}</td>
                <td className="text-nowrap">{formatarMoeda(peca.valor)}</td>
                <td className="text-nowrap">
                  {peca.quantidade} {peca.unidade}
                </td>
                <td className="status-cell">
                  <span className={`badge ${corStatusPeca(peca.status)}`}>{peca.status}</span>
                </td>
                <td className="text-nowrap">
                  <div className="d-inline-flex align-items-center gap-1">
                    <button
                      type="button"
                      className="btn btn-outline-success btn-sm"
                      title="Registrar compra desta peça"
                      onClick={() => onComprar(peca)}
                    >
                      <BoxArrowInDown size={14} className="me-1" />
                      Entrada
                    </button>
                    <Dropdown align="end">
                      <Dropdown.Toggle
                        variant="link"
                        size="sm"
                        className="text-secondary p-1 no-caret"
                        aria-label={`Mais ações para ${peca.nome}`}
                      >
                        <ThreeDotsVertical size={16} />
                      </Dropdown.Toggle>
                      {/* "fixed" para o menu não ficar cortado pela rolagem da tabela */}
                      <Dropdown.Menu popperConfig={{ strategy: "fixed" }} renderOnMount>
                        <Dropdown.Item onClick={() => onHistorico(peca)}>
                          <ClockHistory className="me-2" />
                          Histórico de estoque
                        </Dropdown.Item>
                        {podeGerenciar && (
                          <>
                            <Dropdown.Item onClick={() => onSaida(peca)}>
                              <BoxArrowUp className="me-2" />
                              Registrar saída / perda
                            </Dropdown.Item>
                            <Dropdown.Item onClick={() => onEditar(peca)}>
                              <PencilSquare className="me-2" />
                              Editar cadastro
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item className="text-danger" onClick={() => onExcluir(peca)}>
                              <TrashFill className="me-2" />
                              Excluir
                            </Dropdown.Item>
                          </>
                        )}
                      </Dropdown.Menu>
                    </Dropdown>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Paginacao paginaAtual={paginaAtual} totalPaginas={totalPaginas} onMudar={setPagina} />
    </div>
  );
}

export default TablePecas;
