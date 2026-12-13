export type ConfigType = {
  /** Nome exibido no topo do menu lateral */
  nomeOrganizacao: string;
  /** A cada quantos km o óleo deve ser trocado */
  intervaloTrocaOleoKm: number;
  /** Quantos km antes da revisão/troca de óleo o sistema começa a avisar */
  avisoAntecedenciaKm: number;
  /** Linhas por página nas tabelas */
  itensPorPagina: number;
};
