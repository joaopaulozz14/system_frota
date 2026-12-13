import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Form, InputGroup } from "react-bootstrap";
import {
  CheckCircleFill,
  ExclamationTriangleFill,
  HourglassSplit,
  Receipt,
  Search,
} from "react-bootstrap-icons";
import ResumoCards from "../../components/resumoCards";
import Paginacao from "../../components/paginacao";
import NotaFiscalModal from "../../components/notaFiscalModal";
import CompraModal from "../../components/compraModal";
import { useFrota } from "../../data/frotaContext";
import type { SituacaoNota } from "../../types/notaFiscalType";
import {
  formatarCnpj,
  formatarData,
  formatarMoeda,
  situacoesNota,
} from "../../utils/formatadores";
import { usePaginacao } from "../../utils/usePaginacao";

function NotasFiscais() {
  const navigate = useNavigate();
  const { notas, config } = useFrota();
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const [lancando, setLancando] = useState<number | null>(null);

  const termo = busca.trim().toLowerCase();
  const digitos = termo.replace(/\D/g, "");
  const filtradas = notas.filter(
    (n) =>
      (!situacao || n.situacao === situacao) &&
      (!termo ||
        n.fornecedor.toLowerCase().includes(termo) ||
        (digitos &&
          [n.numero, n.cnpj_fornecedor ?? "", n.chave_acesso ?? ""].some((c) => c.includes(digitos)))),
  );
  const { itens, paginaAtual, totalPaginas, setPagina } = usePaginacao(
    filtradas,
    config.itensPorPagina,
  );

  const contar = (s: SituacaoNota) => notas.filter((n) => n.situacao === s).length;
  const valorDoMes = notas
    .filter((n) => n.data_emissao.slice(0, 7) === new Date().toISOString().slice(0, 7))
    .reduce((soma, n) => soma + n.valor_total, 0);

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <ResumoCards
        filtroAtivo={situacao}
        onSelecionar={(f) => setSituacao(f === situacao ? "" : f)}
        cards={[
          {
            titulo: `Notas · ${formatarMoeda(valorDoMes)} no mês`,
            valor: notas.length,
            filtro: "",
            fundoIcone: "#DBEAFE",
            icone: <Receipt size={25} className="text-primary" />,
          },
          {
            titulo: "Conferidas",
            valor: contar("conferida"),
            filtro: "conferida",
            cor: "success",
            fundoIcone: "#DCFCE7",
            icone: <CheckCircleFill size={25} className="text-success" />,
          },
          {
            titulo: "Valores diferentes",
            valor: contar("divergente"),
            filtro: "divergente",
            cor: "warning",
            fundoIcone: "#FFEDD5",
            icone: <ExclamationTriangleFill size={25} className="text-warning" />,
          },
          {
            titulo: "Sem itens lançados",
            valor: contar("sem_itens"),
            filtro: "sem_itens",
            fundoIcone: "#E5E7EB",
            icone: <HourglassSplit size={25} className="text-secondary" />,
          },
        ]}
      />

      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-1">Notas fiscais</h6>
          <p className="text-muted mb-0">
            Notas de compra de peças e o que delas já entrou no estoque
          </p>
        </div>
        <Button className="flex-shrink-0" onClick={() => setCadastrando(true)}>
          + Nova nota fiscal
        </Button>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-6">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              placeholder="Buscar por número, fornecedor, CNPJ ou chave"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPagina(1);
              }}
              aria-label="Buscar nota fiscal"
            />
          </InputGroup>
        </div>
      </div>

      <div className="bg-white p-3 rounded shadow-sm">
        <div className="table-responsive">
          <table className="table tabela-larga align-middle table-hover mb-3">
            <thead>
              <tr>
                <th>Nota</th>
                <th>Fornecedor</th>
                <th>Emissão</th>
                <th className="text-end">Valor da nota</th>
                <th className="text-end">Lançado</th>
                <th>Situação</th>
                <th className="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {itens.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-muted text-center py-4">
                    {notas.length === 0
                      ? "Nenhuma nota cadastrada ainda."
                      : "Nenhuma nota encontrada."}
                  </td>
                </tr>
              )}
              {itens.map((n) => (
                <tr
                  key={n.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/notas-fiscais/${n.id}`)}
                >
                  <td className="text-nowrap fw-semibold">
                    NF {n.numero}
                    {n.serie && <span className="text-muted fw-normal"> · série {n.serie}</span>}
                  </td>
                  <td>
                    {n.fornecedor}
                    {n.cnpj_fornecedor && (
                      <div className="text-muted small">{formatarCnpj(n.cnpj_fornecedor)}</div>
                    )}
                  </td>
                  <td className="text-nowrap">{formatarData(n.data_emissao)}</td>
                  <td className="text-end text-nowrap">{formatarMoeda(n.valor_total)}</td>
                  <td className="text-end text-nowrap">
                    {formatarMoeda(n.valor_lancado)}
                    <div className="text-muted small">
                      {n.qtd_itens} {n.qtd_itens === 1 ? "item" : "itens"}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${situacoesNota[n.situacao].classe}`}>
                      {situacoesNota[n.situacao].rotulo}
                    </span>
                  </td>
                  <td className="text-end">
                    {n.situacao !== "conferida" && (
                      <Button
                        size="sm"
                        variant="outline-success"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLancando(n.id);
                        }}
                      >
                        Lançar itens
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Paginacao paginaAtual={paginaAtual} totalPaginas={totalPaginas} onMudar={setPagina} />
      </div>

      {cadastrando && (
        <NotaFiscalModal
          onFechar={() => setCadastrando(false)}
          onSalvo={(id) => navigate(`/notas-fiscais/${id}`)}
        />
      )}
      {lancando && <CompraModal notaInicial={lancando} onFechar={() => setLancando(null)} />}
    </div>
  );
}

export default NotasFiscais;
