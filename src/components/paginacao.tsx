import { ChevronLeft, ChevronRight } from "react-bootstrap-icons";

type PaginacaoProps = {
  paginaAtual: number;
  totalPaginas: number;
  onMudar: (pagina: number) => void;
};

function Paginacao({ paginaAtual, totalPaginas, onMudar }: PaginacaoProps) {
  if (totalPaginas <= 1) return null;

  const paginas = Array.from({ length: totalPaginas }, (_, i) => i + 1);

  return (
    <nav
      className="d-flex flex-wrap justify-content-center align-items-center gap-2"
      aria-label="Paginação"
    >
      <button
        type="button"
        className="btn btn-sm btn-outline-primary"
        disabled={paginaAtual === 1}
        onClick={() => onMudar(paginaAtual - 1)}
        aria-label="Página anterior"
      >
        <ChevronLeft />
      </button>
      {paginas.map((num) => (
        <button
          type="button"
          key={num}
          onClick={() => onMudar(num)}
          aria-current={paginaAtual === num ? "page" : undefined}
          className={`btn btn-sm ${
            paginaAtual === num ? "btn-primary" : "btn-outline-primary"
          }`}
        >
          {num}
        </button>
      ))}
      <button
        type="button"
        className="btn btn-sm btn-outline-primary"
        disabled={paginaAtual === totalPaginas}
        onClick={() => onMudar(paginaAtual + 1)}
        aria-label="Próxima página"
      >
        <ChevronRight />
      </button>
    </nav>
  );
}

export default Paginacao;
