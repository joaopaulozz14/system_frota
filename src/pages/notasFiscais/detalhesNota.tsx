import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button, ProgressBar, Spinner } from "react-bootstrap";
import CompraModal from "../../components/compraModal";
import NotaFiscalModal from "../../components/notaFiscalModal";
import ConfirmarModal from "../../components/confirmarModal";
import { useFrota, type Resultado } from "../../data/frotaContext";
import { useAuth } from "../../auth/authContext";
import type { NotaFiscalDetalhada } from "../../types/notaFiscalType";
import {
  formatarChaveAcesso,
  formatarCnpj,
  formatarData,
  formatarMoeda,
  situacoesNota,
} from "../../utils/formatadores";

/** /notas-fiscais/:id — a chave remonta a tela ao trocar de nota */
export default function DetalhesNota() {
  const { id } = useParams();
  return <ConteudoDetalhesNota key={id} id={Number(id)} />;
}

function ConteudoDetalhesNota({ id }: { id: number }) {
  const navigate = useNavigate();
  const { notas, carregarNota, excluirNota, notificar } = useFrota();
  const { podeGerenciar } = useAuth();

  // null = carregando
  const [carga, setCarga] = useState<Resultado<NotaFiscalDetalhada> | null>(null);
  // muda depois de lançar itens ou editar, para buscar a nota de novo
  const [versao, setVersao] = useState(0);
  const [lancando, setLancando] = useState(false);
  const [editando, setEditando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    let ativo = true;
    carregarNota(id).then((r) => {
      if (ativo) setCarga(r);
    });
    return () => {
      ativo = false;
    };
  }, [carregarNota, id, versao]);

  if (!carga) {
    return (
      <div className="container-fluid px-3 px-md-4 py-4 d-flex align-items-center gap-2 text-muted">
        <Spinner animation="border" size="sm" /> Carregando nota fiscal...
      </div>
    );
  }

  if (!carga.ok) {
    return (
      <div className="container-fluid px-3 px-md-4 py-4">
        <p>{carga.motivo}</p>
        <Link to="/notas-fiscais" className="btn btn-secondary">
          Voltar para a lista
        </Link>
      </div>
    );
  }

  const nota = carga.valor;
  const situacao = situacoesNota[nota.situacao];
  const diferenca = nota.valor_total - nota.valor_lancado;
  const percentual = nota.valor_total > 0 ? (nota.valor_lancado / nota.valor_total) * 100 : 0;

  const excluir = async () => {
    const resultado = await excluirNota(nota.id);
    setExcluindo(false);
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar("Nota fiscal excluída");
    navigate("/notas-fiscais");
  };

  const campos = [
    { rotulo: "Fornecedor", valor: nota.fornecedor },
    { rotulo: "CNPJ", valor: formatarCnpj(nota.cnpj_fornecedor) },
    { rotulo: "Emissão", valor: formatarData(nota.data_emissao) },
    { rotulo: "Série", valor: nota.serie ?? "-" },
    { rotulo: "Cadastrada por", valor: nota.cadastrada_por || "-" },
    { rotulo: "Observação", valor: nota.observacao ?? "-" },
  ];

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <h1 className="h4 mb-0">NF {nota.numero}</h1>
          <span className={`badge ${situacao.classe}`}>{situacao.rotulo}</span>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {nota.situacao !== "conferida" && (
            <Button variant="success" onClick={() => setLancando(true)}>
              Lançar itens no estoque
            </Button>
          )}
          {podeGerenciar && (
            <Button variant="outline-primary" onClick={() => setEditando(true)}>
              Editar
            </Button>
          )}
          {podeGerenciar && nota.qtd_itens === 0 && (
            <Button variant="outline-danger" onClick={() => setExcluindo(true)}>
              Excluir
            </Button>
          )}
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>
            Voltar
          </Button>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="row g-3">
                {campos.map((c) => (
                  <div key={c.rotulo} className="col-6 col-md-4">
                    <div className="text-muted small">{c.rotulo}</div>
                    <div className="fw-semibold text-break">{c.valor}</div>
                  </div>
                ))}
                <div className="col-12">
                  <div className="text-muted small">Chave de acesso</div>
                  <div className="font-monospace small text-break">
                    {formatarChaveAcesso(nota.chave_acesso)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="text-muted small">Valor da nota</div>
              <div className="fs-4 fw-bold mb-3">{formatarMoeda(nota.valor_total)}</div>
              <ProgressBar
                now={Math.min(percentual, 100)}
                variant={nota.situacao === "conferida" ? "success" : "warning"}
                className="mb-2"
              />
              <div className="d-flex justify-content-between small">
                <span>Lançado no estoque</span>
                <span className="fw-semibold">{formatarMoeda(nota.valor_lancado)}</span>
              </div>
              <div className="d-flex justify-content-between small">
                <span>{diferenca >= 0 ? "Falta lançar" : "Lançado a mais"}</span>
                <span className={`fw-semibold ${Math.abs(diferenca) < 0.005 ? "text-success" : "text-warning-emphasis"}`}>
                  {formatarMoeda(Math.abs(diferenca))}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mt-4">
        <div className="card-body">
          <h2 className="h6 mb-3">Itens lançados no estoque</h2>
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Peça</th>
                  <th className="text-end">Qtd.</th>
                  <th className="text-end">Valor unit.</th>
                  <th className="text-end">Subtotal</th>
                  <th>OS</th>
                  <th>Lançado em</th>
                  <th>Por</th>
                </tr>
              </thead>
              <tbody>
                {nota.itens.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-muted text-center py-3">
                      Nenhum item lançado. Use “Lançar itens no estoque” para dar entrada nas peças
                      desta nota.
                    </td>
                  </tr>
                ) : (
                  nota.itens.map((i) => (
                    <tr key={i.id}>
                      <td>
                        {i.peca.nome}
                        <div className="text-muted small">{i.peca.codigo}</div>
                      </td>
                      <td className="text-end text-nowrap">
                        {i.quantidade} {i.peca.unidade}
                      </td>
                      <td className="text-end text-nowrap">
                        {i.valor_unitario != null ? formatarMoeda(i.valor_unitario) : "-"}
                      </td>
                      <td className="text-end text-nowrap">{formatarMoeda(i.subtotal)}</td>
                      <td>{i.os_id ? <Link to={`/os/${i.os_id}`}>#{i.os_id}</Link> : "-"}</td>
                      <td className="text-nowrap">{formatarData(i.data)}</td>
                      <td className="text-nowrap">{i.usuario}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {nota.itens.length > 0 && (
                <tfoot>
                  <tr>
                    <th colSpan={3} className="text-end">
                      Total lançado
                    </th>
                    <th className="text-end text-nowrap">{formatarMoeda(nota.valor_lancado)}</th>
                    <th colSpan={3} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>

      {lancando && (
        <CompraModal
          notaInicial={nota.id}
          onFechar={() => setLancando(false)}
          onSalvo={() => setVersao((v) => v + 1)}
        />
      )}
      {editando && (
        <NotaFiscalModal
          nota={notas.find((n) => n.id === nota.id) ?? nota}
          onFechar={() => setEditando(false)}
          onSalvo={() => setVersao((v) => v + 1)}
        />
      )}
      <ConfirmarModal
        show={excluindo}
        titulo="Excluir nota fiscal"
        mensagem={`Excluir a NF ${nota.numero} de ${nota.fornecedor}?`}
        textoConfirmar="Excluir"
        variante="danger"
        onConfirmar={excluir}
        onCancelar={() => setExcluindo(false)}
      />
    </div>
  );
}
