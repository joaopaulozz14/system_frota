import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Form, InputGroup } from "react-bootstrap";
import { Search } from "react-bootstrap-icons";
import OnibusModal from "../components/onibusModal";
import { useFrota } from "../data/frotaContext";
import { useAuth } from "../auth/authContext";
import { formatarKm, formatarStatusOnibus } from "../utils/formatadores";
import { corNivel, situacaoManutencao } from "../utils/manutencao";
import { formatarTipoVeiculo, fotoDoVeiculo } from "../utils/veiculos";

const corStatus: Record<string, string> = {
  ativo: "success",
  em_revisao: "info",
  em_manutencao: "warning",
  inativo: "secondary",
};

function Onibus() {
  const { onibus, config } = useFrota();
  const { podeGerenciar } = useAuth();
  const [cadastrando, setCadastrando] = useState(false);
  const [busca, setBusca] = useState("");
  const [status, setStatus] = useState("");

  const termo = busca.trim().toLowerCase();
  const filtrados = onibus.filter(
    (b) =>
      (!status || b.status === status) &&
      (!termo ||
        [b.placa, b.modelo, b.marca].some((c) => c.toLowerCase().includes(termo))),
  );

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-1">Veículos</h6>
          <p className="text-muted mb-0">
            {onibus.length} {onibus.length === 1 ? "veículo cadastrado" : "veículos cadastrados"}
          </p>
        </div>
        {podeGerenciar && (
          <Button className="flex-shrink-0" onClick={() => setCadastrando(true)}>
            + Adicionar veículo
          </Button>
        )}
      </div>

      <div className="row g-2 mb-4">
        <div className="col-12 col-md-8 col-lg-6">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              placeholder="Buscar por placa, marca ou modelo"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar ônibus"
            />
          </InputGroup>
        </div>
        <div className="col-12 col-md-4 col-lg-3">
          <Form.Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="ativo">Ativo</option>
            <option value="em_revisao">Em revisão</option>
            <option value="em_manutencao">Em manutenção</option>
            <option value="inativo">Inativo</option>
          </Form.Select>
        </div>
      </div>

      {filtrados.length === 0 && <p className="text-muted">Nenhum ônibus encontrado.</p>}

      <div className="row g-4">
        {filtrados.map((bus) => {
          const situacao = situacaoManutencao(bus, config);
          const alerta =
            situacao.nivelOleo !== "ok" || situacao.nivelRevisao !== "ok"
              ? situacao.nivelOleo === "atrasada" || situacao.nivelRevisao === "atrasada"
                ? "atrasada"
                : "proxima"
              : null;

          return (
            <div key={bus.id} className="col-12 col-sm-6 col-xl-4">
              <Link
                to={`/onibus/${bus.id}`}
                className="card h-100 shadow-sm text-dark text-decoration-none"
              >
                <img
                  src={fotoDoVeiculo(bus)}
                  alt={`${formatarTipoVeiculo(bus.tipo)} ${bus.placa}`}
                  className="card-img-top object-fit-cover"
                  style={{ height: "200px" }}
                />
                <div className="card-body">
                  <h5 className="card-title mb-3">
                    {formatarTipoVeiculo(bus.tipo)} {bus.placa}
                  </h5>
                  <p className="mb-1">
                    <span className="text-muted">Marca:</span> {bus.marca}
                  </p>
                  <p className="mb-1">
                    <span className="text-muted">Modelo:</span> {bus.modelo}
                  </p>
                  <p className="mb-0">
                    <span className="text-muted">KM atual:</span> {formatarKm(bus.km_atual)}
                  </p>
                </div>
                <div className="card-footer bg-white d-flex flex-wrap gap-2 align-items-center">
                  <span className={`badge bg-${corStatus[bus.status] ?? "secondary"}`}>
                    {formatarStatusOnibus(bus.status)}
                  </span>
                  {alerta && (
                    <span
                      className={`badge bg-${corNivel[alerta]} ${alerta === "proxima" ? "text-dark" : ""}`}
                    >
                      {alerta === "atrasada" ? "Preventiva atrasada" : "Preventiva próxima"}
                    </span>
                  )}
                </div>
              </Link>
            </div>
          );
        })}
      </div>

      {cadastrando && <OnibusModal onFechar={() => setCadastrando(false)} />}
    </div>
  );
}

export default Onibus;
