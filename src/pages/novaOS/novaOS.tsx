import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { pecas } from "../../data/banco";
import "./novaOS.css";
interface NovaOSFormData {
  onibus: string;
  km: string;
  descricao: string;
  pecas: string[];
  data: string;
  autor: string;
  texto: string;
}

export default function NovaOS() {
  const [showPecasSection, setShowPecasSection] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<NovaOSFormData>({
    defaultValues: {
      onibus: "",
      km: "",
      descricao: "",
      pecas: [],
      data: "",
      autor: "",
      texto: "",
    },
  });

  const pecasSelecionadas = watch("pecas");

  const onSubmit = (data: NovaOSFormData) => {
    console.log("Dados da OS:", data);
    // TODO: enviar dados para a API
  };

  return (
    <div className="container-fluid bg-light p-4 h-100">
      <div className="mb-4">
        <h4 className="mb-2">Nova ordem de serviço</h4>
        <p className="text-muted mb-0">
          Preencha os dados para abrir uma nova OS.
        </p>
      </div>

      <form className="form-container" onSubmit={handleSubmit(onSubmit)}>
        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <label htmlFor="onibus" className="form-label">
              Ônibus
            </label>
            <select
              id="onibus"
              className="form-select"
              {...register("onibus", { required: true })}
            >
              <option value="">Selecione um ônibus</option>
              <option value="NRZ9013">NRZ9013</option>
              <option value="NRZ9014">NRZ9014</option>
            </select>
            {errors.onibus && (
              <span className="text-danger small">Campo obrigatório</span>
            )}
          </div>

          <div className="col-md-3">
            <label htmlFor="km" className="form-label">
              KM Registrado
            </label>
            <input
              id="km"
              type="text"
              className="form-control"
              placeholder="0,00"
              {...register("km", { required: true })}
            />
            {errors.km && (
              <span className="text-danger small">Campo obrigatório</span>
            )}
          </div>

          <div className="col-md-6">
            <label htmlFor="descricao" className="form-label">
              Descrição
            </label>
            <input
              id="descricao"
              type="text"
              className="form-control"
              placeholder="Descreva o problema"
              {...register("descricao", { required: true })}
            />
            {errors.descricao && (
              <span className="text-danger small">Campo obrigatório</span>
            )}
          </div>
        </div>

        {/* Peças utilizadas */}
        <div className="pecas-section mb-4">
          <div className="pecas-header">
            <h6 className="mb-0">Peças Utilizadas</h6>
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary"
              onClick={() => setShowPecasSection((prev) => !prev)}
            >
              {showPecasSection ? "Ocultar peças" : "Selecionar peças"}
            </button>
          </div>

          <div
            className={`pecas-select-wrapper ${showPecasSection ? "d-block" : "d-none"}`}
          >
            <label htmlFor="pecas" className="form-label small text-muted">
              Escolha uma ou mais peças
            </label>
            <Controller
              name="pecas"
              control={control}
              render={({ field }) => (
                <select
                  multiple
                  id="pecas"
                  className="form-select pecas-multiselect"
                  value={field.value}
                  onChange={(e) => {
                    const values = Array.from(
                      e.target.selectedOptions,
                      (option) => option.value,
                    );
                    field.onChange([...new Set([...field.value, ...values])]);
                  }}
                >
                  {pecas.map((peca) => (
                    <option key={peca.id} value={peca.id}>
                      {peca.nome}
                    </option>
                  ))}
                </select>
              )}
            />

            <button type="button" className="btn btn-link btn-sm px-0 mt-2">
              + Catalogar nova peça
            </button>
          </div>

          {pecasSelecionadas.length > 0 && (
            <div className="pecas-selecionadas">
              <span className="pecas-selecionadas-label">
                Selecionadas ({pecasSelecionadas.length})
              </span>
              <div className="pecas-chips">
                {pecasSelecionadas.map((pecaId, index) => {
                  const encontrada = pecas.find((p) => p.id === Number(pecaId));
                  return (
                    <span key={pecaId + index} className="peca-chip">
                      {encontrada ? encontrada.nome : "Peça não encontrada"}
                      <button
                        type="button"
                        className="peca-chip-remove"
                        aria-label="Remover peça"
                        onClick={() => {
                          const novaLista = pecasSelecionadas.filter(
                            (id) => id !== pecaId,
                          );
                          setValue("pecas", novaLista);
                        }}
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="observacoes-section">
          <h6 className="mb-3">Observações</h6>

          <div className="row g-3 mb-3">
            <div className="col-md-3">
              <label htmlFor="data" className="form-label small">
                Data
              </label>
              <input
                id="data"
                type="date"
                className="form-control"
                {...register("data")}
              />
            </div>
            <div className="col-md-3">
              <label htmlFor="autor" className="form-label small">
                Autor
              </label>
              <input
                id="autor"
                type="text"
                className="form-control"
                placeholder="Nome do autor"
                {...register("autor")}
              />
            </div>
          </div>

          <div>
            <label htmlFor="texto" className="form-label small">
              Texto
            </label>
            <textarea
              id="texto"
              rows={4}
              className="form-control"
              placeholder="Digite suas observações..."
              {...register("texto")}
            ></textarea>
          </div>
        </div>

        <div className="d-flex gap-2 mt-4">
          <button type="submit" className="btn btn-primary">
            Salvar OS
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => reset()}
          >
            Limpar
          </button>
        </div>
      </form>
    </div>
  );
}
