export type SituacaoNota = "sem_itens" | "conferida" | "divergente";

/**
 * Nota fiscal de compra. Campos de demonstração: serão ajustados quando
 * o modelo real de nota for definido.
 */
export type NotaFiscalType = {
  id: number;
  numero: string;
  serie?: string;
  /** 44 dígitos */
  chave_acesso?: string;
  fornecedor: string;
  /** 14 dígitos */
  cnpj_fornecedor?: string;
  /** "YYYY-MM-DD" */
  data_emissao: string;
  valor_total: number;
  observacao?: string;
  /** Soma (quantidade × valor unitário) dos itens já lançados no estoque */
  valor_lancado: number;
  qtd_itens: number;
  situacao: SituacaoNota;
};

/** Item da nota lançado no estoque (vem nos detalhes da nota) */
export type ItemNotaFiscal = {
  id: number;
  compra_id: number;
  peca: { id: number; nome: string; codigo: string; unidade: string };
  quantidade: number;
  valor_unitario?: number;
  subtotal: number;
  os_id?: number;
  /** "YYYY-MM-DD HH:mm" */
  data: string;
  usuario: string;
};

export type NotaFiscalDetalhada = NotaFiscalType & {
  itens: ItemNotaFiscal[];
  cadastrada_por: string;
};

export type DadosNotaFiscal = Omit<NotaFiscalType, "id" | "valor_lancado" | "qtd_itens" | "situacao">;
