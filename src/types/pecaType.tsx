type OnibusAplicacaoType = {
  id: number;
  modelo: string;
};

export type StatusPeca = "Em estoque" | "Baixo estoque" | "Esgotado";

export type PecaType = {
  id: number;
  nome: string;
  codigo: string;
  fabricante: string;
  aplicacao?: OnibusAplicacaoType[];
  descricao: string;
  unidade: string;
  onibus_id?: number;
  /** Quantidade disponível em estoque */
  quantidade: number;
  /** Abaixo ou igual a este valor a peça fica como "Baixo estoque" */
  estoque_minimo: number;
  /** Calculado a partir de quantidade e estoque_minimo */
  status: StatusPeca;
  categoria: string;
  valor: number;
};
