import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { TrashFill } from "react-bootstrap-icons";
import PecaModal from "../../components/pecaModal";
import CompraModal from "../../components/compraModal";
import PedidoModal from "../../components/pedidoModal";
import TabelaPedidos from "../../components/tabelaPedidos";
import type { DadosPedido } from "../../types/pedidoType";
import { useFrota } from "../../data/frotaContext";
import { useAuth } from "../../auth/authContext";
import { formatarData, formatarKm, hoje, tiposManutencao } from "../../utils/formatadores";
import type { TipoManutencao } from "../../types/ordemServicoType";
import "./novaOS.css";

interface NovaOSFormData {
  onibus: string;
  km: number;
  descricao: string;
  tipo_manutencao: TipoManutencao;
  troca_oleo: boolean;
  pecas: { peca_id: number; quantidade: number }[];
  observacao: string;
}

/**
 * Formulário de OS.
 * - /novaOS              → cria. Aceita ?onibus=ID, ?tipo=preventiva|preditiva|corretiva
 *                          e ?oleo=1 (já marca a troca de óleo)
 * - /os/:id/editar       → edita uma OS existente
 */
export default function NovaOS() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { onibus, pecas, ordens, pedidos, usuarioAtual, criarOS, atualizarOS, pedirPeca, notificar } =
    useFrota();
  const { podeGerenciar } = useAuth();

  const osEditando = id ? ordens.find((o) => o.id === Number(id)) : undefined;
  const editando = !!id;

  const [catalogando, setCatalogando] = useState(false);
  // null = fechado; peca vazia = compra sem peça escolhida
  const [comprando, setComprando] = useState<{ pecaId?: number } | null>(null);
  const [pedindo, setPedindo] = useState(false);
  // numa OS nova os pedidos ficam aqui até a OS ser salva
  const [pedidosNovos, setPedidosNovos] = useState<Omit<DadosPedido, "os_id">[]>([]);

  const onibusInicial = searchParams.get("onibus") ?? "";
  const kmInicial = onibus.find((b) => String(b.id) === onibusInicial)?.km_atual;
  const tipoInicial =
    tiposManutencao.find((t) => t.valor === searchParams.get("tipo"))?.valor ?? "corretiva";
  const oleoInicial = searchParams.get("oleo") === "1";

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<NovaOSFormData>({
    defaultValues: osEditando
      ? {
          onibus: String(osEditando.onibus_id),
          km: osEditando.km_registrado,
          descricao: osEditando.descricao,
          tipo_manutencao: osEditando.tipo_manutencao,
          troca_oleo: osEditando.troca_oleo,
          pecas: osEditando.pecas.map((p) => ({ ...p })),
          observacao: "",
        }
      : {
          onibus: onibusInicial,
          km: kmInicial,
          descricao: oleoInicial ? "Troca de óleo" : "",
          tipo_manutencao: tipoInicial,
          troca_oleo: oleoInicial,
          pecas: [],
          observacao: "",
        },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "pecas" });
  const pecasSelecionadas = useWatch({ control, name: "pecas" });
  const onibusSelecionado = useWatch({ control, name: "onibus" });
  const tipoSelecionado = useWatch({ control, name: "tipo_manutencao" });
  const trocaOleo = useWatch({ control, name: "troca_oleo" });
  const kmDigitado = useWatch({ control, name: "km" });
  const busSelecionado = onibus.find((b) => b.id === Number(onibusSelecionado));

  if (editando && !osEditando) {
    return (
      <div className="container-fluid px-3 px-md-4 py-4">
        <p>OS não encontrada.</p>
        <Link to="/os" className="btn btn-secondary">
          Voltar para a lista
        </Link>
      </div>
    );
  }

  if (osEditando?.status === "Fechado") {
    return (
      <div className="container-fluid px-3 px-md-4 py-4">
        <p>Esta OS está fechada. Reabra a OS para poder editá-la.</p>
        <Link to={`/os/${osEditando.id}`} className="btn btn-secondary">
          Voltar para a OS
        </Link>
      </div>
    );
  }

  /** Quanto dessa peça pode ser usado: o estoque + o que esta OS já tinha reservado */
  const disponivel = (pecaId: number) => {
    const estoque = pecas.find((p) => p.id === pecaId)?.quantidade ?? 0;
    const jaNaOS = osEditando?.pecas.find((p) => p.peca_id === pecaId)?.quantidade ?? 0;
    return estoque + jaNaOS;
  };

  /** Coloca a peça na OS, ou soma à quantidade se ela já estiver lá */
  const somarPeca = (pecaId: number, quantidade: number) => {
    const atuais = getValues("pecas");
    const indice = atuais.findIndex((p) => p.peca_id === pecaId);
    if (indice >= 0) {
      setValue(`pecas.${indice}.quantidade`, atuais[indice].quantidade + quantidade, {
        shouldValidate: true,
      });
    } else {
      append({ peca_id: pecaId, quantidade });
    }
  };

  const adicionarPeca = (pecaId: number) => {
    if (!pecaId) return;
    // sem estoque: abre a compra já com a peça; ao salvar, ela entra na OS
    if (disponivel(pecaId) <= 0) {
      setComprando({ pecaId });
      return;
    }
    somarPeca(pecaId, 1);
  };

  const onSubmit = async (data: NovaOSFormData) => {
    const dados = {
      onibus_id: Number(data.onibus),
      km_registrado: data.km,
      descricao: data.descricao.trim(),
      tipo_manutencao: data.tipo_manutencao,
      troca_oleo: data.troca_oleo,
      pecas: data.pecas,
    };

    if (osEditando) {
      const resultado = await atualizarOS(osEditando.id, dados);
      if (!resultado.ok) return notificar(resultado.motivo, "danger");
      notificar(`OS #${osEditando.id} atualizada`);
      navigate(`/os/${osEditando.id}`);
    } else {
      const resultado = await criarOS(dados, data.observacao);
      if (!resultado.ok) return notificar(resultado.motivo, "danger");
      notificar(`OS #${resultado.valor} criada`);

      // os pedidos de peça só podem ser gravados depois que a OS existe
      let falhas = 0;
      for (const pedido of pedidosNovos) {
        const r = await pedirPeca({ ...pedido, os_id: resultado.valor });
        if (!r.ok) falhas++;
      }
      if (falhas > 0) {
        notificar(
          `${falhas} pedido(s) de peça não foram registrados. Peça de novo na página da OS.`,
          "warning",
        );
      }
      navigate(`/os/${resultado.valor}`);
    }
  };

  const pedidosDaOS = osEditando ? pedidos.filter((p) => p.os_id === osEditando.id) : [];

  const pecasDisponiveis = pecas.filter(
    (p) => !pecasSelecionadas.some((s) => s.peca_id === p.id),
  );

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <div className="mb-4">
        <h4 className="mb-2">
          {osEditando ? `Editar OS #${osEditando.id}` : "Nova ordem de serviço"}
        </h4>
        <p className="text-muted mb-0">
          {osEditando
            ? `Aberta em ${formatarData(osEditando.data_abertura)}`
            : "Preencha os dados para abrir uma nova OS."}
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <div className="row g-3 mb-4">
          <div className="col-12 col-sm-6 col-lg-3">
            <label htmlFor="onibus" className="form-label">
              Ônibus
            </label>
            <select
              id="onibus"
              className={`form-select ${errors.onibus ? "is-invalid" : ""}`}
              {...register("onibus", {
                required: true,
                onChange: (e) => {
                  const bus = onibus.find((b) => b.id === Number(e.target.value));
                  if (bus && !editando) setValue("km", bus.km_atual);
                },
              })}
            >
              <option value="">Selecione um ônibus</option>
              {onibus.map((bus) => (
                <option key={bus.id} value={bus.id}>
                  {bus.placa} — {bus.modelo}
                </option>
              ))}
            </select>
            {errors.onibus && <div className="invalid-feedback">Campo obrigatório</div>}
          </div>

          <div className="col-12 col-sm-6 col-lg-3">
            <label htmlFor="km" className="form-label">
              KM Registrado
            </label>
            <input
              id="km"
              type="number"
              min={0}
              className={`form-control ${errors.km ? "is-invalid" : ""}`}
              placeholder="0"
              {...register("km", {
                required: "Campo obrigatório",
                valueAsNumber: true,
                min: { value: 0, message: "KM não pode ser negativo" },
                validate: (km) => {
                  if (Number.isNaN(km)) return "Campo obrigatório";
                  // numa OS nova o KM não pode ser menor que o último registrado do ônibus
                  if (!editando && busSelecionado && km < busSelecionado.km_atual)
                    return `Menor que o KM atual do ônibus (${formatarKm(busSelecionado.km_atual)})`;
                  return true;
                },
              })}
            />
            {errors.km && <div className="invalid-feedback">{errors.km.message}</div>}
          </div>

          <div className="col-12 col-lg-6">
            <label htmlFor="descricao" className="form-label">
              Descrição
            </label>
            <input
              id="descricao"
              type="text"
              className={`form-control ${errors.descricao ? "is-invalid" : ""}`}
              placeholder="Descreva o problema"
              {...register("descricao", {
                required: true,
                validate: (v) => v.trim().length > 0,
              })}
            />
            {errors.descricao && <div className="invalid-feedback">Campo obrigatório</div>}
          </div>

          <div className="col-12 col-md-5 col-lg-3">
            <label htmlFor="tipo_manutencao" className="form-label">
              Tipo de manutenção
            </label>
            <select id="tipo_manutencao" className="form-select" {...register("tipo_manutencao")}>
              {tiposManutencao.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.rotulo}
                </option>
              ))}
            </select>
            <div className="form-text">
              {tiposManutencao.find((t) => t.valor === tipoSelecionado)?.ajuda}
            </div>
          </div>

          <div className="col-12 col-md-7 col-lg-9">
            <span className="form-label d-block">Serviços</span>
            <div className="form-check mt-2">
              <input
                id="troca_oleo"
                type="checkbox"
                className="form-check-input"
                {...register("troca_oleo")}
              />
              <label htmlFor="troca_oleo" className="form-check-label">
                Troca de óleo
              </label>
            </div>
            <div className="form-text">
              {trocaOleo
                ? `Ao finalizar a OS, ${formatarKm(Number.isNaN(kmDigitado) ? undefined : kmDigitado)} passa a ser o km da última troca de óleo do veículo.`
                : "Marque se o óleo for trocado nesta OS: o veículo é atualizado sozinho ao finalizar."}
              {busSelecionado?.km_ultima_troca_oleo != null &&
                ` Última troca registrada: ${formatarKm(busSelecionado.km_ultima_troca_oleo)}.`}
            </div>
          </div>
        </div>

        {/* Peças utilizadas */}
        <div className="pecas-section mb-4">
          <div className="pecas-header">
            <h6 className="mb-0">Peças Utilizadas</h6>
            <div className="d-flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-sm btn-link px-0"
                onClick={() => setComprando({})}
              >
                + Registrar compra
              </button>
              <button
                type="button"
                className="btn btn-sm btn-link px-0"
                title="Peça encomendada que ainda vai chegar"
                onClick={() => setPedindo(true)}
              >
                + Pedir peça
              </button>
              {/* cadastrar peças é para ADMIN e GESTOR */}
              {podeGerenciar && (
                <button
                  type="button"
                  className="btn btn-sm btn-link px-0"
                  onClick={() => setCatalogando(true)}
                >
                  + Catalogar nova peça
                </button>
              )}
            </div>
          </div>

          <div className="mb-3">
            {/* escolher a peça já a coloca na lista; o select volta para o placeholder */}
            <select
              className="form-select"
              aria-label="Escolha uma peça"
              value=""
              onChange={(e) => adicionarPeca(Number(e.target.value))}
            >
              <option value="">Escolha uma peça para adicionar</option>
              {pecasDisponiveis.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} ({p.codigo}) —{" "}
                  {disponivel(p.id) > 0
                    ? `${disponivel(p.id)} ${p.unidade} disponível`
                    : "sem estoque · registrar compra"}
                </option>
              ))}
            </select>
          </div>

          {fields.length === 0 ? (
            <p className="text-muted small mb-0">Nenhuma peça adicionada.</p>
          ) : (
            <div className="pecas-selecionadas">
              <span className="pecas-selecionadas-label">
                Selecionadas ({fields.length})
              </span>
              <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                {fields.map((field, index) => {
                  const peca = pecas.find((p) => p.id === field.peca_id);
                  const max = disponivel(field.peca_id);
                  const erro = errors.pecas?.[index]?.quantidade;
                  return (
                    <li key={field.id} className="peca-item">
                      <div className="min-w-0 flex-grow-1">
                        <div className="fw-semibold text-truncate">
                          {peca?.nome ?? "Peça removida"}
                        </div>
                        <small className="text-muted">
                          {peca?.codigo} · {max} {peca?.unidade} disponível
                        </small>
                      </div>
                      <div className="peca-item-qtd">
                        <input
                          type="number"
                          min={1}
                          max={max}
                          aria-label={`Quantidade de ${peca?.nome ?? "peça"}`}
                          className={`form-control form-control-sm ${erro ? "is-invalid" : ""}`}
                          {...register(`pecas.${index}.quantidade`, {
                            valueAsNumber: true,
                            validate: (q) => {
                              if (!Number.isInteger(q) || q < 1) return "Mínimo 1";
                              return q <= max || `Máximo ${max}`;
                            },
                          })}
                        />
                        {erro && <div className="invalid-feedback">{erro.message}</div>}
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-danger"
                        aria-label={`Remover ${peca?.nome ?? "peça"}`}
                        onClick={() => remove(index)}
                      >
                        <TrashFill />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Pedidos de peça: encomendadas, ainda sem código/fabricante */}
        {(pedidosNovos.length > 0 || pedidosDaOS.length > 0) && (
          <div className="pecas-section mb-4">
            <div className="pecas-header">
              <h6 className="mb-0">Peças pedidas (aguardando entrega)</h6>
            </div>
            {osEditando ? (
              <>
                <TabelaPedidos pedidos={pedidosDaOS} permitirReceber={false} />
                <p className="text-muted small mt-2 mb-0">
                  Para receber uma peça que chegou, use a página da OS ou a tela de Pedidos.
                </p>
              </>
            ) : (
              <>
                <ul className="list-unstyled mb-2 d-flex flex-column gap-2">
                  {pedidosNovos.map((p, index) => (
                    <li key={index} className="peca-item">
                      <div className="min-w-0 flex-grow-1">
                        <div className="fw-semibold text-truncate">{p.descricao}</div>
                        <small className="text-muted">
                          {p.quantidade} {p.unidade}
                          {p.fornecedor && ` · ${p.fornecedor}`}
                          {p.previsao_entrega && ` · previsão ${formatarData(p.previsao_entrega)}`}
                        </small>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-link text-danger"
                        aria-label={`Remover pedido ${p.descricao}`}
                        onClick={() => setPedidosNovos((lista) => lista.filter((_, i) => i !== index))}
                      >
                        <TrashFill />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-muted small mb-0">
                  Os pedidos são registrados quando a OS for salva.
                </p>
              </>
            )}
          </div>
        )}

        {!editando && (
          <div className="observacoes-section">
            <h6 className="mb-1">Observação inicial</h6>
            <p className="text-muted small mb-3">
              Registrada por {usuarioAtual?.nome ?? "Sistema"} em {formatarData(hoje())}. Outras
              observações podem ser adicionadas depois, na página da OS.
            </p>
            <label htmlFor="observacao" className="visually-hidden">
              Observação
            </label>
            <textarea
              id="observacao"
              rows={4}
              className="form-control"
              placeholder="Digite suas observações (opcional)..."
              {...register("observacao")}
            ></textarea>
          </div>
        )}

        <div className="d-flex flex-wrap gap-2 mt-4">
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : editando ? "Salvar alterações" : "Salvar OS"}
          </button>
          {!editando && (
            <button type="button" className="btn btn-outline-secondary" onClick={() => {
                reset();
                setPedidosNovos([]);
              }}
            >
              Limpar
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            Cancelar
          </button>
        </div>
      </form>

      {catalogando && (
        <PecaModal
          onFechar={() => setCatalogando(false)}
          onSalvo={(pecaId, quantidade) => {
            // a peça recém-catalogada já entra na OS (se houver estoque dela)
            if (quantidade > 0) somarPeca(pecaId, 1);
            else
              notificar(
                "Peça catalogada sem estoque. Use “Registrar compra” para colocá-la na OS.",
                "warning",
              );
          }}
        />
      )}

      {pedindo && (
        <PedidoModal
          osId={osEditando?.id}
          onFechar={() => setPedindo(false)}
          onSalvo={(dados) => {
            if (!osEditando) setPedidosNovos((lista) => [...lista, dados]);
          }}
        />
      )}

      {comprando && (
        <CompraModal
          pecaInicial={comprando.pecaId}
          paraOS={osEditando?.id ?? "nova"}
          onFechar={() => setComprando(null)}
          // tudo o que foi comprado já entra na OS, na quantidade comprada
          onSalvo={(itens) => itens.forEach((i) => somarPeca(i.peca_id, i.quantidade))}
        />
      )}
    </div>
  );
}
