import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button, Spinner, Toast, ToastContainer } from "react-bootstrap";
import { api, mensagemDeErro } from "../api/api";
import {
  configDaApi,
  configParaApi,
  historicoDaApi,
  onibusDaApi,
  onibusParaApi,
  osDaApi,
  pecaDaApi,
  pecaParaApi,
  perfilParaApi,
  statusOSParaApi,
  usuarioDaApi,
  type ApiConfig,
  type ApiOnibus,
  type ApiOS,
  type ApiPeca,
  type ApiUsuario,
  type ApiMovimentacao,
  movimentacaoDaApi,
  type ApiNotaFiscal,
  notaDaApi,
  notaDetalhadaDaApi,
  notaParaApi,
  osParaApi,
  type ApiPedido,
  pedidoDaApi,
} from "../api/conversores";
import { useAuth } from "../auth/authContext";
import { FrotaContext, type Db, type FrotaContextType, type Resultado, type TipoAviso } from "./frotaContext";

/**
 * Dados do sistema, vindos da API (pasta api/).
 * Carrega tudo ao entrar e, depois de cada alteração, busca de novo o que mudou.
 * As telas usam só o useFrota(); a conversão de formatos fica em api/conversores.ts.
 */

type Parte = "onibus" | "pecas" | "ordens" | "usuarios" | "config" | "notas" | "pedidos";
const TODAS: Parte[] = ["onibus", "pecas", "ordens", "usuarios", "config", "notas", "pedidos"];

const DB_VAZIO: Db = {
  onibus: [],
  ordens: [],
  pecas: [],
  notas: [],
  pedidos: [],
  historico: {},
  usuarios: [],
  config: {
    nomeOrganizacao: "Sistema de Frota",
    intervaloTrocaOleoKm: 10000,
    avisoAntecedenciaKm: 2000,
    itensPorPagina: 10,
  },
};

/** Executa uma chamada e transforma erro em { ok: false, motivo } */
async function executar<T>(acao: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, valor: await acao() };
  } catch (erro) {
    return { ok: false, motivo: mensagemDeErro(erro) };
  }
}

type Aviso = { id: number; mensagem: string; tipo: TipoAviso };

export function FrotaProvider({ children }: { children: ReactNode }) {
  const { usuario, ehAdmin } = useAuth();
  const [db, setDb] = useState<Db | null>(null);
  const [erroCarga, setErroCarga] = useState("");
  const [avisos, setAvisos] = useState<Aviso[]>([]);

  /** Busca na API as partes pedidas (não mexe no estado) */
  const buscar = useCallback(
    async (partes: Parte[]) => {
      const quer = (p: Parte) => partes.includes(p);
      const [onibus, pecas, ordens, usuarios, config, notas, pedidos] = await Promise.all([
        quer("onibus") ? api<ApiOnibus[]>("GET", "/onibus") : null,
        quer("pecas") ? api<ApiPeca[]>("GET", "/pecas") : null,
        quer("ordens") ? api<ApiOS[]>("GET", "/ordens") : null,
        quer("usuarios") && ehAdmin ? api<ApiUsuario[]>("GET", "/usuarios") : null,
        quer("config") ? api<ApiConfig>("GET", "/config") : null,
        quer("notas") ? api<ApiNotaFiscal[]>("GET", "/notas-fiscais") : null,
        quer("pedidos") ? api<ApiPedido[]>("GET", "/pedidos") : null,
      ]);
      return { onibus, pecas, ordens, usuarios, config, notas, pedidos };
    },
    [ehAdmin],
  );

  /** Coloca no estado o que veio da API */
  const aplicar = useCallback(
    ({ onibus, pecas, ordens, usuarios, config, notas, pedidos }: Awaited<ReturnType<typeof buscar>>) => {
      setDb((anterior) => {
        const base = anterior ?? DB_VAZIO;
        return {
          ...base,
          ...(onibus && { onibus: onibus.map(onibusDaApi) }),
          ...(pecas && { pecas: pecas.map(pecaDaApi) }),
          ...(ordens && {
            // a lista não traz observações: mantém as que já foram carregadas nos detalhes
            ordens: ordens.map(osDaApi).map((os) => ({
              ...os,
              observacoes: base.ordens.find((o) => o.id === os.id)?.observacoes ?? [],
            })),
          }),
          ...(usuarios && { usuarios: usuarios.map(usuarioDaApi) }),
          ...(config && { config: configDaApi(config) }),
          ...(notas && { notas: notas.map(notaDaApi) }),
          ...(pedidos && { pedidos: pedidos.map(pedidoDaApi) }),
        };
      });
    },
    [],
  );

  const carregar = useCallback(
    async (partes: Parte[]) => aplicar(await buscar(partes)),
    [buscar, aplicar],
  );

  useEffect(() => {
    buscar(TODAS)
      .then(aplicar)
      .catch((erro) => setErroCarga(mensagemDeErro(erro)));
  }, [buscar, aplicar]);

  /** Recarrega sem deixar uma falha de leitura estragar uma ação que já deu certo */
  const atualizar = (partes: Parte[]) => carregar(partes).catch(() => undefined);

  /** Coloca no estado a OS completa devolvida pela API (com observações e histórico) */
  const aplicarDetalheOS = useCallback((resposta: ApiOS) => {
    setDb((anterior) => {
      const base = anterior ?? DB_VAZIO;
      const os = osDaApi(resposta);
      const existe = base.ordens.some((o) => o.id === os.id);
      return {
        ...base,
        ordens: existe ? base.ordens.map((o) => (o.id === os.id ? os : o)) : [os, ...base.ordens],
        historico: { ...base.historico, [os.id]: historicoDaApi(resposta) },
      };
    });
  }, []);

  const carregarDetalhesOS = useCallback(
    (id: number) =>
      executar(async () => {
        aplicarDetalheOS(await api<ApiOS>("GET", `/ordens/${id}`));
      }),
    [aplicarDetalheOS],
  );

  /** Atualiza as peças e o histórico de uma OS depois de mexer nos pedidos dela */
  const recarregarOS = (id: number) =>
    api<ApiOS>("GET", `/ordens/${id}`)
      .then(aplicarDetalheOS)
      .catch(() => undefined);

  const carregarNota = useCallback(
    (id: number) =>
      executar(async () =>
        notaDetalhadaDaApi(await api<ApiNotaFiscal>("GET", `/notas-fiscais/${id}`)),
      ),
    [],
  );

  // estável entre renderizações: as telas usam em useEffect
  const carregarMovimentacoes = useCallback(
    (pecaId: number) =>
      executar(async () =>
        (await api<ApiMovimentacao[]>("GET", `/pecas/${pecaId}/movimentacoes`)).map(movimentacaoDaApi),
      ),
    [],
  );

  const notificar = useCallback(
    (mensagem: string, tipo: TipoAviso = "success") =>
      setAvisos((lista) => [...lista, { id: Date.now() + Math.random(), mensagem, tipo }]),
    [],
  );

  if (!db) {
    return (
      <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center gap-3 p-3 text-center">
        {erroCarga ? (
          <>
            <p className="text-danger mb-0">{erroCarga}</p>
            <Button
              onClick={() => {
                setErroCarga("");
                carregar(TODAS).catch((erro) => setErroCarga(mensagemDeErro(erro)));
              }}
            >
              Tentar de novo
            </Button>
          </>
        ) : (
          <>
            <Spinner animation="border" variant="primary" role="status" />
            <span className="text-muted">Carregando dados...</span>
          </>
        )}
      </div>
    );
  }

  const ctx: FrotaContextType = {
    ...db,
    usuarioAtual: usuario ? usuarioDaApi(usuario) : undefined,
    notificar,
    recarregar: () => carregar(TODAS),
    carregarDetalhesOS,
    carregarMovimentacoes,
    carregarNota,

    // ===== Ordens de serviço =====
    criarOS: (dados, observacao) =>
      executar(async () => {
        const os = await api<ApiOS>("POST", "/ordens", {
          ...osParaApi(dados),
          observacao: observacao || undefined,
        });
        aplicarDetalheOS(os);
        await atualizar(["pecas", "onibus"]);
        return os.id;
      }),

    atualizarOS: (id, dados) =>
      executar(async () => {
        aplicarDetalheOS(await api<ApiOS>("PUT", `/ordens/${id}`, osParaApi(dados)));
        await atualizar(["pecas", "onibus"]);
      }),

    alterarStatusOS: (id, status) =>
      executar(async () => {
        aplicarDetalheOS(
          await api<ApiOS>("PATCH", `/ordens/${id}/status`, { status: statusOSParaApi(status) }),
        );
        // finalizar uma OS com troca de óleo atualiza o veículo
        if (status === "Fechado") await atualizar(["onibus"]);
      }),

    excluirOS: (id) =>
      executar(async () => {
        await api("DELETE", `/ordens/${id}`);
        await atualizar(["ordens", "pecas", "pedidos"]);
      }),

    adicionarObservacao: (osId, texto) =>
      executar(async () => {
        aplicarDetalheOS(await api<ApiOS>("POST", `/ordens/${osId}/observacoes`, { texto }));
      }),

    // ===== Ônibus =====
    salvarOnibus: (dados, id) =>
      executar(async () => {
        const corpo = onibusParaApi(dados);
        const salvo = id
          ? await api<ApiOnibus>("PUT", `/onibus/${id}`, corpo)
          : await api<ApiOnibus>("POST", "/onibus", corpo);
        await atualizar(["onibus"]);
        return salvo.id;
      }),

    excluirOnibus: (id) =>
      executar(async () => {
        await api("DELETE", `/onibus/${id}`);
        await atualizar(["onibus"]);
      }),

    // ===== Peças / estoque =====
    salvarPeca: (dados, id) =>
      executar(async () => {
        const corpo = pecaParaApi(dados);
        const salva = id
          ? await api<ApiPeca>("PUT", `/pecas/${id}`, corpo)
          : await api<ApiPeca>("POST", "/pecas", { ...corpo, quantidade_inicial: dados.quantidade });
        await atualizar(["pecas"]);
        return salva.id;
      }),

    excluirPeca: (id) =>
      executar(async () => {
        await api("DELETE", `/pecas/${id}`);
        await atualizar(["pecas"]);
      }),

    movimentarEstoque: (id, quantidade, observacao) =>
      executar(async () => {
        await api("POST", `/pecas/${id}/movimentacoes`, {
          tipo: quantidade > 0 ? "ENTRADA" : "SAIDA",
          quantidade: Math.abs(quantidade),
          observacao: observacao || undefined,
        });
        await atualizar(["pecas"]);
      }),

    salvarNota: (dados, id) =>
      executar(async () => {
        const corpo = notaParaApi(dados);
        const salva = id
          ? await api<ApiNotaFiscal>("PUT", `/notas-fiscais/${id}`, corpo)
          : await api<ApiNotaFiscal>("POST", "/notas-fiscais", corpo);
        await atualizar(["notas"]);
        return salva.id;
      }),

    excluirNota: (id) =>
      executar(async () => {
        await api("DELETE", `/notas-fiscais/${id}`);
        await atualizar(["notas"]);
      }),

    registrarCompra: (dados) =>
      executar(async () => {
        const compra = await api<{ id: number }>("POST", "/compras", dados);
        await atualizar(["pecas", "notas"]);
        return compra.id;
      }),

    // ===== Pedidos de peça =====
    pedirPeca: (dados) =>
      executar(async () => {
        const pedido = await api<ApiPedido>("POST", "/pedidos", {
          ...dados,
          fornecedor: dados.fornecedor || undefined,
          previsao_entrega: dados.previsao_entrega || undefined,
          observacao: dados.observacao || undefined,
        });
        await atualizar(["pedidos"]);
        await recarregarOS(pedido.os_id);
        return pedido.id;
      }),

    receberPedido: (id, dados) =>
      executar(async () => {
        const pedido = await api<ApiPedido>("POST", `/pedidos/${id}/receber`, dados);
        await atualizar(["pedidos", "pecas", "notas"]);
        await recarregarOS(pedido.os_id);
      }),

    cancelarPedido: (id) =>
      executar(async () => {
        const pedido = await api<ApiPedido>("PATCH", `/pedidos/${id}/cancelar`);
        await atualizar(["pedidos"]);
        await recarregarOS(pedido.os_id);
      }),

    // ===== Usuários =====
    salvarUsuario: (dados, id) =>
      executar(async () => {
        const corpo = {
          nome: dados.nome,
          email: dados.email,
          perfil: perfilParaApi(dados.perfil),
          ativo: dados.ativo,
          ...(dados.senha ? { senha: dados.senha } : {}),
        };
        const salvo = id
          ? await api<ApiUsuario>("PUT", `/usuarios/${id}`, corpo)
          : await api<ApiUsuario>("POST", "/usuarios", corpo);
        await atualizar(["usuarios"]);
        return salvo.id;
      }),

    excluirUsuario: (id) =>
      executar(async () => {
        await api("DELETE", `/usuarios/${id}`);
        await atualizar(["usuarios"]);
      }),

    // ===== Sistema =====
    salvarConfig: (config) =>
      executar(async () => {
        const salva = await api<ApiConfig>("PUT", "/config", configParaApi(config));
        setDb((anterior) => (anterior ? { ...anterior, config: configDaApi(salva) } : anterior));
      }),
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
            delay={a.tipo === "danger" ? 6000 : 3500}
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
