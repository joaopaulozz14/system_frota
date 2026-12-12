import type { ReactNode } from "react";

export type ResumoCard = {
  titulo: string;
  valor: number | string;
  /** Classe de cor do Bootstrap: "success", "warning", "danger"... */
  cor?: string;
  fundoIcone: string;
  icone: ReactNode;
  /** Valor do filtro que este card aplica ao ser clicado ("" = todos) */
  filtro?: string;
};

type ResumoCardsProps = {
  cards: ResumoCard[];
  /** Filtro selecionado no momento; o card correspondente fica destacado */
  filtroAtivo?: string;
  onSelecionar?: (filtro: string) => void;
};

/** Linha de cards de resumo: 1 por linha no celular, 2 no tablet, 4 em telas grandes */
function ResumoCards({ cards, filtroAtivo, onSelecionar }: ResumoCardsProps) {
  return (
    <div className="row g-3 mb-4">
      {cards.map((card) => {
        const clicavel = onSelecionar && card.filtro !== undefined;
        const ativo = clicavel && filtroAtivo === card.filtro;
        const conteudo = (
          <div className="card-body d-flex justify-content-between align-items-center gap-2 text-start">
            <div className="min-w-0">
              <h6 className="card-title text-muted text-truncate mb-1">{card.titulo}</h6>
              <h4 className={`fw-bold mb-0 ${card.cor ? `text-${card.cor}` : ""}`}>
                {card.valor}
              </h4>
            </div>
            <div
              className="resumo-icone rounded-circle flex-shrink-0"
              style={{ background: card.fundoIcone }}
            >
              {card.icone}
            </div>
          </div>
        );

        const classes = `card h-100 w-100 shadow-sm ${card.cor ? `border-${card.cor}` : ""} ${
          ativo ? "resumo-card-ativo" : ""
        }`;

        return (
          <div key={card.titulo} className="col-12 col-sm-6 col-xl-3">
            {clicavel ? (
              <button
                type="button"
                className={`${classes} resumo-card-botao p-0`}
                aria-pressed={ativo}
                onClick={() => onSelecionar(card.filtro!)}
              >
                {conteudo}
              </button>
            ) : (
              <div className={classes}>{conteudo}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default ResumoCards;
