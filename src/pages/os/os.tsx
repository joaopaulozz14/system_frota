import { useState } from "react";
import {
  Archive,
  Box,
  ExclamationTriangleFill,
  FileEarmarkCheckFill,
  Search,
} from "react-bootstrap-icons";
import { Button, Form, InputGroup } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import TableOS from "../../components/tableOS";
import ResumoCards from "../../components/resumoCards";
import { useFrota } from "../../data/frotaContext";
import { tiposManutencao } from "../../utils/formatadores";

function OS() {
  const navigate = useNavigate();
  const { ordens, onibus } = useFrota();
  const [status, setStatus] = useState("");
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");

  const contarPorStatus = (s: string) => ordens.filter((os) => os.status === s).length;

  const termo = busca.trim().toLowerCase();
  const filtradas = ordens
    .filter((os) => !status || os.status === status)
    .filter((os) => !tipo || os.tipo_manutencao === tipo)
    .filter((os) => {
      if (!termo) return true;
      const placa = onibus.find((b) => b.id === os.onibus_id)?.placa ?? "";
      return (
        String(os.id) === termo.replace("#", "") ||
        os.descricao.toLowerCase().includes(termo) ||
        placa.toLowerCase().includes(termo)
      );
    })
    // mais recentes primeiro
    .sort((a, b) => b.data_abertura.localeCompare(a.data_abertura) || b.id - a.id);

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <ResumoCards
        filtroAtivo={status}
        onSelecionar={(f) => setStatus(f === status ? "" : f)}
        cards={[
          {
            titulo: "Total de OS",
            valor: ordens.length,
            filtro: "",
            fundoIcone: "#DBEAFE",
            icone: <Box size={25} className="text-primary" />,
          },
          {
            titulo: "Abertas",
            valor: contarPorStatus("Aberto"),
            filtro: "Aberto",
            cor: "success",
            fundoIcone: "#DCFCE7",
            icone: <FileEarmarkCheckFill size={25} className="text-success" />,
          },
          {
            titulo: "Em execução",
            valor: contarPorStatus("Em andamento"),
            filtro: "Em andamento",
            cor: "warning",
            fundoIcone: "#FFEDD5",
            icone: <ExclamationTriangleFill size={25} className="text-warning" />,
          },
          {
            titulo: "Fechadas",
            valor: contarPorStatus("Fechado"),
            filtro: "Fechado",
            cor: "danger",
            fundoIcone: "#FCDCDC",
            icone: <Archive size={25} className="text-danger" />,
          },
        ]}
      />

      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-1">Lista de OS</h6>
          <p className="text-muted mb-0">Gerencie suas ordens de serviço</p>
        </div>
        <Button
          variant="primary"
          className="flex-shrink-0"
          onClick={() => navigate("/novaOS")}
        >
          + Nova OS
        </Button>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-12 col-lg-6">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              placeholder="Buscar por nº, descrição ou placa"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar OS"
            />
          </InputGroup>
        </div>
        <div className="col-6 col-lg-3">
          <Form.Select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            aria-label="Filtrar por tipo de manutenção"
          >
            <option value="">Todos os tipos</option>
            {tiposManutencao.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-6 col-lg-3">
          <Form.Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="Aberto">Aberto</option>
            <option value="Em andamento">Em andamento</option>
            <option value="Fechado">Fechado</option>
          </Form.Select>
        </div>
      </div>

      <TableOS ordens={filtradas} />
    </div>
  );
}

export default OS;
