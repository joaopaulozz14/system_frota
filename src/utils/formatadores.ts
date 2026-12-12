const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** Data de hoje no formato ISO usado nos dados: "2026-12-12" */
export function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

/** Data e hora atuais no formato dos dados: "2026-12-12 14:05" */
export function agora() {
  const d = new Date();
  return `${hoje()} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

/** Formata um número como moeda brasileira: 1500 -> "R$ 1.500,00" */
export function formatarMoeda(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Formata quilometragem com separador de milhar: 185000 -> "185.000 km" */
export function formatarKm(km?: number | string | null) {
  if (km === undefined || km === null || km === "") return "-";
  const numero = Number(km);
  if (Number.isNaN(numero)) return String(km);
  return `${numero.toLocaleString("pt-BR")} km`;
}

/**
 * Converte datas no formato ISO ("2024-01-10" ou "2024-01-10 09:10")
 * para o padrão brasileiro ("10/01/2024" ou "10/01/2024 09:10").
 * Não usa `new Date()` para evitar o dia mudar por causa do fuso horário.
 */
export function formatarData(data?: string | null) {
  if (!data) return "-";
  const [dia, hora] = data.split(/[ T]/);
  const partes = dia.split("-");
  if (partes.length !== 3) return data;
  const [ano, mes, d] = partes;
  const resultado = `${d}/${mes}/${ano}`;
  return hora ? `${resultado} ${hora.slice(0, 5)}` : resultado;
}

const statusOnibus: Record<string, string> = {
  ativo: "Ativo",
  inativo: "Inativo",
  em_revisao: "Em revisão",
  em_manutencao: "Em manutenção",
};

/** Converte o status do ônibus ("em_revisao") em texto legível ("Em revisão") */
export function formatarStatusOnibus(status?: string) {
  if (!status) return "-";
  return statusOnibus[status] ?? status;
}

/** Classe de cor do Bootstrap para o status de uma OS */
export function corStatusOS(status: string) {
  if (status === "Fechado") return "bg-danger";
  if (status === "Aberto") return "bg-success";
  return "bg-warning text-dark";
}

/** Classe de cor do Bootstrap para o status de estoque de uma peça */
export function corStatusPeca(status: string) {
  if (status === "Esgotado") return "bg-danger";
  if (status === "Em estoque") return "bg-success";
  return "bg-warning text-dark";
}
