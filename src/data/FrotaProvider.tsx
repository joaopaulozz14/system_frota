import { useEffect, useState, type ReactNode } from "react";
import { Toast, ToastContainer } from "react-bootstrap";
import * as exemplo from "./banco";
import {
  FrotaContext,
  proximoId,
  statusDaPeca,
  type Db,
  type DadosOS,
  type FrotaContextType,
  type ItemPecaOS,
  type TipoAviso,
} from "./frotaContext";
import type { OrdemServicoType } from "../types/ordemServicoType";
import type { OnibusType } from "../types/onibusType";
import type { PecaType } from "../types/pecaType";
import { agora, hoje } from "../utils/formatadores";

/**
 * Enquanto não existe backend, os dados ficam salvos no navegador (localStorage).
 * Na primeira visita eles começam com os dados de exemplo de banco.ts.
 * Para ligar numa API, basta trocar o carregamento e cada ação deste arquivo
 * por chamadas HTTP: as telas só conhecem o useFrota().
 */
const CHAVE_STORAGE = "sistema_frota_db_v1";

function dadosDeExemplo(): Db {
  const ordens = structuredClone(exemplo.ordensDeServico).map((os) => ({
    ...os,
    status: os.status as OrdemServicoType["status"],
    autor_abertura: exemplo.historicoOS[os.id]?.[0]?.autor ?? "",
  }));

  return {
    onibus: structuredClone(exemplo.onibus) as OnibusType[],
    ordens,
    pecas: structuredClone(exemplo.pecas),
    historico: structuredClone(exemplo.historicoOS),
    usuarios: [
      { id: 1, nome: "Juliana Albuquerque", email: "juliana@corumba.ms.gov.br", perfil: "Admin", ativo: true },
      { id: 2, nome: "Carlos", email: "carlos@corumba.ms.gov.br", perfil: "Mecânico", ativo: true },
      { id: 3, nome: "Marcos", email: "marcos@corumba.ms.gov.br", perfil: "Mecânico", ativo: true },
      { id: 4, nome: "João", email: "joao@corumba.ms.gov.br", perfil: "Gestor", ativo: true },
    ],
    config: {
      nomeOrganizacao: "Prefeitura de Corumbá",
      usuarioAtualId: 1,
      intervaloTrocaOleoKm: 10000,
      avisoAntecedenciaKm: 2000,
      itensPorPagina: 10,
    },
  };
}

function carregarDados(): Db {
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE);
    if (salvo) {
      const dados = JSON.parse(salvo) as Partial<Db>;
      const padrao = dadosDeExemplo();
      return { ...padrao, ...dados, config: { ...padrao.config, ...dados.config } };
    }
  } catch {
    // dados corrompidos: volta para o exemplo
  }
  return dadosDeExemplo();
}

/** Quanto o estoque de cada peça muda: devolve o que estava na OS (antes) e retira o que ficou (depois) */
function diferencaEstoque(antes: ItemPecaOS[], depois: ItemPecaOS[]) {
  const diferenca = new Map<number, number>();
  antes.forEach((i) => diferenca.set(i.peca_id, (diferenca.get(i.peca_id) ?? 0) + i.quantidade));
  depois.forEach((i) => diferenca.set(i.peca_id, (diferenca.get(i.peca_id) ?? 0) - i.quantidade));
  return diferenca;
}

function aplicarEstoque(pecas: PecaType[], antes: ItemPecaOS[], depois: ItemPecaOS[]) {
  const diferenca = diferencaEstoque(antes, depois);
  return pecas.map((p) => {
    const delta = diferenca.get(p.id);
    if (!delta) return p;
    const quantidade = Math.max(0, p.quantidade + delta);
    return { ...p, quantidade, status: statusDaPeca(quantidade, p.estoque_minimo) };
  });
}

/** Nomes das peças que ficariam com estoque negativo com essa mudança na OS */
function faltaDeEstoque(pecas: PecaType[], antes: ItemPecaOS[], depois: ItemPecaOS[]) {
  const diferenca = diferencaEstoque(antes, depois);
  return pecas
    .filter((p) => p.quantidade + (diferenca.get(p.id) ?? 0) < 0)
    .map((p) => p.nome);
}

function atualizarKmOnibus(onibus: OnibusType[], id: number, km: number) {
  return onibus.map((b) => (b.id === id && km > b.km_atual ? { ...b, km_atual: km } : b));
}

type Aviso = { id: number; mensagem: string; tipo: TipoAviso };

export function FrotaProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Db>(carregarDados);
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  useEffect(() => {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(db));
  }, [db]);

  const usuarioAtual = db.usuarios.find((u) => u.id === db.config.usuarioAtualId);
  const autor = usuarioAtual?.nome ?? "Sistema";

  const registrar = (historico: Db["historico"], osId: number, acao: string) => ({
    ...historico,
    [osId]: [...(historico[osId] ?? []), { data: agora(), autor, acao }],
  });

  const notificar = (mensagem: string, tipo: TipoAviso = "success") =>
    setAvisos((lista) => [...lista, { id: Date.now() + Math.random(), mensagem, tipo }]);

  const ctx: FrotaContextType = {
    ...db,
    usuarioAtual,
    notificar,

    // ===== Ordens de serviço =====
    criarOS: (dados: DadosOS, observacao?: string) => {
      const faltando = faltaDeEstoque(db.pecas, [], dados.pecas);
      if (faltando.length)
        return { ok: false, motivo: `Estoque insuficiente: ${faltando.join(", ")}` };

      const id = proximoId(db.ordens);
      setDb((d) => {
        const nova: OrdemServicoType = {
          id,
          ...dados,
          status: "Aberto",
          data_abertura: hoje(),
          data_fechamento: null,
          autor_abertura: autor,
          observacoes: observacao?.trim()
            ? [{ data: agora(), autor, texto: observacao.trim() }]
            : [],
        };
        let historico = registrar(d.historico, id, "OS criada");
        if (dados.pecas.length) historico = registrar(historico, id, "Peças adicionadas na OS");
        return {
          ...d,
          ordens: [...d.ordens, nova],
          pecas: aplicarEstoque(d.pecas, [], dados.pecas),
          onibus: atualizarKmOnibus(d.onibus, dados.onibus_id, dados.km_registrado),
          historico,
        };
      });
      return { ok: true, id };
    },

    atualizarOS: (id, dados) => {
      const atual = db.ordens.find((o) => o.id === id);
      if (!atual) return { ok: false, motivo: "OS não encontrada" };
      const faltando = faltaDeEstoque(db.pecas, atual.pecas, dados.pecas);
      if (faltando.length)
        return { ok: false, motivo: `Estoque insuficiente: ${faltando.join(", ")}` };

      setDb((d) => ({
        ...d,
        ordens: d.ordens.map((o) => (o.id === id ? { ...o, ...dados } : o)),
        pecas: aplicarEstoque(d.pecas, atual.pecas, dados.pecas),
        onibus: atualizarKmOnibus(d.onibus, dados.onibus_id, dados.km_registrado),
        historico: registrar(d.historico, id, "OS editada"),
      }));
      return { ok: true };
    },

    alterarStatusOS: (id, status) => {
      const acao =
        status === "Fechado"
          ? "OS finalizada"
          : status === "Em andamento"
            ? "Execução iniciada"
            : "OS reaberta";
      setDb((d) => ({
        ...d,
        ordens: d.ordens.map((o) =>
          o.id === id
            ? { ...o, status, data_fechamento: status === "Fechado" ? hoje() : null }
            : o,
        ),
        historico: registrar(d.historico, id, acao),
      }));
    },

    excluirOS: (id) => {
      setDb((d) => {
        const os = d.ordens.find((o) => o.id === id);
        const historico = { ...d.historico };
        delete historico[id];
        return {
          ...d,
          ordens: d.ordens.filter((o) => o.id !== id),
          // as peças da OS voltam para o estoque
          pecas: os ? aplicarEstoque(d.pecas, os.pecas, []) : d.pecas,
          historico,
        };
      });
    },

    adicionarObservacao: (osId, texto) => {
      setDb((d) => ({
        ...d,
        ordens: d.ordens.map((o) =>
          o.id === osId
            ? { ...o, observacoes: [...o.observacoes, { data: agora(), autor, texto }] }
            : o,
        ),
        historico: registrar(d.historico, osId, "Observação adicionada"),
      }));
    },

    // ===== Ônibus =====
    salvarOnibus: (dados, id) => {
      const novoId = id ?? proximoId(db.onibus);
      setDb((d) => ({
        ...d,
        onibus: id
          ? d.onibus.map((b) => (b.id === id ? { ...dados, id } : b))
          : [...d.onibus, { ...dados, id: novoId }],
      }));
      return novoId;
    },

    excluirOnibus: (id) => {
      const qtdOS = db.ordens.filter((o) => o.onibus_id === id).length;
      if (qtdOS)
        return { ok: false, motivo: `Este ônibus tem ${qtdOS} OS registrada(s) e não pode ser excluído.` };
      setDb((d) => ({ ...d, onibus: d.onibus.filter((b) => b.id !== id) }));
      return { ok: true };
    },

    registrarTrocaOleo: (id) => {
      setDb((d) => ({
        ...d,
        onibus: d.onibus.map((b) => (b.id === id ? { ...b, km_ultima_troca_oleo: b.km_atual } : b)),
      }));
    },

    // ===== Peças / estoque =====
    salvarPeca: (dados, id) => {
      const novoId = id ?? proximoId(db.pecas);
      const peca: PecaType = {
        ...dados,
        id: novoId,
        status: statusDaPeca(dados.quantidade, dados.estoque_minimo),
      };
      setDb((d) => ({
        ...d,
        pecas: id ? d.pecas.map((p) => (p.id === id ? peca : p)) : [...d.pecas, peca],
      }));
      return novoId;
    },

    excluirPeca: (id) => {
      const emUso = db.ordens.filter((o) => o.pecas.some((p) => p.peca_id === id));
      if (emUso.length)
        return {
          ok: false,
          motivo: `Esta peça é usada na(s) OS ${emUso.map((o) => `#${o.id}`).join(", ")} e não pode ser excluída.`,
        };
      setDb((d) => ({ ...d, pecas: d.pecas.filter((p) => p.id !== id) }));
      return { ok: true };
    },

    movimentarEstoque: (id, quantidade) => {
      const peca = db.pecas.find((p) => p.id === id);
      if (!peca) return { ok: false, motivo: "Peça não encontrada" };
      if (peca.quantidade + quantidade < 0)
        return { ok: false, motivo: `Só há ${peca.quantidade} ${peca.unidade} em estoque.` };
      setDb((d) => ({
        ...d,
        pecas: d.pecas.map((p) => {
          if (p.id !== id) return p;
          const nova = p.quantidade + quantidade;
          return { ...p, quantidade: nova, status: statusDaPeca(nova, p.estoque_minimo) };
        }),
      }));
      return { ok: true };
    },

    // ===== Usuários =====
    salvarUsuario: (dados, id) => {
      const novoId = id ?? proximoId(db.usuarios);
      setDb((d) => ({
        ...d,
        usuarios: id
          ? d.usuarios.map((u) => (u.id === id ? { ...dados, id } : u))
          : [...d.usuarios, { ...dados, id: novoId }],
      }));
      return novoId;
    },

    excluirUsuario: (id) => {
      if (id === db.config.usuarioAtualId)
        return { ok: false, motivo: "Você não pode excluir o usuário que está usando o sistema." };
      setDb((d) => ({ ...d, usuarios: d.usuarios.filter((u) => u.id !== id) }));
      return { ok: true };
    },

    // ===== Sistema =====
    salvarConfig: (config) => setDb((d) => ({ ...d, config })),
    restaurarDadosExemplo: () => setDb(dadosDeExemplo()),
  };

  return (
    <FrotaContext.Provider value={ctx}>
      {children}

      <ToastContainer position="bottom-end" className="p-3 position-fixed" style={{ zIndex: 1100 }}>
        {avisos.map((a) => (
          <Toast
            key={a.id}
            bg={a.tipo}
            autohide
            delay={3500}
            onClose={() => setAvisos((lista) => lista.filter((x) => x.id !== a.id))}
          >
            <Toast.Body className={a.tipo === "warning" ? "text-dark" : "text-white"}>
              {a.mensagem}
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </FrotaContext.Provider>
  );
}
