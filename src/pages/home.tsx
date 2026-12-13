import { Link } from "react-router-dom";
import {
  BoxSeam,
  ClipboardCheck,
  ExclamationTriangleFill,
  Truck,
} from "react-bootstrap-icons";
import ResumoCards from "../components/resumoCards";
import { useFrota } from "../data/frotaContext";
import { corStatusOS, corStatusPeca, formatarData, formatarKm } from "../utils/formatadores";
import { corNivel, situacaoManutencao, textoFalta } from "../utils/manutencao";

/** Visão geral da frota: números principais, alertas e OS recentes */
function Home() {
  const { onibus, ordens, pecas, config } = useFrota();

  const ativos = onibus.filter((b) => b.status === "ativo").length;
  const osAbertas = ordens.filter((o) => o.status !== "Fechado");
  const estoqueCritico = pecas
    .filter((p) => p.status !== "Em estoque")
    .sort((a, b) => a.quantidade - b.quantidade);

  // Um alerta por item (óleo / revisão) que esteja atrasado ou próximo
  const alertas = onibus
    .filter((b) => b.status !== "inativo")
    .flatMap((bus) => {
      const s = situacaoManutencao(bus, config);
      const lista = [];
      if (s.nivelOleo !== "ok")
        lista.push({ bus, item: "Troca de óleo", nivel: s.nivelOleo, falta: s.faltaOleo });
      if (s.nivelRevisao !== "ok")
        lista.push({ bus, item: "Revisão", nivel: s.nivelRevisao, falta: s.faltaRevisao });
      return lista;
    })
    .sort((a, b) => a.falta - b.falta);

  const onibusAtrasados = new Set(
    alertas.filter((a) => a.nivel === "atrasada").map((a) => a.bus.id),
  ).size;

  const recentes = [...ordens]
    .sort((a, b) => b.data_abertura.localeCompare(a.data_abertura) || b.id - a.id)
    .slice(0, 5);

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-4">
        <div>
          <h4 className="mb-1">Visão geral da frota</h4>
          <p className="text-muted mb-0">{config.nomeOrganizacao}</p>
        </div>
        <Link to="/novaOS" className="btn btn-primary flex-shrink-0">
          + Nova OS
        </Link>
      </div>

      <ResumoCards
        cards={[
          {
            titulo: "Veículos ativos",
            valor: `${ativos} de ${onibus.length}`,
            fundoIcone: "#DBEAFE",
            icone: <Truck size={25} className="text-primary" />,
          },
          {
            titulo: "OS em aberto",
            valor: osAbertas.length,
            cor: "success",
            fundoIcone: "#DCFCE7",
            icone: <ClipboardCheck size={25} className="text-success" />,
          },
          {
            titulo: "Manutenção atrasada",
            valor: onibusAtrasados,
            cor: "danger",
            fundoIcone: "#FCDCDC",
            icone: <ExclamationTriangleFill size={25} className="text-danger" />,
          },
          {
            titulo: "Estoque crítico",
            valor: estoqueCritico.length,
            cor: "warning",
            fundoIcone: "#FFEDD5",
            icone: <BoxSeam size={25} className="text-warning" />,
          },
        ]}
      />

      <div className="row g-4 mb-4">
        <div className="col-12 col-lg-6">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h6 mb-3">Alertas de manutenção</h2>
              {alertas.length === 0 ? (
                <p className="text-muted mb-0">Nenhuma manutenção próxima. 🎉</p>
              ) : (
                <ul className="list-group list-group-flush dashboard-lista">
                  {alertas.map((a) => (
                    <li
                      key={`${a.bus.id}-${a.item}`}
                      className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2"
                    >
                      <div className="min-w-0">
                        <Link to={`/onibus/${a.bus.id}`} className="fw-semibold">
                          {a.bus.placa}
                        </Link>{" "}
                        <span className="text-muted">— {a.item}</span>
                      </div>
                      <span
                        className={`badge bg-${corNivel[a.nivel]} ${a.nivel === "proxima" ? "text-dark" : ""} text-wrap`}
                      >
                        {textoFalta(a.falta)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-6">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h2 className="h6 mb-0">Estoque crítico</h2>
                <Link to="/pecas" className="small">
                  Ver peças
                </Link>
              </div>
              {estoqueCritico.length === 0 ? (
                <p className="text-muted mb-0">Todas as peças com estoque normal.</p>
              ) : (
                <ul className="list-group list-group-flush dashboard-lista">
                  {estoqueCritico.map((p) => (
                    <li
                      key={p.id}
                      className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2"
                    >
                      <Link
                        to={`/pecas?busca=${encodeURIComponent(p.codigo)}`}
                        className="text-truncate"
                      >
                        {p.nome}
                      </Link>
                      <span className={`badge ${corStatusPeca(p.status)} flex-shrink-0`}>
                        {p.quantidade} {p.unidade}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h6 mb-0">OS recentes</h2>
            <Link to="/os" className="small">
              Ver todas
            </Link>
          </div>
          <div className="table-responsive">
            <table className="table table-sm table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>OS</th>
                  <th>Ônibus</th>
                  <th>Descrição</th>
                  <th>Status</th>
                  <th>KM</th>
                  <th>Abertura</th>
                </tr>
              </thead>
              <tbody>
                {recentes.map((os) => (
                  <tr key={os.id}>
                    <td>
                      <Link to={`/os/${os.id}`}>#{os.id}</Link>
                    </td>
                    <td className="text-nowrap">
                      {onibus.find((b) => b.id === os.onibus_id)?.placa ?? "-"}
                    </td>
                    <td className="text-ellipsis" title={os.descricao}>
                      {os.descricao}
                    </td>
                    <td>
                      <span className={`badge ${corStatusOS(os.status)}`}>{os.status}</span>
                    </td>
                    <td className="text-nowrap">{formatarKm(os.km_registrado)}</td>
                    <td>{formatarData(os.data_abertura)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;
