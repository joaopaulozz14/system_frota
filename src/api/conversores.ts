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
  compra: { id: number; nota_fiscal: string | null; fornecedor: string | null } | null;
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
          nota_fiscal: m.compra.nota_fiscal ?? undefined,
          fornecedor: m.compra.fornecedor ?? undefined,
        }
      : undefined,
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
