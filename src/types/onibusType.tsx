export type OnibusType = {
  id: number;
  /** onibus, trator, marrua, van, caminhao, veiculo_leve, caminhonete */
  tipo: string;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  km_atual: number;
  proxima_revisao: string;
  status: string;
  km_ultima_troca_oleo?: number;
  /** Caminho da foto na API; sem ela, usa-se a foto padrão */
  foto?: string;
};
