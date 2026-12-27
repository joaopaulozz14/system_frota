import type { OnibusType } from "../types/onibusType";
import type { ConfigType } from "../types/configType";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { PecaType } from "../types/pecaType";
import { formatarKm } from "./formatadores";

export type NivelAlerta = "atrasada" | "proxima" | "ok";

function nivel(faltaKm: number, antecedencia: number): NivelAlerta {
  if (faltaKm <= 0) return "atrasada";
  if (faltaKm <= antecedencia) return "proxima";
  return "ok";
}

/** Situação da troca de óleo e da revisão de um ônibus, pelo km atual */
export function situacaoManutencao(bus: OnibusType, config: ConfigType) {
  const kmUltimaTroca = bus.km_ultima_troca_oleo ?? bus.km_atual;
  const proximaTrocaOleo = kmUltimaTroca + config.intervaloTrocaOleoKm;
  const faltaOleo = proximaTrocaOleo - bus.km_atual;

  const proximaRevisao = Number(bus.proxima_revisao) || 0;
  const faltaRevisao = proximaRevisao - bus.km_atual;

  return {
    proximaTrocaOleo,
    faltaOleo,
    nivelOleo: nivel(faltaOleo, config.avisoAntecedenciaKm),
    proximaRevisao,
    faltaRevisao,
    nivelRevisao: proximaRevisao
      ? nivel(faltaRevisao, config.avisoAntecedenciaKm)
      : ("ok" as NivelAlerta),
  };
}

/** "faltam 1.200 km" ou "atrasada em 3.000 km" */
export function textoFalta(faltaKm: number) {
  return faltaKm > 0 ? `faltam ${formatarKm(faltaKm)}` : `atrasada em ${formatarKm(Math.abs(faltaKm))}`;
}

export const corNivel: Record<NivelAlerta, string> = {
  atrasada: "danger",
  proxima: "warning",
  ok: "success",
};

/**
 * Média de km rodados por dia, calculada pelos registros de km das OS do ônibus.
 * Precisa de pelo menos dois registros em datas diferentes.
 */
export function kmMedioPorDia(ordensDoOnibus: OrdemServicoType[]) {
  const registros = [...ordensDoOnibus].sort((a, b) =>
    a.data_abertura.localeCompare(b.data_abertura),
  );
  if (registros.length < 2) return null;

  const primeiro = registros[0];
  const ultimo = registros[registros.length - 1];
  const dias =
    (Date.parse(ultimo.data_abertura) - Date.parse(primeiro.data_abertura)) / 86_400_000;
  if (dias <= 0) return null;

  return Math.max(0, Math.round((ultimo.km_registrado - primeiro.km_registrado) / dias));
}

/** Soma do valor das peças usadas nas OS informadas */
export function custoEmPecas(ordens: OrdemServicoType[], pecas: PecaType[]) {
  return ordens
    .flatMap((os) => os.pecas)
    .reduce((soma, item) => {
      const peca = pecas.find((p) => p.id === item.peca_id);
      return soma + (peca?.valor ?? 0) * item.quantidade;
    }, 0);
}
