import { createContext, useContext } from "react";
import type { OnibusType } from "../types/onibusType";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { PecaType } from "../types/pecaType";
import type { HistoricoOS } from "../types/historicoOS";
import type { UsuarioType } from "../types/usuarioType";
import type { ConfigType } from "../types/configType";
import type { DadosCompra, MovimentacaoType } from "../types/movimentacaoType";
import type {
  DadosNotaFiscal,
  NotaFiscalDetalhada,
  NotaFiscalType,
} from "../types/notaFiscalType";
import type { DadosPedido, DadosRecebimento, PedidoPecaType } from "../types/pedidoType";

export type ItemPecaOS = OrdemServicoType["pecas"][number];

export type Db = {
  onibus: OnibusType[];
  ordens: OrdemServicoType[];
  pecas: PecaType[];
  notas: NotaFiscalType[];
  /** Pedidos de peça de todas as OS (mais recentes primeiro) */
  pedidos: PedidoPecaType[];
  /** Histórico por OS; preenchido ao abrir os detalhes da OS */
  historico: Record<number, HistoricoOS[]>;
  /** Só é carregado para ADMIN */
  usuarios: UsuarioType[];
  config: ConfigType;
};

export type DadosOS = {
  onibus_id: number;
  km_registrado: number;
  descricao: string;
  tipo_manutencao: OrdemServicoType["tipo_manutencao"];
  troca_oleo: boolean;
  pecas: ItemPecaOS[];
};

/** foto: data URL = foto nova, null = remover a atual, ausente = manter */
export type DadosOnibus = Omit<OnibusType, "id" | "foto"> & { foto?: string | null };
export type DadosPeca = Omit<PecaType, "id" | "status">;
export type DadosUsuario = Omit<UsuarioType, "id"> & { senha?: string };
export type TipoAviso = "success" | "danger" | "warning" | "info";

/** Resultado de uma ação na API: deu certo (com um valor) ou a mensagem do erro */
export type Resultado<T = void> = { ok: true; valor: T } | { ok: false; motivo: string };

export type FrotaContextType = Db & {
  usuarioAtual: UsuarioType | undefined;

  /** Busca da API os dados mais recentes de tudo */
  recarregar: () => Promise<void>;
  /** Carrega observações e histórico de uma OS */
  carregarDetalhesOS: (id: number) => Promise<Resultado>;

  criarOS: (dados: DadosOS, observacao?: string) => Promise<Resultado<number>>;
  atualizarOS: (id: number, dados: DadosOS) => Promise<Resultado>;
  alterarStatusOS: (id: number, status: OrdemServicoType["status"]) => Promise<Resultado>;
  excluirOS: (id: number) => Promise<Resultado>;
  adicionarObservacao: (osId: number, texto: string) => Promise<Resultado>;

  salvarOnibus: (dados: DadosOnibus, id?: number) => Promise<Resultado<number>>;
  excluirOnibus: (id: number) => Promise<Resultado>;

  salvarPeca: (dados: DadosPeca, id?: number) => Promise<Resultado<number>>;
  excluirPeca: (id: number) => Promise<Resultado>;
  /** Positivo = entrada, negativo = saída */
  movimentarEstoque: (id: number, quantidade: number, observacao?: string) => Promise<Resultado>;
  /** Entrada de uma ou várias peças (uma nota fiscal). Devolve o id da compra. */
  registrarCompra: (dados: DadosCompra) => Promise<Resultado<number>>;
  salvarNota: (dados: DadosNotaFiscal, id?: number) => Promise<Resultado<number>>;
  excluirNota: (id: number) => Promise<Resultado>;
  /** Nota com os itens já lançados no estoque */
  carregarNota: (id: number) => Promise<Resultado<NotaFiscalDetalhada>>;
  /** Histórico de entradas, saídas e usos em OS de uma peça (mais recentes primeiro) */
  carregarMovimentacoes: (pecaId: number) => Promise<Resultado<MovimentacaoType[]>>;

  /** Registra o pedido de uma peça que ainda vai chegar. Devolve o id do pedido. */
  pedirPeca: (dados: DadosPedido) => Promise<Resultado<number>>;
  /** Peça chegou: entra no catálogo (se nova) e no estoque, e vai para a OS. ADMIN/GESTOR. */
  receberPedido: (id: number, dados: DadosRecebimento) => Promise<Resultado>;
  cancelarPedido: (id: number) => Promise<Resultado>;

  salvarUsuario: (dados: DadosUsuario, id?: number) => Promise<Resultado<number>>;
  excluirUsuario: (id: number) => Promise<Resultado>;

  salvarConfig: (config: ConfigType) => Promise<Resultado>;

  notificar: (mensagem: string, tipo?: TipoAviso) => void;
};

export const FrotaContext = createContext<FrotaContextType | null>(null);

/** Acesso aos dados e ações do sistema. Use dentro do <FrotaProvider>. */
export function useFrota() {
  const ctx = useContext(FrotaContext);
  if (!ctx) throw new Error("useFrota precisa estar dentro do <FrotaProvider>");
  return ctx;
}
