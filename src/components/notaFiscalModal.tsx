import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import type { NotaFiscalType } from "../types/notaFiscalType";
import { formatarCnpj, hoje } from "../utils/formatadores";

type NotaFiscalModalProps = {
  /** Nota a editar; sem ela, cadastra uma nova */
  nota?: NotaFiscalType;
  onFechar: () => void;
  onSalvo?: (id: number) => void;
};

type FormNota = {
  numero: string;
  serie: string;
  chave_acesso: string;
  fornecedor: string;
  cnpj_fornecedor: string;
  data_emissao: string;
  valor_total: number;
  observacao: string;
};

const digitos = (v: string) => v.replace(/\D/g, "");

/** Cadastro/edição de nota fiscal. Renderize só quando for abrir. */
function NotaFiscalModal({ nota, onFechar, onSalvo }: NotaFiscalModalProps) {
  const { notas, salvarNota, notificar } = useFrota();
  const fornecedores = [...new Set(notas.map((n) => n.fornecedor))].sort();

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormNota>({
    defaultValues: nota
      ? {
          ...nota,
          serie: nota.serie ?? "",
          chave_acesso: nota.chave_acesso ?? "",
          cnpj_fornecedor: nota.cnpj_fornecedor ? formatarCnpj(nota.cnpj_fornecedor) : "",
          observacao: nota.observacao ?? "",
        }
      : { data_emissao: hoje(), serie: "", chave_acesso: "", cnpj_fornecedor: "", observacao: "" },
  });

  /** Ao escolher um fornecedor que já tem nota, preenche o CNPJ dele */
  const completarCnpj = (fornecedor: string) => {
    if (getValues("cnpj_fornecedor")) return;
    const anterior = notas.find((n) => n.fornecedor === fornecedor && n.cnpj_fornecedor);
    if (anterior) setValue("cnpj_fornecedor", formatarCnpj(anterior.cnpj_fornecedor));
  };

  const onSubmit = async (dados: FormNota) => {
    const resultado = await salvarNota(
      {
        ...dados,
        numero: digitos(dados.numero),
        serie: dados.serie.trim() || undefined,
        chave_acesso: digitos(dados.chave_acesso) || undefined,
        fornecedor: dados.fornecedor.trim(),
        cnpj_fornecedor: digitos(dados.cnpj_fornecedor) || undefined,
        observacao: dados.observacao.trim() || undefined,
      },
      nota?.id,
    );
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar(nota ? "Nota fiscal atualizada" : "Nota fiscal cadastrada");
    onSalvo?.(resultado.valor);
    onFechar();
  };

  return (
    <Modal show onHide={onFechar} centered size="lg">
      <Form noValidate onSubmit={handleSubmit(onSubmit)}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">{nota ? "Editar nota fiscal" : "Nova nota fiscal"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="alert alert-info py-2 small">
            Versão de demonstração: os campos da nota ainda serão ajustados.
          </div>
          <div className="row g-3">
            <Form.Group className="col-6 col-md-3" controlId="nf-numero">
              <Form.Label>Número</Form.Label>
              <Form.Control
                inputMode="numeric"
                isInvalid={!!errors.numero}
                {...register("numero", {
                  required: "Informe o número",
                  validate: (v) => (digitos(v).length > 0 && digitos(v).length <= 20) || "Número inválido",
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.numero?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-6 col-md-2" controlId="nf-serie">
              <Form.Label>Série</Form.Label>
              <Form.Control maxLength={5} {...register("serie")} />
            </Form.Group>

            <Form.Group className="col-6 col-md-3" controlId="nf-emissao">
              <Form.Label>Data de emissão</Form.Label>
              <Form.Control
                type="date"
                max={hoje()}
                isInvalid={!!errors.data_emissao}
                {...register("data_emissao", {
                  required: "Informe a data",
                  validate: (d) => d <= hoje() || "A data está no futuro",
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.data_emissao?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-6 col-md-4" controlId="nf-valor">
              <Form.Label>Valor total (R$)</Form.Label>
              <Form.Control
                type="number"
                step="0.01"
                min={0}
                isInvalid={!!errors.valor_total}
                {...register("valor_total", {
                  required: "Informe o valor",
                  valueAsNumber: true,
                  validate: (v) => (!Number.isNaN(v) && v >= 0) || "Valor inválido",
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.valor_total?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-md-7" controlId="nf-fornecedor">
              <Form.Label>Fornecedor</Form.Label>
              <Form.Control
                list="nf-fornecedores"
                isInvalid={!!errors.fornecedor}
                {...register("fornecedor", {
                  required: "Informe o fornecedor",
                  onBlur: (e) => completarCnpj(e.target.value),
                })}
              />
              <datalist id="nf-fornecedores">
                {fornecedores.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
              <Form.Control.Feedback type="invalid">{errors.fornecedor?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-md-5" controlId="nf-cnpj">
              <Form.Label>
                CNPJ do fornecedor <span className="text-muted small">(opcional)</span>
              </Form.Label>
              <Form.Control
                inputMode="numeric"
                placeholder="00.000.000/0000-00"
                isInvalid={!!errors.cnpj_fornecedor}
                {...register("cnpj_fornecedor", {
                  validate: (v) => !v || digitos(v).length === 14 || "CNPJ deve ter 14 dígitos",
                  onBlur: (e) => {
                    if (digitos(e.target.value).length === 14)
                      setValue("cnpj_fornecedor", formatarCnpj(e.target.value));
                  },
                })}
              />
              <Form.Control.Feedback type="invalid">
                {errors.cnpj_fornecedor?.message}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12" controlId="nf-chave">
              <Form.Label>
                Chave de acesso <span className="text-muted small">(opcional, 44 dígitos)</span>
              </Form.Label>
              <Form.Control
                inputMode="numeric"
                className="font-monospace"
                isInvalid={!!errors.chave_acesso}
                {...register("chave_acesso", {
                  validate: (v) =>
                    !v || digitos(v).length === 44 || `Tem ${digitos(v).length} dígitos; são 44`,
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.chave_acesso?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12" controlId="nf-observacao">
              <Form.Label>
                Observação <span className="text-muted small">(opcional)</span>
              </Form.Label>
              <Form.Control maxLength={255} {...register("observacao")} />
            </Form.Group>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Salvando..." : "Salvar"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default NotaFiscalModal;
