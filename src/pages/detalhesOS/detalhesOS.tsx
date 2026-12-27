import { useEffect, useState, type FormEvent } from "react";
import { Spinner } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FaCheck,
  FaPencilAlt,
  FaArrowLeft,
  FaPlay,
  FaRedo,
  FaTrash,
} from "react-icons/fa";
import ConfirmarModal from "../../components/confirmarModal";
import PedidoModal from "../../components/pedidoModal";
import TabelaPedidos from "../../components/tabelaPedidos";
import { useFrota } from "../../data/frotaContext";
import { useAuth } from "../../auth/authContext";
import { formatarTipoVeiculo, fotoDoVeiculo } from "../../utils/veiculos";
import {
  corStatusOS,
  corTipoManutencao,
  formatarTipoManutencao,
  formatarData,
  formatarKm,
  formatarMoeda,
} from "../../utils/formatadores";

type Acao = "finalizar" | "reabrir" | "excluir";

const confirmacoes: Record<
  Acao,
  { titulo: string; mensagem: string; botao: string; variante: "success" | "warning" | "danger" }
> = {
  finalizar: {
    titulo: "Finalizar OS",
    mensagem: "A OS será fechada com a data de hoje. Deseja continuar?",
    botao: "Finalizar",
    variante: "success",
  },
  reabrir: {
    titulo: "Reabrir OS",
    mensagem: "A OS voltará para o status Aberto e a data de fechamento será removida.",
    botao: "Reabrir",
    variante: "warning",
  },
  excluir: {
    titulo: "Excluir OS",
    mensagem:
      "A OS e seu histórico serão apagados e as peças usadas voltarão para o estoque. Essa ação não pode ser desfeita.",
    botao: "Excluir",
    variante: "danger",
  },
};

/** A `key` reinicia a tela (e a busca na API) ao navegar de uma OS para outra */
export default function DetalhesOS() {
  const { id } = useParams<{ id: string }>();
  return <ConteudoDetalhesOS key={id} id={Number(id)} />;
}

function ConteudoDetalhesOS({ id }: { id: number }) {
  const navigate = useNavigate();
  const {
    ordens,
    onibus,
    pecas,
    pedidos,
    historico,
    carregarDetalhesOS,
    alterarStatusOS,
    excluirOS,
    adicionarObservacao,
    notificar,
  } = useFrota();
  const { podeGerenciar } = useAuth();

  const [acao, setAcao] = useState<Acao | null>(null);
  const [novaObservacao, setNovaObservacao] = useState("");
  const [pedindo, setPedindo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  // observações e histórico só vêm da API nos detalhes da OS
  const [carga, setCarga] = useState<"carregando" | "ok" | "erro">("carregando");

  useEffect(() => {
    carregarDetalhesOS(id).then((r) => setCarga(r.ok ? "ok" : "erro"));
  }, [id, carregarDetalhesOS]);

  const os = ordens.find((o) => o.id === id);

  if (!os && carga === "carregando") {
    return (
      <div className="d-flex justify-content-center py-5">
        <Spinner animation="border" variant="primary" role="status">
          <span className="visually-hidden">Carregando...</span>
        </Spinner>
      </div>
    );
  }

  if (!os) {
    return (
      <div className="container-fluid px-3 px-md-4 py-4">
        <p className="mb-3">OS não encontrada.</p>
        <Link to="/os" className="btn btn-secondary">
          Voltar para a lista
        </Link>
      </div>
    );
  }

  const bus = onibus.find((b) => b.id === os.onibus_id);
  const pecasDaOS = os.pecas.map((item) => ({
    ...item,
    info: pecas.find((p) => p.id === item.peca_id),
  }));
  const custoTotal = pecasDaOS.reduce(
    (soma, p) => soma + (p.info?.valor ?? 0) * p.quantidade,
    0,
  );
  const historicoDaOS = historico[os.id] ?? [];
  const fechada = os.status === "Fechado";
  const pedidosDaOS = pedidos.filter((p) => p.os_id === os.id);
  const pendentes = pedidosDaOS.filter((p) => p.status === "pendente");

  // finalizar com pedido pendente é permitido, mas avisa
  const mensagemFinalizar = [
    confirmacoes.finalizar.mensagem,
    os.troca_oleo &&
      `A troca de óleo será registrada no veículo com ${formatarKm(os.km_registrado)}.`,
  ]
    .filter(Boolean)
    .join(" ");

  const executarAcao = async () => {
    const atual = acao;
    setAcao(null);
    setSalvando(true);
    const resultado =
      atual === "finalizar"
        ? await alterarStatusOS(os.id, "Fechado")
        : atual === "reabrir"
          ? await alterarStatusOS(os.id, "Aberto")
          : await excluirOS(os.id);
    setSalvando(false);

    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    if (atual === "finalizar") notificar(`OS #${os.id} finalizada`);
    else if (atual === "reabrir") notificar(`OS #${os.id} reaberta`, "info");
    else {
      notificar(`OS #${os.id} excluída`);
      navigate("/os");
    }
  };

  const iniciarExecucao = async () => {
    setSalvando(true);
    const resultado = await alterarStatusOS(os.id, "Em andamento");
    setSalvando(false);
    if (resultado.ok) notificar("Execução iniciada", "info");
    else notificar(resultado.motivo, "danger");
  };

  const enviarObservacao = async (e: FormEvent) => {
    e.preventDefault();
    const texto = novaObservacao.trim();
    if (!texto) return;
    setSalvando(true);
    const resultado = await adicionarObservacao(os.id, texto);
    setSalvando(false);
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    setNovaObservacao("");
    notificar("Observação adicionada");
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      {/* Cabeçalho */}
      <div className="d-flex flex-column flex-xl-row justify-content-between align-items-xl-start gap-3 mb-4">
        <div className="min-w-0">
          <h4 className="mb-2">
            OS #{os.id} - {os.descricao}
          </h4>
          <span className={`badge ${corStatusOS(os.status)}`}>{os.status}</span>
        </div>

        <div className="d-flex flex-wrap gap-2 flex-shrink-0">
          {os.status === "Aberto" && (
            <button
              type="button"
              className="btn btn-warning d-flex align-items-center gap-2"
              disabled={salvando}
              onClick={iniciarExecucao}
            >
              <FaPlay /> Iniciar execução
            </button>
          )}
          {!fechada && (
            <button
              type="button"
              className="btn btn-success d-flex align-items-center gap-2"
              onClick={() => setAcao("finalizar")}
            >
              <FaCheck /> Finalizar OS
            </button>
          )}
          {fechada ? (
            <button
              type="button"
              className="btn btn-outline-warning d-flex align-items-center gap-2"
              onClick={() => setAcao("reabrir")}
            >
              <FaRedo /> Reabrir
            </button>
          ) : (
            <Link
              to={`/os/${os.id}/editar`}
              className="btn btn-primary d-flex align-items-center gap-2"
            >
              <FaPencilAlt /> Editar
            </Link>
          )}
          {podeGerenciar && (
            <button
              type="button"
              className="btn btn-outline-danger d-flex align-items-center gap-2"
              disabled={salvando}
              onClick={() => setAcao("excluir")}
            >
              <FaTrash /> Excluir
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary d-flex align-items-center gap-2"
            onClick={() => navigate(-1)}
          >
            <FaArrowLeft /> Voltar
          </button>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-lg-8 d-flex flex-column gap-4">
          {/* Informações */}
          <div className="bg-white p-3 p-md-4 border rounded shadow-sm">
            <p className="fw-bold border-bottom pb-2">Informações da OS</p>
            <div className="row g-3 border-bottom pb-3">
              <div className="col-6 col-md-4">
                <div className="text-muted small">Ônibus</div>
                <div className="fw-semibold">
                  {bus ? <Link to={`/onibus/${bus.id}`}>{bus.placa}</Link> : "-"}
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-muted small">KM na abertura</div>
                <div className="fw-semibold">{formatarKm(os.km_registrado)}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-muted small">Aberta por</div>
                <div className="fw-semibold">{os.autor_abertura || "-"}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-muted small">Data de abertura</div>
                <div className="fw-semibold">{formatarData(os.data_abertura)}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-muted small">Data de fechamento</div>
                <div className="fw-semibold">{formatarData(os.data_fechamento)}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-muted small">Custo em peças</div>
                <div className="fw-semibold">{formatarMoeda(custoTotal)}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-muted small">Tipo de manutenção</div>
                <span className={`badge ${corTipoManutencao(os.tipo_manutencao)}`}>
                  {formatarTipoManutencao(os.tipo_manutencao)}
                </span>
              </div>
              <div className="col-6 col-md-8">
                <div className="text-muted small">Troca de óleo</div>
                <div className="fw-semibold">
                  {!os.troca_oleo
                    ? "Não"
                    : os.status === "Fechado"
                      ? `Sim — registrada no veículo (${formatarKm(os.km_registrado)})`
                      : "Sim — será registrada no veículo ao finalizar a OS"}
                </div>
              </div>
            </div>
            <p className="mt-3 mb-0">{os.descricao}</p>
          </div>

          {/* Peças */}
          <div className="bg-white p-3 p-md-4 border rounded shadow-sm">
            <p className="fw-bold">Peças Utilizadas</p>
            <div className="table-responsive">
              <table className="table border mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Peça</th>
                    <th>Código</th>
                    <th>Categoria</th>
                    <th className="text-end">Qtd.</th>
                    <th className="text-end">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {pecasDaOS.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-muted text-center">
                        Nenhuma peça utilizada
                      </td>
                    </tr>
                  ) : (
                    pecasDaOS.map((p) => (
                      <tr key={p.peca_id}>
                        <td>{p.info?.nome ?? "Peça removida"}</td>
                        <td className="text-nowrap">{p.info?.codigo ?? "-"}</td>
                        <td>{p.info?.categoria ?? "-"}</td>
                        <td className="text-end">{p.quantidade}</td>
                        <td className="text-end text-nowrap">
                          {formatarMoeda((p.info?.valor ?? 0) * p.quantidade)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {pecasDaOS.length > 0 && (
                  <tfoot>
                    <tr>
                      <th colSpan={4} className="text-end">
                        Total
                      </th>
                      <th className="text-end text-nowrap">{formatarMoeda(custoTotal)}</th>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Pedidos de peça (peças encomendadas que ainda vão chegar) */}
          <div className="bg-white p-3 p-md-4 border rounded shadow-sm">
            <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
              <p className="fw-bold mb-0">
                Pedidos de Peças
                {pendentes.length > 0 && (
                  <span className="badge bg-warning text-dark ms-2">
                    {pendentes.length} aguardando
                  </span>
                )}
              </p>
              {!fechada && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => setPedindo(true)}
                >
                  + Pedir peça
                </button>
              )}
            </div>
            <TabelaPedidos pedidos={pedidosDaOS} vazio="Nenhuma peça pedida para esta OS" />
          </div>

          {/* Observações */}
          <div className="bg-white p-3 p-md-4 border rounded shadow-sm">
            <p className="fw-bold">Observações</p>
            {os.observacoes.length === 0 ? (
              <p className="text-muted">
                {carga === "carregando" ? "Carregando..." : "Nenhuma observação"}
              </p>
            ) : (
              os.observacoes.map((obs, index) => (
                <div key={index} className="mb-3 pb-2 border-bottom">
                  <small className="text-muted">
                    {formatarData(obs.data)} - {obs.autor}
                  </small>
                  <p className="mb-0">{obs.texto}</p>
                </div>
              ))
            )}

            <form onSubmit={enviarObservacao} className="d-flex flex-column gap-2">
              <label htmlFor="nova-observacao" className="visually-hidden">
                Nova observação
              </label>
              <textarea
                id="nova-observacao"
                rows={2}
                className="form-control"
                placeholder="Adicionar uma observação..."
                value={novaObservacao}
                onChange={(e) => setNovaObservacao(e.target.value)}
              />
              <div>
                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  disabled={!novaObservacao.trim() || salvando}
                >
                  Adicionar observação
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="col-12 col-lg-4 d-flex flex-column gap-4">
          <div className="bg-white p-3 p-md-4 border rounded shadow-sm text-center">
            <p className="fw-bold">{bus ? formatarTipoVeiculo(bus.tipo) : "Veículo"}</p>
            <img
              src={fotoDoVeiculo(bus)}
              alt={`Foto do veículo ${bus?.placa ?? ""}`}
              className="img-fluid rounded mb-2"
            />
            <p className="mb-0">
              {bus ? `${bus.placa} — ${bus.marca} ${bus.modelo}` : "-"}
            </p>
          </div>

          <div className="bg-white p-3 p-md-4 border rounded shadow-sm">
            <p className="fw-bold">Histórico da OS</p>
            {historicoDaOS.length === 0 ? (
              <p className="text-muted mb-0">
                {carga === "carregando"
                  ? "Carregando..."
                  : carga === "erro"
                    ? "Não foi possível carregar o histórico"
                    : "Sem histórico"}
              </p>
            ) : (
              <ul className="mb-0 ps-3">
                {historicoDaOS.map((h, index) => (
                  <li key={index} className="mb-1">
                    <span className="text-muted small">{formatarData(h.data)}</span>
                    <br />
                    {h.acao} <span className="text-muted small">({h.autor})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <ConfirmarModal
        show={!!acao}
        titulo={acao ? confirmacoes[acao].titulo : ""}
        mensagem={
          !acao ? (
            ""
          ) : acao === "finalizar" ? (
            <>
              {pendentes.length > 0 && (
                <div className="alert alert-warning py-2">
                  <strong>
                    {pendentes.length === 1
                      ? "1 peça pedida ainda não chegou"
                      : `${pendentes.length} peças pedidas ainda não chegaram`}
                    :
                  </strong>{" "}
                  {pendentes.map((p) => p.descricao).join(", ")}. Se a OS for finalizada, essas
                  peças vão só para o estoque quando chegarem.
                </div>
              )}
              {mensagemFinalizar}
            </>
          ) : (
            confirmacoes[acao].mensagem
          )
        }
        textoConfirmar={acao ? confirmacoes[acao].botao : ""}
        variante={acao ? confirmacoes[acao].variante : "danger"}
        onConfirmar={executarAcao}
        onCancelar={() => setAcao(null)}
      />

      {pedindo && <PedidoModal osId={os.id} onFechar={() => setPedindo(false)} />}
    </div>
  );
}
