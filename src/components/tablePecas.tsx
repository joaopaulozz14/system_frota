import { BoxArrowInDown, PencilSquare, TrashFill } from "react-bootstrap-icons";
import { useFrota } from "../data/frotaContext";
import type { PecaType } from "../types/pecaType";
import { corStatusPeca, formatarMoeda } from "../utils/formatadores";
import { usePaginacao } from "../utils/usePaginacao";
import Paginacao from "./paginacao";

type TablePecasProps = {
  pecas: PecaType[];
  onEditar: (peca: PecaType) => void;
  onExcluir: (peca: PecaType) => void;
  onEstoque: (peca: PecaType) => void;
  /** Sem permissão (perfil MECANICO), a coluna de ações não aparece */
  podeGerenciar: boolean;
};

function TablePecas({ pecas, onEditar, onExcluir, onEstoque, podeGerenciar }: TablePecasProps) {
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
              {podeGerenciar && <th>Ação</th>}
            </tr>
          </thead>
          <tbody>
            {itens.length === 0 && (
              <tr>
                <td colSpan={podeGerenciar ? 9 : 8} className="text-muted py-4">
                  Nenhuma peça encontrada
                </td>
              </tr>
            )}
            {itens.map((peca) => (
              <tr key={peca.id}>
                <td className="text-ellipsis text-start" title={peca.nome}>
                  {peca.nome}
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
                {podeGerenciar && (
                  <td className="text-nowrap">
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-secondary p-1"
                      title="Movimentar estoque"
                      aria-label={`Movimentar estoque de ${peca.nome}`}
                      onClick={() => onEstoque(peca)}
                    >
                      <BoxArrowInDown size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-secondary p-1 ms-1"
                      title="Editar"
                      aria-label={`Editar ${peca.nome}`}
                      onClick={() => onEditar(peca)}
                    >
                      <PencilSquare size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-danger p-1 ms-1"
                      title="Excluir"
                      aria-label={`Excluir ${peca.nome}`}
                      onClick={() => onExcluir(peca)}
                    >
                      <TrashFill size={15} />
                    </button>
                  </td>
                )}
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
