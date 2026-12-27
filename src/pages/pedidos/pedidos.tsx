import { useState } from "react";
import { Form, InputGroup } from "react-bootstrap";
import {
  CheckCircleFill,
  ClockHistory,
  ExclamationTriangleFill,
  XCircleFill,
  Search,
} from "react-bootstrap-icons";
import ResumoCards from "../../components/resumoCards";
import Paginacao from "../../components/paginacao";
import TabelaPedidos from "../../components/tabelaPedidos";
import { useFrota } from "../../data/frotaContext";
import { hoje } from "../../utils/formatadores";
import { usePaginacao } from "../../utils/usePaginacao";

/** Todos os pedidos de peça, de todas as OS: para quem compra acompanhar o que falta chegar */
function Pedidos() {
  const { pedidos, config } = useFrota();
  // começa mostrando só o que ainda não chegou
  const [status, setStatus] = useState("pendente");
  const [busca, setBusca] = useState("");

  const termo = busca.trim().toLowerCase();
  const filtrados = pedidos
    .filter((p) =>
      status === "atrasado"
        ? p.status === "pendente" && !!p.previsao_entrega && p.previsao_entrega < hoje()
        : !status || p.status === status,
    )
    .filter(
      (p) =>
        !termo ||
        String(p.os_id) === termo.replace("#", "") ||
        p.descricao.toLowerCase().includes(termo) ||
        (p.fornecedor ?? "").toLowerCase().includes(termo) ||
        (p.os.placa ?? "").toLowerCase().includes(termo),
    );
  const { itens, paginaAtual, totalPaginas, setPagina } = usePaginacao(
    filtrados,
    config.itensPorPagina,
  );

  const contar = (s: string) => pedidos.filter((p) => p.status === s).length;
  const atrasados = pedidos.filter(
    (p) => p.status === "pendente" && !!p.previsao_entrega && p.previsao_entrega < hoje(),
  ).length;

  const filtrar = (f: string) => {
    setStatus(f === status ? "" : f);
    setPagina(1);
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <ResumoCards
        filtroAtivo={status}
        onSelecionar={filtrar}
        cards={[
          {
            titulo: "Aguardando entrega",
            valor: contar("pendente"),
            filtro: "pendente",
            cor: "warning",
            fundoIcone: "#FFEDD5",
            icone: <ClockHistory size={25} className="text-warning" />,
          },
          {
            titulo: "Atrasados",
            valor: atrasados,
            filtro: "atrasado",
            cor: "danger",
            fundoIcone: "#FCDCDC",
            icone: <ExclamationTriangleFill size={25} className="text-danger" />,
          },
          {
            titulo: "Recebidos",
            valor: contar("recebido"),
            filtro: "recebido",
            cor: "success",
            fundoIcone: "#DCFCE7",
            icone: <CheckCircleFill size={25} className="text-success" />,
          },
          {
            titulo: "Cancelados",
            valor: contar("cancelado"),
            filtro: "cancelado",
            fundoIcone: "#E5E7EB",
            icone: <XCircleFill size={25} className="text-secondary" />,
          },
        ]}
      />

      <div className="mb-3">
        <h6 className="fw-bold mb-1">Pedidos de peças</h6>
        <p className="text-muted mb-0">
          Peças encomendadas para as OS. Ao chegar, receba o pedido: a peça entra no estoque e vai
          para a OS. Para pedir uma peça, abra a OS.
        </p>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-6">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              placeholder="Buscar por peça, fornecedor, nº da OS ou placa"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPagina(1);
              }}
              aria-label="Buscar pedido"
            />
          </InputGroup>
        </div>
        <div className="col-12 col-md-3">
          <Form.Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPagina(1);
            }}
            aria-label="Filtrar por situação"
          >
            <option value="">Todas as situações</option>
            <option value="pendente">Aguardando entrega</option>
            <option value="atrasado">Atrasados</option>
            <option value="recebido">Recebidos</option>
            <option value="cancelado">Cancelados</option>
          </Form.Select>
        </div>
      </div>

      <div className="bg-white p-3 rounded shadow-sm">
        <div className="mb-3">
          <TabelaPedidos
            pedidos={itens}
            mostrarOS
            vazio={pedidos.length === 0 ? "Nenhum pedido de peça ainda." : "Nenhum pedido encontrado."}
          />
        </div>
        <Paginacao paginaAtual={paginaAtual} totalPaginas={totalPaginas} onMudar={setPagina} />
      </div>
    </div>
  );
}

export default Pedidos;
