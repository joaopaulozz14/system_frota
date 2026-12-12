import { createContext, useContext } from "react";
import type { OnibusType } from "../types/onibusType";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { PecaType } from "../types/pecaType";
import type { HistoricoOS } from "../types/historicoOS";
import type { UsuarioType } from "../types/usuarioType";
import type { ConfigType } from "../types/configType";

export type ItemPecaOS = OrdemServicoType["pecas"][number];

export type Db = {
  onibus: OnibusType[];
  ordens: OrdemServicoType[];
  pecas: PecaType[];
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
  pecas: ItemPecaOS[];
};

export type DadosOnibus = Omit<OnibusType, "id">;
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
  registrarTrocaOleo: (id: number) => Promise<Resultado>;

  salvarPeca: (dados: DadosPeca, id?: number) => Promise<Resultado<number>>;
  excluirPeca: (id: number) => Promise<Resultado>;
  /** Positivo = entrada, negativo = saída */
  movimentarEstoque: (id: number, quantidade: number, observacao?: string) => Promise<Resultado>;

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
