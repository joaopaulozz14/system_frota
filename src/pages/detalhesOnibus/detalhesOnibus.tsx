import { useState } from "react";
import { Button } from "react-bootstrap";
import { Link, useNavigate, useParams } from "react-router-dom";
import Info from "../../components/Info";
import OnibusModal from "../../components/onibusModal";
import ConfirmarModal from "../../components/confirmarModal";
import { useFrota } from "../../data/frotaContext";
import { useAuth } from "../../auth/authContext";
import {
  corStatusOS,
  corTipoManutencao,
  formatarTipoManutencao,
  formatarData,
  formatarKm,
  formatarMoeda,
  formatarStatusOnibus,
} from "../../utils/formatadores";
import { formatarTipoVeiculo, fotoDoVeiculo } from "../../utils/veiculos";
import {
  corNivel,
  custoEmPecas,
  kmMedioPorDia,
  situacaoManutencao,
  textoFalta,
} from "../../utils/manutencao";

export default function DetalhesOnibus() {
  const navigate = useNavigate();
  const { id } = useParams();
  const busId = Number(id);
  const {
    onibus,
    ordens,
    pecas,
    config,
    excluirOnibus,
    notificar,
  } = useFrota();
  const { podeGerenciar } = useAuth();

  const [editando, setEditando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const bus = onibus.find((b) => b.id === busId);

  if (!bus) {
    return (
      <div className="container-fluid px-3 px-md-4 py-4">
        <p className="mb-3">Ônibus não encontrado.</p>
        <Link to="/onibus" className="btn btn-secondary">
          Voltar para a lista
        </Link>
      </div>
    );
  }

  const ordensDoOnibus = ordens
    .filter((os) => os.onibus_id === busId)
    .sort((a, b) => b.data_abertura.localeCompare(a.data_abertura) || b.id - a.id);

  // Peças usadas no ônibus, somando as quantidades de todas as OS
  const pecasUsadas = new Map<number, number>();
  ordensDoOnibus
    .flatMap((os) => os.pecas)
    .forEach((p) => pecasUsadas.set(p.peca_id, (pecasUsadas.get(p.peca_id) ?? 0) + p.quantidade));

  const situacao = situacaoManutencao(bus, config);
  const kmDia = kmMedioPorDia(ordensDoOnibus);
  const osEmAberto = ordensDoOnibus.filter((os) => os.status !== "Fechado").length;

  const camposInfo = [
    { label: "Tipo", value: formatarTipoVeiculo(bus.tipo) },
    { label: "Placa", value: bus.placa },
    { label: "Modelo", value: bus.modelo },
    { label: "Marca", value: bus.marca },
    { label: "Ano", value: bus.ano },
    { label: "KM Atual", value: formatarKm(bus.km_atual) },
    { label: "Próxima Revisão", value: formatarKm(bus.proxima_revisao) },
    { label: "Status", value: formatarStatusOnibus(bus.status) },
    { label: "KM Última Troca de Óleo", value: formatarKm(bus.km_ultima_troca_oleo) },
  ];

  // última OS finalizada com troca de óleo (a lista já vem da mais recente para a mais antiga)
  const ultimaOSOleo = ordensDoOnibus.find((os) => os.troca_oleo && os.status === "Fechado");
  const osOleoAberta = ordensDoOnibus.find((os) => os.troca_oleo && os.status !== "Fechado");

  const confirmar = async () => {
    const resultado = await excluirOnibus(bus.id);
    setConfirmando(false);
    if (!resultado.ok) {
      notificar(resultado.motivo, "danger");
    } else {
      notificar("Veículo excluído");
      navigate("/onibus");
    }
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      {/* Cabeçalho */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4">
        <h1 className="h4 mb-0">
          {formatarTipoVeiculo(bus.tipo)} {bus.placa}
        </h1>
        <div className="d-flex flex-wrap gap-2">
          <Button onClick={() => navigate(`/novaOS?onibus=${bus.id}`)}>+ Nova OS</Button>
          {podeGerenciar && (
            <>
              <Button variant="outline-primary" onClick={() => setEditando(true)}>
                Editar
              </Button>
              <Button variant="outline-danger" onClick={() => setConfirmando(true)}>
                Excluir
              </Button>
            </>
          )}
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>
            Voltar
          </Button>
        </div>
      </div>

      {/* Informações principais */}
      <div className="card shadow-sm mb-4">
        <div className="card-body d-flex flex-column flex-md-row gap-4">
          <img
            src={fotoDoVeiculo(bus)}
            alt={`Foto do veículo ${bus.placa}`}
            className="rounded border object-fit-cover flex-shrink-0 align-self-center align-self-md-start"
            style={{ width: "220px", maxWidth: "100%", height: "150px" }}
          />
          <div className="row g-3 flex-grow-1">
            {camposInfo.map((c) => (
              <Info key={c.label} {...c} />
            ))}
          </div>
        </div>
      </div>

      {/* Métricas */}
      <div className="row g-3 mb-4">
        <Metric title="Total de OS" value={ordensDoOnibus.length} />
        <Metric
          title="Próxima troca de óleo"
          value={formatarKm(situacao.proximaTrocaOleo)}
          detalhe={textoFalta(situacao.faltaOleo)}
          cor={corNivel[situacao.nivelOleo]}
        />
        <Metric
          title="KM médio / dia"
          value={kmDia === null ? undefined : formatarKm(kmDia)}
          detalhe={kmDia === null ? "Precisa de 2 OS em datas diferentes" : "Calculado pelas OS"}
        />
        <Metric
          title="Custo total em peças"
          value={formatarMoeda(custoEmPecas(ordensDoOnibus, pecas))}
        />
      </div>

      {/* Histórico de OS */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h6 mb-3">Histórico de Ordens de Serviço</h2>
          <div className="table-responsive" style={{ maxHeight: "450px" }}>
            <table className="table table-sm align-middle table-hover mb-0">
              <thead className="table-light sticky-top">
                <tr>
                  <th>OS</th>
                  <th>Descrição</th>
                  <th>Tipo</th>
                  <th>Status</th>
                  <th>KM</th>
                  <th>Abertura</th>
                  <th>Fechamento</th>
                </tr>
              </thead>
              <tbody>
                {ordensDoOnibus.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-muted">
                      Nenhuma OS registrada
                    </td>
                  </tr>
                ) : (
                  ordensDoOnibus.map((os) => (
                    <tr
                      key={os.id}
                      className="cursor-pointer"
                      onClick={() => navigate(`/os/${os.id}`)}
                    >
                      <td>#{os.id}</td>
                      <td>
                        {os.descricao}
                        {os.troca_oleo && (
                          <span className="badge text-bg-light border ms-2">Troca de óleo</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${corTipoManutencao(os.tipo_manutencao)}`}>
                          {formatarTipoManutencao(os.tipo_manutencao)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${corStatusOS(os.status)}`}>{os.status}</span>
                      </td>
                      <td className="text-nowrap">{formatarKm(os.km_registrado)}</td>
                      <td>{formatarData(os.data_abertura)}</td>
                      <td>
                        {os.data_fechamento ? formatarData(os.data_fechamento) : "Em andamento"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Peças utilizadas */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <h2 className="h6 mb-3">Histórico de Peças Utilizadas</h2>
          <div className="table-responsive">
            <table className="table table-sm table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>Peça</th>
                  <th>Categoria</th>
                  <th>Código</th>
                  <th className="text-end">Qtd. total</th>
                </tr>
              </thead>
              <tbody>
                {pecasUsadas.size === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-muted">
                      Nenhuma peça utilizada
                    </td>
                  </tr>
                ) : (
                  [...pecasUsadas].map(([pecaId, quantidade]) => {
                    const info = pecas.find((p) => p.id === pecaId);
                    return (
                      <tr key={pecaId}>
                        <td>{info?.nome ?? "Peça removida"}</td>
                        <td>{info?.categoria ?? "-"}</td>
                        <td className="text-nowrap">{info?.codigo ?? "-"}</td>
                        <td className="text-end">{quantidade}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Manutenção preventiva */}
      <div className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h2 className="h6 mb-0">Manutenção Preventiva</h2>
            {osOleoAberta ? (
              <Button
                size="sm"
                variant="outline-primary"
                onClick={() => navigate(`/os/${osOleoAberta.id}`)}
              >
                Ver OS #{osOleoAberta.id} (troca de óleo em aberto)
              </Button>
            ) : (
              <Button
                size="sm"
                variant="outline-success"
                onClick={() => navigate(`/novaOS?onibus=${bus.id}&tipo=preventiva&oleo=1`)}
              >
                + OS preventiva de troca de óleo
              </Button>
            )}
          </div>
          <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
            <li className="d-flex flex-wrap align-items-center gap-2">
              <span className={`badge bg-${corNivel[situacao.nivelOleo]}`}>&nbsp;</span>
              Troca de óleo prevista para {formatarKm(situacao.proximaTrocaOleo)} (
              {textoFalta(situacao.faltaOleo)}). Intervalo: a cada{" "}
              {formatarKm(config.intervaloTrocaOleoKm)}.
            </li>
            <li className="d-flex flex-wrap align-items-center gap-2 text-muted small">
              {ultimaOSOleo ? (
                <>
                  Última troca registrada pela
                  <Link to={`/os/${ultimaOSOleo.id}`}>OS #{ultimaOSOleo.id}</Link>
                  em {formatarData(ultimaOSOleo.data_fechamento)} (
                  {formatarKm(ultimaOSOleo.km_registrado)}).
                </>
              ) : (
                "A troca de óleo é registrada ao finalizar uma OS com a opção “Troca de óleo” marcada."
              )}
            </li>
            {situacao.proximaRevisao > 0 && (
              <li className="d-flex flex-wrap align-items-center gap-2">
                <span className={`badge bg-${corNivel[situacao.nivelRevisao]}`}>&nbsp;</span>
                Revisão geral em {formatarKm(situacao.proximaRevisao)} (
                {textoFalta(situacao.faltaRevisao)}).
              </li>
            )}
            <li className="d-flex flex-wrap align-items-center gap-2">
              <span className={`badge bg-${osEmAberto ? "warning" : "success"}`}>&nbsp;</span>
              {osEmAberto
                ? `${osEmAberto} OS em aberto para este ônibus.`
                : "Nenhuma OS em aberto."}
            </li>
          </ul>
        </div>
      </div>

      {editando && <OnibusModal onibus={bus} onFechar={() => setEditando(false)} />}

      <ConfirmarModal
        show={confirmando}
        titulo="Excluir veículo"
        mensagem={`Tem certeza que deseja excluir o veículo ${bus.placa}?`}
        textoConfirmar="Excluir"
        variante="danger"
        onConfirmar={confirmar}
        onCancelar={() => setConfirmando(false)}
      />
    </div>
  );
}

function Metric({
  title,
  value,
  detalhe,
  cor,
}: {
  title: string;
  value?: string | number;
  detalhe?: string;
  cor?: string;
}) {
  return (
    <div className="col-6 col-lg-3">
      <div className={`card shadow-sm h-100 ${cor ? `border-${cor}` : ""}`}>
        <div className="card-body p-3 p-md-4">
          <span className="text-muted small">{title}</span>
          <p className={`fs-4 fw-semibold mb-0 ${cor ? `text-${cor}` : ""}`}>{value ?? "—"}</p>
          {detalhe && <small className="text-muted">{detalhe}</small>}
        </div>
      </div>
    </div>
  );
}
