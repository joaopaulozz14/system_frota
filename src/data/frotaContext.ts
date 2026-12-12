import { createContext, useContext } from "react";
import type { OnibusType } from "../types/onibusType";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { PecaType, StatusPeca } from "../types/pecaType";
import type { HistoricoOS } from "../types/historicoOS";
import type { UsuarioType } from "../types/usuarioType";
import type { ConfigType } from "../types/configType";

export type ItemPecaOS = OrdemServicoType["pecas"][number];

export type Db = {
  onibus: OnibusType[];
  ordens: OrdemServicoType[];
  pecas: PecaType[];
  historico: Record<number, HistoricoOS[]>;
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
export type DadosUsuario = Omit<UsuarioType, "id">;
export type TipoAviso = "success" | "danger" | "warning" | "info";

/** Resultado de uma ação que pode ser recusada (ex.: excluir algo em uso) */
export type Resultado = { ok: true } | { ok: false; motivo: string };

export type FrotaContextType = Db & {
  usuarioAtual: UsuarioType | undefined;

  criarOS: (
    dados: DadosOS,
    observacao?: string,
  ) => { ok: true; id: number } | { ok: false; motivo: string };
  atualizarOS: (id: number, dados: DadosOS) => Resultado;
  alterarStatusOS: (id: number, status: OrdemServicoType["status"]) => void;
  excluirOS: (id: number) => void;
  adicionarObservacao: (osId: number, texto: string) => void;

  salvarOnibus: (dados: DadosOnibus, id?: number) => number;
  excluirOnibus: (id: number) => Resultado;
  registrarTrocaOleo: (id: number) => void;

  salvarPeca: (dados: DadosPeca, id?: number) => number;
  excluirPeca: (id: number) => Resultado;
  movimentarEstoque: (id: number, quantidade: number) => Resultado;

  salvarUsuario: (dados: DadosUsuario, id?: number) => number;
  excluirUsuario: (id: number) => Resultado;

  salvarConfig: (config: ConfigType) => void;
  restaurarDadosExemplo: () => void;

  notificar: (mensagem: string, tipo?: TipoAviso) => void;
};

export const FrotaContext = createContext<FrotaContextType | null>(null);

/** Acesso aos dados e ações do sistema. Use dentro do <FrotaProvider>. */
export function useFrota() {
  const ctx = useContext(FrotaContext);
  if (!ctx) throw new Error("useFrota precisa estar dentro do <FrotaProvider>");
  return ctx;
}

export function statusDaPeca(quantidade: number, minimo: number): StatusPeca {
  if (quantidade <= 0) return "Esgotado";
  if (quantidade <= minimo) return "Baixo estoque";
  return "Em estoque";
}

export function proximoId(lista: { id: number }[]) {
  return lista.reduce((maior, item) => Math.max(maior, item.id), 0) + 1;
}
