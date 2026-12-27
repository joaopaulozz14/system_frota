import { useNavigate } from "react-router-dom";
import { useFrota } from "../data/frotaContext";
import type { OrdemServicoType } from "../types/ordemServicoType";
import {
  corStatusOS,
  corTipoManutencao,
  formatarData,
  formatarKm,
  formatarTipoManutencao,
} from "../utils/formatadores";
import { usePaginacao } from "../utils/usePaginacao";
import Paginacao from "./paginacao";

function TableOS({ ordens }: { ordens: OrdemServicoType[] }) {
  const { onibus, pecas, pedidos, config } = useFrota();
  /** Pedidos de peça pendentes por OS */
  const aguardando = new Map<number, number>();
  for (const p of pedidos) {
    if (p.status === "pendente") aguardando.set(p.os_id, (aguardando.get(p.os_id) ?? 0) + 1);
  }
  const navigate = useNavigate();
  const { itens, paginaAtual, totalPaginas, setPagina } = usePaginacao(
    ordens,
    config.itensPorPagina,
  );

  return (
    <div className="bg-white p-3 rounded shadow-sm">
      <div className="table-responsive">
        <table className="table tabela-larga text-center align-middle table-hover mb-3">
          <thead>
            <tr>
              <th>ID</th>
              <th>Ônibus</th>
              <th>Descrição</th>
              <th>Tipo</th>
              <th>Peças</th>
              <th>Status</th>
              <th>KM</th>
              <th>Abertura</th>
              <th>Fechamento</th>
            </tr>
          </thead>
          <tbody>
            {itens.length === 0 && (
              <tr>
                <td colSpan={9} className="text-muted py-4">
                  Nenhuma OS encontrada
                </td>
              </tr>
            )}
            {itens.map((os) => {
              const bus = onibus.find((o) => o.id === os.onibus_id);
              return (
                <tr
                  key={os.id}
                  onClick={() => navigate(`/os/${os.id}`)}
                  className="cursor-pointer"
                >
                  <td>{os.id}</td>
                  <td className="text-nowrap">{bus?.placa ?? "-"}</td>
                  <td className="text-ellipsis text-start" title={os.descricao}>
                    {os.descricao}
                  </td>
                  <td className="text-nowrap">
                    <span className={`badge ${corTipoManutencao(os.tipo_manutencao)}`}>
                      {formatarTipoManutencao(os.tipo_manutencao)}
                    </span>
                    {os.troca_oleo && (
                      <span className="badge text-bg-light border ms-1" title="Com troca de óleo">
                        Óleo
                      </span>
                    )}
                  </td>
                  <td>
                    {os.pecas.length === 0 ? (
                      <span className="text-muted small">Nenhuma peça</span>
                    ) : (
                      <select
                        className="form-select form-select-sm"
                        aria-label="Peças da OS"
                        // impede que abrir a lista de peças também abra a OS
                        onClick={(e) => e.stopPropagation()}
                      >
                        {os.pecas.map((p) => (
                          <option key={p.peca_id} value={p.peca_id}>
                            {pecas.find((x) => x.id === p.peca_id)?.nome ?? "Peça removida"} (
                            {p.quantidade})
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="status-cell">
                    <span className={`badge ${corStatusOS(os.status)}`}>{os.status}</span>
                    {aguardando.get(os.id) && (
                      <span
                        className="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle d-block mt-1"
                        title="Peças pedidas que ainda não chegaram"
                      >
                        Aguardando peça ({aguardando.get(os.id)})
                      </span>
                    )}
                  </td>
                  <td className="text-nowrap">{formatarKm(os.km_registrado)}</td>
                  <td>{formatarData(os.data_abertura)}</td>
                  <td>{formatarData(os.data_fechamento)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Paginacao paginaAtual={paginaAtual} totalPaginas={totalPaginas} onMudar={setPagina} />
    </div>
  );
}

export default TableOS;
