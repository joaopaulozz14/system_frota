import type { OrdemServicoType } from "./ordemServicoType";

export type StatusPedido = "pendente" | "recebido" | "cancelado";

/**
 * Peça pedida para uma OS antes de chegar. Não está no catálogo nem no estoque:
 * ao ser recebida, vira uma compra e a peça entra na OS.
 */
export type PedidoPecaType = {
  id: number;
  os_id: number;
  os: { descricao: string; status: OrdemServicoType["status"]; placa?: string };
  /** Texto livre (ainda sem código/fabricante) */
  descricao: string;
  quantidade: number;
  unidade: string;
  fornecedor?: string;
  /** "YYYY-MM-DD" */
  previsao_entrega?: string;
  observacao?: string;
  status: StatusPedido;
  /** "YYYY-MM-DD HH:mm" */
  data_pedido: string;
  pedido_por_id: number;
  pedido_por: string;
  // ---- depois do recebimento ----
  peca?: { id: number; nome: string; codigo: string };
  compra_id?: number;
  recebido_por?: string;
  /** Data do recebimento ou do cancelamento ("YYYY-MM-DD HH:mm") */
  data_conclusao?: string;
};

export type DadosPedido = {
  os_id: number;
  descricao: string;
  quantidade: number;
  unidade: string;
  fornecedor?: string;
  previsao_entrega?: string;
  observacao?: string;
};

/** Peça catalogada no recebimento, com os dados que vieram na entrega */
export type DadosPecaNova = {
  nome: string;
  codigo: string;
  fabricante: string;
  categoria: string;
  descricao?: string;
  unidade: string;
  estoque_minimo: number;
  aplicacoes: string[];
};

export type DadosRecebimento = {
  /** Peça que já está no catálogo... */
  peca_id?: number;
  /** ...ou catalogada agora */
  peca?: DadosPecaNova;
  quantidade: number;
  valor_unitario: number;
  nota_fiscal_id?: number;
  /** Só sem nota */
  fornecedor?: string;
  atualizar_valor: boolean;
};
