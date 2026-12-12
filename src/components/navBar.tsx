import { Offcanvas } from "react-bootstrap";
import {
  House,
  Gear,
  People,
  Truck,
  Paperclip,
  Tools,
} from "react-bootstrap-icons";
import { NavLink } from "react-router-dom";
import { useFrota } from "../data/frotaContext";

type NavBarProps = {
  /** Controla o menu em telas pequenas (aberto pelo botão ☰ da barra superior) */
  show: boolean;
  onClose: () => void;
};

const linksPrincipais = [
  { to: "/", label: "Dashboard", icone: <House />, end: true },
  { to: "/onibus", label: "Veículos", icone: <Truck /> },
  { to: "/os", label: "OS", icone: <Paperclip /> },
  { to: "/pecas", label: "Lista de Peças", icone: <Tools /> },
];

const linksConfiguracoes = [
  { to: "/sistema", label: "Sistema", icone: <Gear /> },
  { to: "/usuarios", label: "Usuários", icone: <People /> },
];

const iniciais = (nome: string) =>
  nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0].toUpperCase())
    .join("");

function ConteudoMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { config, usuarioAtual } = useFrota();

  return (
    <div className="d-flex flex-column h-100 px-3">
      <NavLink
        to="/"
        onClick={onNavigate}
        className="sidebar-brand d-flex align-items-center justify-content-center text-center fw-bold text-secondary border-bottom mb-3"
      >
        {config.nomeOrganizacao}
      </NavLink>

      <nav className="d-flex flex-column gap-1">
        <div className="sidebar-secao text-secondary fw-bold mb-2">
          Menu principal
        </div>
        {linksPrincipais.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            onClick={onNavigate}
            className="sidebar-link"
          >
            {link.icone} {link.label}
          </NavLink>
        ))}
      </nav>

      <nav className="d-flex flex-column gap-1 mt-4">
        <div className="sidebar-secao text-secondary fw-bold mb-2">
          Configurações
        </div>
        {linksConfiguracoes.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={onNavigate}
            className="sidebar-link"
          >
            {link.icone} {link.label}
          </NavLink>
        ))}
      </nav>

      {usuarioAtual && (
        <NavLink
          to="/usuarios"
          onClick={onNavigate}
          className="mt-auto py-3 border-top d-flex align-items-center gap-2"
          title="Gerenciar usuários"
        >
          <div
            className="sidebar-avatar rounded-circle bg-primary text-white fw-bold d-flex align-items-center justify-content-center flex-shrink-0"
            aria-hidden="true"
          >
            {iniciais(usuarioAtual.nome)}
          </div>
          <div className="d-flex flex-column text-secondary min-w-0">
            <span className="fw-bold text-truncate">{usuarioAtual.nome}</span>
            <small>{usuarioAtual.perfil}</small>
          </div>
        </NavLink>
      )}
    </div>
  );
}

const NavBar = ({ show, onClose }: NavBarProps) => {
  return (
    <>
      {/* Telas grandes (≥ 992px): menu fixo à esquerda */}
      <aside className="app-sidebar d-none d-lg-block">
        <ConteudoMenu />
      </aside>

      {/* Telas pequenas: menu escondido, abre deslizando pela esquerda */}
      <Offcanvas
        show={show}
        onHide={onClose}
        placement="start"
        className="app-offcanvas d-lg-none"
      >
        <Offcanvas.Header closeButton className="pb-0">
          <Offcanvas.Title className="visually-hidden">Menu</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body className="p-0">
          <ConteudoMenu onNavigate={onClose} />
        </Offcanvas.Body>
      </Offcanvas>
    </>
  );
};

export default NavBar;
