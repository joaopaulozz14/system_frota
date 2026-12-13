import { useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { TrashFill } from "react-bootstrap-icons";
import PecaModal from "../../components/pecaModal";
import { useFrota } from "../../data/frotaContext";
import { useAuth } from "../../auth/authContext";
import { formatarData, formatarKm, hoje } from "../../utils/formatadores";
import "./novaOS.css";

interface NovaOSFormData {
  onibus: string;
  km: number;
  descricao: string;
  pecas: { peca_id: number; quantidade: number }[];
  observacao: string;
}

/**
 * Formulário de OS.
 * - /novaOS              → cria (aceita ?onibus=ID para já vir com o ônibus escolhido)
 * - /os/:id/editar       → edita uma OS existente
 */
export default function NovaOS() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { onibus, pecas, ordens, usuarioAtual, criarOS, atualizarOS, notificar } = useFrota();
  const { podeGerenciar } = useAuth();

  const osEditando = id ? ordens.find((o) => o.id === Number(id)) : undefined;
  const editando = !!id;

  const [catalogando, setCatalogando] = useState(false);
  const [pecaParaAdicionar, setPecaParaAdicionar] = useState("");

  const onibusInicial = searchParams.get("onibus") ?? "";
  const kmInicial = onibus.find((b) => String(b.id) === onibusInicial)?.km_atual;

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<NovaOSFormData>({
    defaultValues: osEditando
      ? {
          onibus: String(osEditando.onibus_id),
          km: osEditando.km_registrado,
          descricao: osEditando.descricao,
          pecas: osEditando.pecas.map((p) => ({ ...p })),
          observacao: "",
        }
      : { onibus: onibusInicial, km: kmInicial, descricao: "", pecas: [], observacao: "" },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "pecas" });
  const pecasSelecionadas = useWatch({ control, name: "pecas" });
  const onibusSelecionado = useWatch({ control, name: "onibus" });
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

  const adicionarPeca = (pecaId: number) => {
    if (!pecaId) return;
    if (disponivel(pecaId) <= 0) {
      notificar("Esta peça está sem estoque. Registre uma entrada na Lista de Peças.", "warning");
      return;
    }
    const indice = pecasSelecionadas.findIndex((p) => p.peca_id === pecaId);
    if (indice >= 0) {
      setValue(`pecas.${indice}.quantidade`, pecasSelecionadas[indice].quantidade + 1, {
        shouldValidate: true,
      });
    } else {
      append({ peca_id: pecaId, quantidade: 1 });
    }
    setPecaParaAdicionar("");
  };

  const onSubmit = async (data: NovaOSFormData) => {
    const dados = {
      onibus_id: Number(data.onibus),
      km_registrado: data.km,
      descricao: data.descricao.trim(),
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
      navigate(`/os/${resultado.valor}`);
    }
  };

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
        </div>

        {/* Peças utilizadas */}
        <div className="pecas-section mb-4">
          <div className="pecas-header">
            <h6 className="mb-0">Peças Utilizadas</h6>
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

          <div className="d-flex flex-column flex-sm-row gap-2 mb-3">
            <select
              className="form-select"
              aria-label="Escolha uma peça"
              value={pecaParaAdicionar}
              onChange={(e) => setPecaParaAdicionar(e.target.value)}
            >
              <option value="">Escolha uma peça para adicionar</option>
              {pecasDisponiveis.map((p) => (
                <option key={p.id} value={p.id} disabled={disponivel(p.id) <= 0}>
                  {p.nome} ({p.codigo}) — {disponivel(p.id)} {p.unidade} disponível
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-outline-primary flex-shrink-0"
              disabled={!pecaParaAdicionar}
              onClick={() => adicionarPeca(Number(pecaParaAdicionar))}
            >
              Adicionar
            </button>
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
            <button type="button" className="btn btn-outline-secondary" onClick={() => reset()}>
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
          onSalvo={(pecaId) => setPecaParaAdicionar(String(pecaId))}
        />
      )}
    </div>
  );
}
