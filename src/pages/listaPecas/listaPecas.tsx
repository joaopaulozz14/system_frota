import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Archive,
  Box,
  ExclamationTriangleFill,
  FileEarmarkCheckFill,
  Search,
} from "react-bootstrap-icons";
import { Button, Form, InputGroup } from "react-bootstrap";
import TablePecas from "../../components/tablePecas";
import ResumoCards from "../../components/resumoCards";
import PecaModal from "../../components/pecaModal";
import EstoqueModal from "../../components/estoqueModal";
import CompraModal from "../../components/compraModal";
import HistoricoPecaModal from "../../components/historicoPecaModal";
import ConfirmarModal from "../../components/confirmarModal";
import { useFrota } from "../../data/frotaContext";
import { useAuth } from "../../auth/authContext";
import type { PecaType } from "../../types/pecaType";

function ConteudoListaPecas({ buscaInicial }: { buscaInicial: string }) {
  const { pecas, excluirPeca, notificar } = useFrota();
  const { podeGerenciar } = useAuth();
  const [busca, setBusca] = useState(buscaInicial);
  const [status, setStatus] = useState("");
  const [categoria, setCategoria] = useState("");

  // null = fechado; undefined dentro do objeto = cadastro novo
  const [editando, setEditando] = useState<{ peca?: PecaType } | null>(null);
  const [saida, setSaida] = useState<PecaType | null>(null);
  // null = fechado; peca vazia = compra sem peça escolhida
  const [comprando, setComprando] = useState<{ peca?: PecaType } | null>(null);
  const [historico, setHistorico] = useState<PecaType | null>(null);
  const [excluindo, setExcluindo] = useState<PecaType | null>(null);

  const contarPorStatus = (s: string) => pecas.filter((p) => p.status === s).length;
  const categorias = [...new Set(pecas.map((p) => p.categoria))].sort();

  const termo = busca.trim().toLowerCase();
  const filtradas = pecas.filter(
    (p) =>
      (!status || p.status === status) &&
      (!categoria || p.categoria === categoria) &&
      (!termo ||
        [p.nome, p.codigo, p.fabricante].some((c) => c.toLowerCase().includes(termo))),
  );

  const confirmarExclusao = async () => {
    if (!excluindo) return;
    const resultado = await excluirPeca(excluindo.id);
    if (resultado.ok) notificar("Peça excluída");
    else notificar(resultado.motivo, "danger");
    setExcluindo(null);
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <ResumoCards
        filtroAtivo={status}
        onSelecionar={(f) => setStatus(f === status ? "" : f)}
        cards={[
          {
            titulo: "Total de Peças",
            valor: pecas.length,
            filtro: "",
            fundoIcone: "#DBEAFE",
            icone: <Box size={25} className="text-primary" />,
          },
          {
            titulo: "Em Estoque",
            valor: contarPorStatus("Em estoque"),
            filtro: "Em estoque",
            cor: "success",
            fundoIcone: "#DCFCE7",
            icone: <FileEarmarkCheckFill size={25} className="text-success" />,
          },
          {
            titulo: "Baixo Estoque",
            valor: contarPorStatus("Baixo estoque"),
            filtro: "Baixo estoque",
            cor: "warning",
            fundoIcone: "#FFEDD5",
            icone: <ExclamationTriangleFill size={25} className="text-warning" />,
          },
          {
            titulo: "Esgotado",
            valor: contarPorStatus("Esgotado"),
            filtro: "Esgotado",
            cor: "danger",
            fundoIcone: "#FCDCDC",
            icone: <Archive size={25} className="text-danger" />,
          },
        ]}
      />

      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-1">Lista de Peças</h6>
          <p className="text-muted mb-0">
            Gerencie seus itens de estoque e níveis de inventário
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2 flex-shrink-0">
          <Button variant="success" onClick={() => setComprando({})}>
            Registrar compra
          </Button>
          {podeGerenciar && (
            <Button variant="primary" onClick={() => setEditando({})}>
              + Adicionar Peça
            </Button>
          )}
        </div>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-6">
          <InputGroup>
            <InputGroup.Text>
              <Search />
            </InputGroup.Text>
            <Form.Control
              placeholder="Buscar por nome, código ou fabricante"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar peça"
            />
          </InputGroup>
        </div>
        <div className="col-6 col-md-3">
          <Form.Select
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
            aria-label="Filtrar por categoria"
          >
            <option value="">Todas as categorias</option>
            {categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Form.Select>
        </div>
        <div className="col-6 col-md-3">
          <Form.Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="Em estoque">Em estoque</option>
            <option value="Baixo estoque">Baixo estoque</option>
            <option value="Esgotado">Esgotado</option>
          </Form.Select>
        </div>
      </div>

      <TablePecas
        pecas={filtradas}
        onComprar={(peca) => setComprando({ peca })}
        onHistorico={setHistorico}
        onSaida={setSaida}
        onEditar={(peca) => setEditando({ peca })}
        onExcluir={setExcluindo}
        podeGerenciar={podeGerenciar}
      />

      {editando && <PecaModal peca={editando.peca} onFechar={() => setEditando(null)} />}
      {saida && <EstoqueModal peca={saida} onFechar={() => setSaida(null)} />}
      {comprando && (
        <CompraModal pecaInicial={comprando.peca?.id} onFechar={() => setComprando(null)} />
      )}
      {historico && (
        <HistoricoPecaModal
          // a peça atualizada (quantidade/valor mudam depois de uma compra)
          peca={pecas.find((p) => p.id === historico.id) ?? historico}
          onFechar={() => setHistorico(null)}
          onComprar={() => {
            setComprando({ peca: historico });
            setHistorico(null);
          }}
        />
      )}
      <ConfirmarModal
        show={!!excluindo}
        titulo="Excluir peça"
        mensagem={
          <>
            Tem certeza que deseja excluir <strong>{excluindo?.nome}</strong>?
          </>
        }
        textoConfirmar="Excluir"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}

/**
 * A pesquisa global abre esta página com ?busca=CODIGO.
 * A `key` faz a tela reiniciar com a nova busca mesmo se ela já estiver aberta.
 */
function ListaPecas() {
  const [searchParams] = useSearchParams();
  const busca = searchParams.get("busca") ?? "";
  return <ConteudoListaPecas key={busca} buscaInicial={busca} />;
}

export default ListaPecas;
