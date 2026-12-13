export type TipoMovimentacao = "entrada" | "saida" | "uso_os" | "devolucao_os";

/** Uma linha do histórico de estoque de uma peça */
export type MovimentacaoType = {
  id: number;
  tipo: TipoMovimentacao;
  /** Sempre positiva; o tipo diz se entrou ou saiu */
  quantidade: number;
  /** Preço pago por unidade (compras) */
  valor_unitario?: number;
  observacao?: string;
  /** "YYYY-MM-DD HH:mm" */
  data: string;
  usuario: string;
  os_id?: number;
  compra?: {
    id: number;
    fornecedor?: string;
    nota_fiscal?: { id: number; numero: string; fornecedor: string };
  };
};

/** Dados para registrar uma compra (entrada de uma ou várias peças) */
export type DadosCompra = {
  /** Nota já cadastrada; sem ela, é uma compra sem nota */
  nota_fiscal_id?: number;
  /** Só para compras sem nota */
  fornecedor?: string;
  observacao?: string;
  os_id?: number;
  /** Grava o preço pago como o novo valor de cada peça */
  atualizar_valor: boolean;
  itens: { peca_id: number; quantidade: number; valor_unitario?: number }[];
};
