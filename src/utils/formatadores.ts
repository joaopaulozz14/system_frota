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

/** Tipos de manutenção da OS, com o texto de ajuda e a cor do selo */
export const tiposManutencao = [
  {
    valor: "preventiva",
    rotulo: "Preventiva",
    cor: "success",
    ajuda: "Feita no prazo para evitar falhas: troca de óleo, revisão, filtros.",
  },
  {
    valor: "preditiva",
    rotulo: "Preditiva",
    cor: "info",
    ajuda: "Feita porque uma inspeção ou medição indicou desgaste.",
  },
  {
    valor: "corretiva",
    rotulo: "Corretiva",
    cor: "warning",
    ajuda: "Conserto de algo que quebrou ou apresentou defeito.",
  },
] as const;

export function formatarTipoManutencao(tipo?: string) {
  return tiposManutencao.find((t) => t.valor === tipo)?.rotulo ?? "-";
}

export function corTipoManutencao(tipo?: string) {
  const cor = tiposManutencao.find((t) => t.valor === tipo)?.cor ?? "secondary";
  // amarelo e azul-claro precisam de texto escuro para ter contraste
  return cor === "warning" || cor === "info" ? `bg-${cor} text-dark` : `bg-${cor}`;
}

/** "12345678000190" → "12.345.678/0001-90" */
export function formatarCnpj(cnpj?: string) {
  if (!cnpj) return "-";
  const d = cnpj.replace(/\D/g, "");
  return d.length === 14
    ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
    : cnpj;
}

/** Chave de acesso em blocos de 4 dígitos, como na DANFE */
export function formatarChaveAcesso(chave?: string) {
  return chave ? chave.replace(/(\d{4})(?=\d)/g, "$1 ") : "-";
}

/** Situação da nota fiscal: compara o valor da nota com o que já foi lançado no estoque */
export const situacoesNota = {
  sem_itens: { rotulo: "Sem itens lançados", classe: "bg-secondary" },
  divergente: { rotulo: "Valores diferentes", classe: "bg-warning text-dark" },
  conferida: { rotulo: "Conferida", classe: "bg-success" },
} as const;
