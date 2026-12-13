import { useEffect, useState } from "react";
import { List, Search } from "react-bootstrap-icons";
import { Button } from "react-bootstrap";
import { useLocation } from "react-router-dom";
import PesquisaModal from "./pesquisaModal";

type DashboardProps = {
  onAbrirMenu: () => void;
};

function tituloDaPagina(caminho: string) {
  if (caminho === "/") return "Dashboard";
  if (caminho === "/onibus") return "Veículos";
  if (caminho.startsWith("/onibus/")) return "Detalhes do veículo";
  if (caminho === "/os") return "Ordens de serviço";
  if (caminho.endsWith("/editar")) return "Editar OS";
  if (caminho.startsWith("/os/")) return "Detalhes da OS";
  if (caminho === "/novaOS") return "Nova OS";
  if (caminho === "/pecas") return "Lista de peças";
  if (caminho === "/notas-fiscais") return "Notas fiscais";
  if (caminho.startsWith("/notas-fiscais/")) return "Detalhes da nota fiscal";
  if (caminho === "/usuarios") return "Usuários";
  if (caminho === "/sistema") return "Sistema";
  return "";
}

/** Barra superior fixa: botão do menu (só em telas pequenas), título e pesquisa */
function Dashboard({ onAbrirMenu }: DashboardProps) {
  const { pathname } = useLocation();
  const [pesquisaAberta, setPesquisaAberta] = useState(false);

  // Atalho Ctrl+K (ou Cmd+K) abre a pesquisa
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPesquisaAberta(true);
      }
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  return (
    <header className="app-topbar d-flex align-items-center gap-2 px-3 px-md-4 bg-white border-bottom">
      <Button
        variant="outline-secondary"
        className="d-lg-none d-flex align-items-center p-2"
        onClick={onAbrirMenu}
        aria-label="Abrir menu"
      >
        <List size={22} />
      </Button>

      <span className="fw-semibold text-truncate me-auto">
        {tituloDaPagina(pathname)}
      </span>

      <Button
        variant="outline-secondary"
        className="d-flex align-items-center gap-2 bg-white text-secondary"
        aria-label="Pesquisar"
        onClick={() => setPesquisaAberta(true)}
      >
        <Search size={15} />
        <span className="d-none d-sm-inline pe-md-4">Pesquisar</span>
        <kbd className="d-none d-md-inline small bg-light text-secondary border">Ctrl K</kbd>
      </Button>

      <PesquisaModal show={pesquisaAberta} onFechar={() => setPesquisaAberta(false)} />
    </header>
  );
}

export default Dashboard;
