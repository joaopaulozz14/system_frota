export type TipoManutencao = "preventiva" | "preditiva" | "corretiva";

type ObservacaoOS = {
  data: string;
  autor: string;
  texto: string;
};

export type OrdemServicoType = {
  id: number;
  onibus_id: number;
  descricao: string;
  status: "Aberto" | "Em andamento" | "Fechado";
  tipo_manutencao: TipoManutencao;
  /** Ao finalizar a OS, registra a troca de óleo no veículo com o km da OS */
  troca_oleo: boolean;
  km_registrado: number;

  data_abertura: string;
  autor_abertura: string;

  data_fechamento: string | null;

  pecas: {
    peca_id: number;
    quantidade: number;
  }[];

  observacoes: ObservacaoOS[];
};
