/**
 * Conversão entre o formato da API e o formato que as telas usam.
 * A API usa valores em MAIÚSCULAS (ATIVO, EM_ANDAMENTO, MECANICO) e datas ISO completas;
 * as telas usam textos ("Em andamento", "Mecânico") e datas "AAAA-MM-DD".
 */
import type { OnibusType } from "../types/onibusType";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { PecaType, StatusPeca } from "../types/pecaType";
import type { HistoricoOS } from "../types/historicoOS";
import type { PerfilUsuario, UsuarioType } from "../types/usuarioType";
import type { ConfigType } from "../types/configType";
import type { MovimentacaoType, TipoMovimentacao } from "../types/movimentacaoType";
import type {
  DadosNotaFiscal,
  NotaFiscalDetalhada,
  NotaFiscalType,
  SituacaoNota,
} from "../types/notaFiscalType";
import type { TipoManutencao } from "../types/ordemServicoType";
import type { PedidoPecaType, StatusPedido } from "../types/pedidoType";

// ===================== Tipos da API =====================

export type ApiPerfil = "ADMIN" | "GESTOR" | "MECANICO";

export type ApiUsuario = {
  id: number;
  nome: string;
  email: string;
  perfil: ApiPerfil;
  ativo: boolean;
};

export type ApiOnibus = {
  id: number;
  tipo: "ONIBUS" | "TRATOR" | "MARRUA" | "VAN" | "CAMINHAO" | "VEICULO_LEVE" | "CAMINHONETE";
  foto: string | null;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  km_atual: number;
  proxima_revisao: number | null;
  km_ultima_troca_oleo: number | null;
  status: "ATIVO" | "EM_REVISAO" | "EM_MANUTENCAO" | "INATIVO";
};

export type ApiPeca = {
  id: number;
  nome: string;
  codigo: string;
  fabricante: string;
  categoria: string;
  descricao: string | null;
  unidade: string;
  valor: number;
  quantidade: number;
  estoque_minimo: number;
  status: "EM_ESTOQUE" | "BAIXO_ESTOQUE" | "ESGOTADO";
  aplicacoes?: string[];
};

type ApiStatusOS = "ABERTO" | "EM_ANDAMENTO" | "FECHADO";

export type ApiOS = {
  id: number;
  onibus_id: number;
  descricao: string;
  status: ApiStatusOS;
  tipo_manutencao: "PREVENTIVA" | "PREDITIVA" | "CORRETIVA";
  troca_oleo: boolean;
  km_registrado: number;
  data_abertura: string;
  data_fechamento: string | null;
  autor_abertura?: { id: number; nome: string };
  pecas: { peca_id: number; quantidade: number }[];
  /** Só vêm nos detalhes (GET /ordens/:id) */
  observacoes?: { texto: string; data: string; usuario: { nome: string } }[];
  historico?: { acao: string; data: string; usuario: { nome: string } }[];
};

export type ApiConfig = {
  nome_organizacao: string;
  intervalo_troca_oleo_km: number;
  aviso_antecedencia_km: number;
  itens_por_pagina: number;
};

// ===================== Datas =====================

const doisDigitos = (n: number) => String(n).padStart(2, "0");

/** ISO da API → "AAAA-MM-DD" no horário local */
function dataLocal(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

/** ISO da API → "AAAA-MM-DD HH:mm" no horário local */
function dataHoraLocal(iso: string) {
  const d = new Date(iso);
  return `${dataLocal(iso)} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

// ===================== Usuários =====================

const perfis: Record<ApiPerfil, PerfilUsuario> = {
  ADMIN: "Admin",
  GESTOR: "Gestor",
  MECANICO: "Mecânico",
};

export function usuarioDaApi(u: ApiUsuario): UsuarioType {
  return { id: u.id, nome: u.nome, email: u.email, perfil: perfis[u.perfil], ativo: u.ativo };
}

export function perfilParaApi(perfil: PerfilUsuario): ApiPerfil {
  return (Object.keys(perfis) as ApiPerfil[]).find((k) => perfis[k] === perfil) ?? "MECANICO";
}

// ===================== Ônibus =====================

export function onibusDaApi(b: ApiOnibus): OnibusType {
  return {
    id: b.id,
    tipo: b.tipo.toLowerCase(),
    foto: b.foto ?? undefined,
    placa: b.placa,
    modelo: b.modelo,
    marca: b.marca,
    ano: b.ano,
    km_atual: b.km_atual,
    proxima_revisao: b.proxima_revisao === null ? "" : String(b.proxima_revisao),
    km_ultima_troca_oleo: b.km_ultima_troca_oleo ?? undefined,
    status: b.status.toLowerCase(),
  };
}

/** foto: data URL = foto nova, null = remover, ausente = manter a atual */
export function onibusParaApi(b: Omit<OnibusType, "id" | "foto"> & { foto?: string | null }) {
  return {
    tipo: b.tipo.toUpperCase(),
    ...(b.foto !== undefined ? { foto: b.foto } : {}),
    placa: b.placa,
    modelo: b.modelo,
    marca: b.marca,
    ano: b.ano,
    km_atual: b.km_atual,
    proxima_revisao: b.proxima_revisao === "" ? null : Number(b.proxima_revisao),
    km_ultima_troca_oleo: b.km_ultima_troca_oleo ?? null,
    status: b.status.toUpperCase(),
  };
}

// ===================== Peças =====================

const statusPeca: Record<ApiPeca["status"], StatusPeca> = {
  EM_ESTOQUE: "Em estoque",
  BAIXO_ESTOQUE: "Baixo estoque",
  ESGOTADO: "Esgotado",
};

export function pecaDaApi(p: ApiPeca): PecaType {
  return {
    id: p.id,
    nome: p.nome,
    codigo: p.codigo,
    fabricante: p.fabricante,
    categoria: p.categoria,
    descricao: p.descricao ?? "",
    unidade: p.unidade,
    valor: p.valor,
    quantidade: p.quantidade,
    estoque_minimo: p.estoque_minimo,
    status: statusPeca[p.status],
    aplicacao: (p.aplicacoes ?? []).map((modelo, i) => ({ id: i + 1, modelo })),
  };
}

/** O cadastro da peça; a quantidade só é enviada na criação (depois, só por movimentação) */
export function pecaParaApi(p: Omit<PecaType, "id" | "status">) {
  return {
    nome: p.nome,
    codigo: p.codigo,
    fabricante: p.fabricante,
    categoria: p.categoria,
    descricao: p.descricao || null,
    unidade: p.unidade,
    valor: p.valor,
    estoque_minimo: p.estoque_minimo,
    aplicacoes: (p.aplicacao ?? []).map((a) => a.modelo),
  };
}

// ===================== Ordens de serviço =====================

const statusOS: Record<ApiStatusOS, OrdemServicoType["status"]> = {
  ABERTO: "Aberto",
  EM_ANDAMENTO: "Em andamento",
  FECHADO: "Fechado",
};

export function statusOSParaApi(status: OrdemServicoType["status"]): ApiStatusOS {
  return (Object.keys(statusOS) as ApiStatusOS[]).find((k) => statusOS[k] === status) ?? "ABERTO";
}

export function osDaApi(os: ApiOS): OrdemServicoType {
  return {
    id: os.id,
    onibus_id: os.onibus_id,
    descricao: os.descricao,
    status: statusOS[os.status],
    tipo_manutencao: os.tipo_manutencao.toLowerCase() as TipoManutencao,
    troca_oleo: os.troca_oleo,
    km_registrado: os.km_registrado,
    data_abertura: dataLocal(os.data_abertura),
    data_fechamento: os.data_fechamento ? dataLocal(os.data_fechamento) : null,
    autor_abertura: os.autor_abertura?.nome ?? "",
    pecas: os.pecas.map((p) => ({ peca_id: p.peca_id, quantidade: p.quantidade })),
    observacoes: (os.observacoes ?? []).map((o) => ({
      texto: o.texto,
      data: dataHoraLocal(o.data),
      autor: o.usuario.nome,
    })),
  };
}

export function osParaApi<T extends { tipo_manutencao: TipoManutencao }>(dados: T) {
  return { ...dados, tipo_manutencao: dados.tipo_manutencao.toUpperCase() };
}

export function historicoDaApi(os: ApiOS): HistoricoOS[] {
  return (os.historico ?? []).map((h) => ({
    acao: h.acao,
    data: dataHoraLocal(h.data),
    autor: h.usuario.nome,
  }));
}

// ===================== Estoque =====================

export type ApiMovimentacao = {
  id: number;
  tipo: "ENTRADA" | "SAIDA" | "USO_OS" | "DEVOLUCAO_OS";
  quantidade: number;
  /** Decimal: o Prisma envia como texto */
  valor_unitario: string | number | null;
  observacao: string | null;
  data: string;
  os_id: number | null;
  usuario: { id: number; nome: string };
  compra: {
    id: number;
    fornecedor: string | null;
    nota_fiscal: { id: number; numero: string; fornecedor: string } | null;
  } | null;
};

export function movimentacaoDaApi(m: ApiMovimentacao): MovimentacaoType {
  return {
    id: m.id,
    tipo: m.tipo.toLowerCase() as TipoMovimentacao,
    quantidade: m.quantidade,
    valor_unitario: m.valor_unitario === null ? undefined : Number(m.valor_unitario),
    observacao: m.observacao ?? undefined,
    data: dataHoraLocal(m.data),
    usuario: m.usuario.nome,
    os_id: m.os_id ?? undefined,
    compra: m.compra
      ? {
          id: m.compra.id,
          fornecedor: m.compra.fornecedor ?? undefined,
          nota_fiscal: m.compra.nota_fiscal ?? undefined,
        }
      : undefined,
  };
}

// ===================== Notas fiscais =====================

export type ApiNotaFiscal = {
  id: number;
  numero: string;
  serie: string | null;
  chave_acesso: string | null;
  fornecedor: string;
  cnpj_fornecedor: string | null;
  data_emissao: string;
  valor_total: number;
  observacao: string | null;
  valor_lancado: number;
  qtd_itens: number;
  situacao: "SEM_ITENS" | "CONFERIDA" | "DIVERGENTE";
  /** Só nos detalhes */
  usuario?: { nome: string };
  compras?: {
    id: number;
    data: string;
    os_id: number | null;
    usuario: { nome: string };
    itens: {
      id: number;
      quantidade: number;
      valor_unitario: number | null;
      subtotal: number;
      peca: { id: number; nome: string; codigo: string; unidade: string };
    }[];
  }[];
};

export function notaDaApi(n: ApiNotaFiscal): NotaFiscalType {
  return {
    id: n.id,
    numero: n.numero,
    serie: n.serie ?? undefined,
    chave_acesso: n.chave_acesso ?? undefined,
    fornecedor: n.fornecedor,
    cnpj_fornecedor: n.cnpj_fornecedor ?? undefined,
    data_emissao: n.data_emissao.slice(0, 10),
    valor_total: n.valor_total,
    observacao: n.observacao ?? undefined,
    valor_lancado: n.valor_lancado,
    qtd_itens: n.qtd_itens,
    situacao: n.situacao.toLowerCase() as SituacaoNota,
  };
}

export function notaDetalhadaDaApi(n: ApiNotaFiscal): NotaFiscalDetalhada {
  return {
    ...notaDaApi(n),
    cadastrada_por: n.usuario?.nome ?? "",
    itens: (n.compras ?? []).flatMap((c) =>
      c.itens.map((i) => ({
        id: i.id,
        compra_id: c.id,
        peca: i.peca,
        quantidade: i.quantidade,
        valor_unitario: i.valor_unitario ?? undefined,
        subtotal: i.subtotal,
        os_id: c.os_id ?? undefined,
        data: dataHoraLocal(c.data),
        usuario: c.usuario.nome,
      })),
    ),
  };
}

export function notaParaApi(n: DadosNotaFiscal) {
  return {
    numero: n.numero,
    serie: n.serie || undefined,
    chave_acesso: n.chave_acesso || undefined,
    fornecedor: n.fornecedor,
    cnpj_fornecedor: n.cnpj_fornecedor || undefined,
    data_emissao: n.data_emissao,
    valor_total: n.valor_total,
    observacao: n.observacao || undefined,
  };
}

// ===================== Pedidos de peça =====================

export type ApiPedido = {
  id: number;
  os_id: number;
  descricao: string;
  quantidade: number;
  unidade: string;
  fornecedor: string | null;
  previsao_entrega: string | null;
  observacao: string | null;
  status: "PENDENTE" | "RECEBIDO" | "CANCELADO";
  data_pedido: string;
  usuario_id: number;
  compra_id: number | null;
  data_conclusao: string | null;
  usuario: { id: number; nome: string };
  recebido_por: { id: number; nome: string } | null;
  peca: { id: number; nome: string; codigo: string } | null;
  os: { id: number; descricao: string; status: ApiStatusOS; onibus: { placa: string } };
};

export function pedidoDaApi(p: ApiPedido): PedidoPecaType {
  return {
    id: p.id,
    os_id: p.os_id,
    os: { descricao: p.os.descricao, status: statusOS[p.os.status], placa: p.os.onibus.placa },
    descricao: p.descricao,
    quantidade: p.quantidade,
    unidade: p.unidade,
    fornecedor: p.fornecedor ?? undefined,
    previsao_entrega: p.previsao_entrega ?? undefined,
    observacao: p.observacao ?? undefined,
    status: p.status.toLowerCase() as StatusPedido,
    data_pedido: dataHoraLocal(p.data_pedido),
    pedido_por_id: p.usuario_id,
    pedido_por: p.usuario.nome,
    peca: p.peca ?? undefined,
    compra_id: p.compra_id ?? undefined,
    recebido_por: p.recebido_por?.nome,
    data_conclusao: p.data_conclusao ? dataHoraLocal(p.data_conclusao) : undefined,
  };
}

// ===================== Configurações =====================

export function configDaApi(c: ApiConfig): ConfigType {
  return {
    nomeOrganizacao: c.nome_organizacao,
    intervaloTrocaOleoKm: c.intervalo_troca_oleo_km,
    avisoAntecedenciaKm: c.aviso_antecedencia_km,
    itensPorPagina: c.itens_por_pagina,
  };
}

export function configParaApi(c: ConfigType): ApiConfig {
  return {
    nome_organizacao: c.nomeOrganizacao,
    intervalo_troca_oleo_km: c.intervaloTrocaOleoKm,
    aviso_antecedencia_km: c.avisoAntecedenciaKm,
    itens_por_pagina: c.itensPorPagina,
  };
}
