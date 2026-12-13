import { useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { TrashFill } from "react-bootstrap-icons";
import { useFrota } from "../data/frotaContext";
import { formatarData, formatarMoeda } from "../utils/formatadores";
import NotaFiscalModal from "./notaFiscalModal";

type CompraModalProps = {
  /** Peça que já vem escolhida na primeira linha */
  pecaInicial?: number;
  /** Nota fiscal que já vem escolhida */
  notaInicial?: number;
  /** Compra feita para uma OS: o número dela, ou "nova" se a OS ainda não foi salva */
  paraOS?: number | "nova";
  onFechar: () => void;
  /** Chamado depois de salvar, com as peças e quantidades que entraram */
  onSalvo?: (itens: { peca_id: number; quantidade: number }[]) => void;
};

type FormCompra = {
  /** "" = compra sem nota */
  nota_fiscal_id: string;
  fornecedor: string;
  observacao: string;
  atualizar_valor: boolean;
  itens: { peca_id: string; quantidade: number; valor_unitario: number }[];
};

/** Registra a compra de uma ou várias peças (uma nota fiscal). Renderize só quando for abrir. */
function CompraModal({ pecaInicial, notaInicial, paraOS, onFechar, onSalvo }: CompraModalProps) {
  const { pecas, notas, registrarCompra, notificar } = useFrota();
  const [cadastrandoNota, setCadastrandoNota] = useState(false);
  const ordenadas = [...pecas].sort((a, b) => a.nome.localeCompare(b.nome));

  const linhaVazia = (pecaId?: number) => ({
    peca_id: pecaId ? String(pecaId) : "",
    quantidade: 1,
    valor_unitario: pecas.find((p) => p.id === pecaId)?.valor ?? 0,
  });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormCompra>({
    defaultValues: {
      nota_fiscal_id: notaInicial ? String(notaInicial) : "",
      fornecedor: "",
      observacao: paraOS === "nova" ? "Compra para uma nova OS" : "",
      atualizar_valor: true,
      itens: [linhaVazia(pecaInicial)],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "itens" });
  const itens = useWatch({ control, name: "itens" });
  const notaId = useWatch({ control, name: "nota_fiscal_id" });
  const nota = notas.find((n) => n.id === Number(notaId));

  const total = itens.reduce(
    (soma, i) => soma + (Number(i.quantidade) || 0) * (Number(i.valor_unitario) || 0),
    0,
  );

  const onSubmit = async (dados: FormCompra) => {
    const lista = dados.itens.map((i) => ({
      peca_id: Number(i.peca_id),
      quantidade: i.quantidade,
      valor_unitario: i.valor_unitario,
    }));
    const resultado = await registrarCompra({
      nota_fiscal_id: dados.nota_fiscal_id ? Number(dados.nota_fiscal_id) : undefined,
      fornecedor: (!dados.nota_fiscal_id && dados.fornecedor.trim()) || undefined,
      observacao: dados.observacao.trim() || undefined,
      os_id: typeof paraOS === "number" ? paraOS : undefined,
      atualizar_valor: dados.atualizar_valor,
      itens: lista,
    });
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar(
      lista.length === 1 ? "Compra registrada" : `Compra de ${lista.length} peças registrada`,
    );
    onSalvo?.(lista);
    onFechar();
  };

  return (
    <>
      {/* enquanto cadastra a nota, esta janela fica escondida (sem perder o que foi preenchido) */}
      <Modal show={!cadastrandoNota} onHide={onFechar} centered size="xl">
        <Form noValidate onSubmit={handleSubmit(onSubmit)}>
          <Modal.Header closeButton>
            <Modal.Title as="h5">
              Registrar compra
              {typeof paraOS === "number" && (
                <span className="text-muted fs-6 fw-normal"> · para a OS #{paraOS}</span>
              )}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="row g-3 mb-4">
              <Form.Group className="col-12 col-lg-7" controlId="nota_fiscal_id">
                <div className="d-flex justify-content-between align-items-baseline">
                  <Form.Label>Nota fiscal</Form.Label>
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0"
                    onClick={() => setCadastrandoNota(true)}
                  >
                    + Cadastrar nota
                  </Button>
                </div>
                <Form.Select {...register("nota_fiscal_id")}>
                  <option value="">Sem nota fiscal</option>
                  {notas.map((n) => (
                    <option key={n.id} value={n.id}>
                      NF {n.numero}
                      {n.serie ? `-${n.serie}` : ""} · {n.fornecedor} · {formatarData(n.data_emissao)} ·{" "}
                      {formatarMoeda(n.valor_total)}
                    </option>
                  ))}
                </Form.Select>
                {nota && (
                  <Form.Text>
                    Valor da nota {formatarMoeda(nota.valor_total)} · já lançado{" "}
                    {formatarMoeda(nota.valor_lancado)} · com esta compra{" "}
                    <span
                      className={
                        Math.abs(nota.valor_lancado + total - nota.valor_total) < 0.005
                          ? "text-success fw-semibold"
                          : "text-warning-emphasis fw-semibold"
                      }
                    >
                      {formatarMoeda(nota.valor_lancado + total)}
                    </span>
                  </Form.Text>
                )}
              </Form.Group>
              {!nota && (
                <Form.Group className="col-12 col-sm-6 col-lg-5" controlId="fornecedor">
                  <Form.Label>
                    Fornecedor <span className="text-muted small">(opcional)</span>
                  </Form.Label>
                  <Form.Control {...register("fornecedor")} />
                </Form.Group>
              )}
              <Form.Group className={nota ? "col-12 col-lg-5" : "col-12 col-sm-6 col-lg-12"} controlId="observacao">
                <Form.Label>
                  Observação <span className="text-muted small">(opcional)</span>
                </Form.Label>
                <Form.Control {...register("observacao")} />
              </Form.Group>
            </div>

            <h6 className="mb-2">Peças compradas</h6>
            <ul className="list-unstyled d-flex flex-column gap-3 mb-3">
              {fields.map((field, index) => {
                const escolhida = pecas.find((p) => p.id === Number(itens[index]?.peca_id));
                const subtotal =
                  (Number(itens[index]?.quantidade) || 0) * (Number(itens[index]?.valor_unitario) || 0);
                const erro = errors.itens?.[index];
                return (
                  <li key={field.id} className="row g-2 align-items-start border-bottom pb-3">
                    <div className="col-12 col-md-5">
                      <Form.Select
                        aria-label={`Peça ${index + 1}`}
                        isInvalid={!!erro?.peca_id}
                        {...register(`itens.${index}.peca_id`, {
                          required: "Escolha a peça",
                          validate: (v) =>
                            itens.filter((i) => i.peca_id === v).length === 1 ||
                            "Esta peça já está na lista",
                          onChange: (e) => {
                            const peca = pecas.find((p) => p.id === Number(e.target.value));
                            if (peca) setValue(`itens.${index}.valor_unitario`, peca.valor);
                          },
                        })}
                      >
                        <option value="">Escolha a peça</option>
                        {ordenadas.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nome} ({p.codigo}) — {p.quantidade} {p.unidade} em estoque
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">{erro?.peca_id?.message}</Form.Control.Feedback>
                    </div>
                    <div className="col-4 col-md-2">
                      <Form.Control
                        type="number"
                        min={1}
                        aria-label={`Quantidade da peça ${index + 1}`}
                        isInvalid={!!erro?.quantidade}
                        {...register(`itens.${index}.quantidade`, {
                          valueAsNumber: true,
                          validate: (q) => (Number.isInteger(q) && q > 0) || "Mínimo 1",
                        })}
                      />
                      <Form.Text>{escolhida?.unidade ?? "Qtd."}</Form.Text>
                      <Form.Control.Feedback type="invalid">{erro?.quantidade?.message}</Form.Control.Feedback>
                    </div>
                    <div className="col-5 col-md-2">
                      <Form.Control
                        type="number"
                        step="0.01"
                        min={0}
                        aria-label={`Valor unitário da peça ${index + 1}`}
                        isInvalid={!!erro?.valor_unitario}
                        {...register(`itens.${index}.valor_unitario`, {
                          valueAsNumber: true,
                          validate: (v) => (!Number.isNaN(v) && v >= 0) || "Valor inválido",
                        })}
                      />
                      <Form.Text>Valor unitário (R$)</Form.Text>
                      <Form.Control.Feedback type="invalid">
                        {erro?.valor_unitario?.message}
                      </Form.Control.Feedback>
                    </div>
                    <div className="col-3 col-md-3 d-flex align-items-start justify-content-end gap-2">
                      <span className="pt-2 text-nowrap fw-semibold">{formatarMoeda(subtotal)}</span>
                      <Button
                        variant="link"
                        className="text-danger p-1 pt-2"
                        disabled={fields.length === 1}
                        aria-label={`Remover peça ${index + 1}`}
                        onClick={() => remove(index)}
                      >
                        <TrashFill />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="d-flex flex-column flex-sm-row justify-content-between gap-2">
              <Button variant="outline-primary" size="sm" onClick={() => append(linhaVazia())}>
                + Adicionar outra peça
              </Button>
              <div className="fs-6">
                Total: <span className="fw-bold">{formatarMoeda(total)}</span>
              </div>
            </div>

            <Form.Check
              className="mt-3"
              id="atualizar_valor"
              label="Atualizar o valor cadastrado das peças com o preço desta compra"
              {...register("atualizar_valor")}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Salvando..." : "Registrar entrada"}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {cadastrandoNota && (
        <NotaFiscalModal
          onFechar={() => setCadastrandoNota(false)}
          onSalvo={(id) => setValue("nota_fiscal_id", String(id))}
        />
      )}
    </>
  );
}

export default CompraModal;
