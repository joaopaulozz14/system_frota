import { useState } from "react";
import { Alert, Button, Form, Modal } from "react-bootstrap";
import { useForm, useWatch } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import type { PedidoPecaType } from "../types/pedidoType";
import { formatarData, formatarMoeda } from "../utils/formatadores";
import { categoriasPeca, unidades } from "../utils/pecas";
import NotaFiscalModal from "./notaFiscalModal";

type ReceberPedidoModalProps = {
  pedido: PedidoPecaType;
  onFechar: () => void;
};

type FormRecebimento = {
  /** "nova" = catalogar agora; "catalogo" = peça já cadastrada */
  origem: "nova" | "catalogo";
  peca_id: string;
  nome: string;
  codigo: string;
  fabricante: string;
  categoria: string;
  unidade: string;
  estoque_minimo: number;
  descricao: string;
  modelos: string[];
  quantidade: number;
  valor_unitario: number;
  /** "" = sem nota */
  nota_fiscal_id: string;
  fornecedor: string;
  atualizar_valor: boolean;
};

/**
 * A peça pedida chegou: informa o que faltava (código, fabricante, aplicação), o valor e a nota.
 * Ao salvar, a peça entra no catálogo (se nova) e no estoque, e vai para a OS. Só ADMIN/GESTOR.
 */
function ReceberPedidoModal({ pedido, onFechar }: ReceberPedidoModalProps) {
  const { pecas, notas, onibus, ordens, receberPedido, notificar } = useFrota();
  const [cadastrandoNota, setCadastrandoNota] = useState(false);

  const ordenadas = [...pecas].sort((a, b) => a.nome.localeCompare(b.nome));
  const modelos = [...new Set(onibus.map((b) => b.modelo))].sort();
  const os = ordens.find((o) => o.id === pedido.os_id);
  const modeloDaOS = onibus.find((b) => b.id === os?.onibus_id)?.modelo;
  const osFechada = pedido.os.status === "Fechado";

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormRecebimento>({
    defaultValues: {
      origem: "nova",
      peca_id: "",
      nome: pedido.descricao,
      codigo: "",
      fabricante: "",
      categoria: "",
      unidade: pedido.unidade,
      estoque_minimo: 0,
      descricao: "",
      // já marca o modelo do veículo da OS como aplicação
      modelos: modeloDaOS ? [modeloDaOS] : [],
      quantidade: pedido.quantidade,
      valor_unitario: 0,
      nota_fiscal_id: "",
      fornecedor: pedido.fornecedor ?? "",
      atualizar_valor: true,
    },
  });

  const origem = useWatch({ control, name: "origem" });
  const notaId = useWatch({ control, name: "nota_fiscal_id" });
  const quantidade = useWatch({ control, name: "quantidade" });
  const valor = useWatch({ control, name: "valor_unitario" });
  const nova = origem === "nova";
  const obrigatorioSeNova = (v: string) => !nova || v.trim().length > 0 || "Campo obrigatório";

  const onSubmit = async (d: FormRecebimento) => {
    const resultado = await receberPedido(pedido.id, {
      ...(nova
        ? {
            peca: {
              nome: d.nome.trim(),
              codigo: d.codigo.trim().toUpperCase(),
              fabricante: d.fabricante.trim(),
              categoria: d.categoria,
              descricao: d.descricao.trim() || undefined,
              unidade: d.unidade,
              estoque_minimo: d.estoque_minimo,
              aplicacoes: d.modelos,
            },
          }
        : { peca_id: Number(d.peca_id) }),
      quantidade: d.quantidade,
      valor_unitario: d.valor_unitario,
      nota_fiscal_id: d.nota_fiscal_id ? Number(d.nota_fiscal_id) : undefined,
      fornecedor: (!d.nota_fiscal_id && d.fornecedor.trim()) || undefined,
      atualizar_valor: d.atualizar_valor,
    });
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar(
      osFechada
        ? "Peça recebida e lançada no estoque"
        : `Peça recebida e adicionada na OS #${pedido.os_id}`,
    );
    onFechar();
  };

  return (
    <>
      <Modal show={!cadastrandoNota} onHide={onFechar} centered size="lg">
        <Form noValidate onSubmit={handleSubmit(onSubmit)}>
          <Modal.Header closeButton>
            <Modal.Title as="h5">
              Receber pedido #{pedido.id}
              <span className="text-muted fs-6 fw-normal"> · OS #{pedido.os_id}</span>
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="bg-light border rounded p-2 mb-3 small">
              <span className="fw-semibold">{pedido.descricao}</span> · {pedido.quantidade}{" "}
              {pedido.unidade} · pedido por {pedido.pedido_por} em {formatarData(pedido.data_pedido)}
              {pedido.fornecedor && ` · ${pedido.fornecedor}`}
            </div>
            {osFechada && (
              <Alert variant="warning" className="py-2 small">
                A OS #{pedido.os_id} já está fechada: a peça entra só no estoque, sem ir para a OS.
              </Alert>
            )}

            <div className="d-flex gap-4 mb-3">
              <Form.Check
                type="radio"
                id="origem-nova"
                label="Catalogar nova peça"
                value="nova"
                {...register("origem")}
              />
              <Form.Check
                type="radio"
                id="origem-catalogo"
                label="Peça já cadastrada"
                value="catalogo"
                {...register("origem")}
              />
            </div>

            {nova ? (
              <div className="row g-3 mb-4">
                <Form.Group className="col-12 col-md-6" controlId="receber-nome">
                  <Form.Label>Nome</Form.Label>
                  <Form.Control
                    isInvalid={!!errors.nome}
                    {...register("nome", { validate: obrigatorioSeNova })}
                  />
                  <Form.Control.Feedback type="invalid">{errors.nome?.message}</Form.Control.Feedback>
                </Form.Group>
                <Form.Group className="col-6 col-md-3" controlId="receber-codigo">
                  <Form.Label>Código</Form.Label>
                  <Form.Control
                    className="text-uppercase"
                    isInvalid={!!errors.codigo}
                    {...register("codigo", {
                      validate: (v) => {
                        const vazio = obrigatorioSeNova(v);
                        if (vazio !== true) return vazio;
                        return (
                          !nova ||
                          !pecas.some((p) => p.codigo.toUpperCase() === v.trim().toUpperCase()) ||
                          "Código já cadastrado: escolha “Peça já cadastrada”"
                        );
                      },
                    })}
                  />
                  <Form.Control.Feedback type="invalid">{errors.codigo?.message}</Form.Control.Feedback>
                </Form.Group>
                <Form.Group className="col-6 col-md-3" controlId="receber-fabricante">
                  <Form.Label>Fabricante</Form.Label>
                  <Form.Control
                    isInvalid={!!errors.fabricante}
                    {...register("fabricante", { validate: obrigatorioSeNova })}
                  />
                  <Form.Control.Feedback type="invalid">{errors.fabricante?.message}</Form.Control.Feedback>
                </Form.Group>
                <Form.Group className="col-12 col-sm-6 col-md-4" controlId="receber-categoria">
                  <Form.Label>Categoria</Form.Label>
                  <Form.Select
                    isInvalid={!!errors.categoria}
                    {...register("categoria", {
                      validate: (v) => !nova || !!v || "Escolha uma categoria",
                    })}
                  >
                    <option value="">Selecione</option>
                    {categoriasPeca.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">{errors.categoria?.message}</Form.Control.Feedback>
                </Form.Group>
                <Form.Group className="col-6 col-sm-3 col-md-2" controlId="receber-unidade">
                  <Form.Label>Unidade</Form.Label>
                  <Form.Select {...register("unidade")}>
                    {unidades.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Form.Group className="col-6 col-sm-3 col-md-2" controlId="receber-minimo">
                  <Form.Label>Mínimo</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    isInvalid={!!errors.estoque_minimo}
                    {...register("estoque_minimo", {
                      valueAsNumber: true,
                      validate: (v) => (Number.isInteger(v) && v >= 0) || "Inválido",
                    })}
                  />
                </Form.Group>
                <Form.Group className="col-12 col-md-4" controlId="receber-descricao">
                  <Form.Label>
                    Descrição <span className="text-muted small">(opcional)</span>
                  </Form.Label>
                  <Form.Control {...register("descricao")} />
                </Form.Group>
                <div className="col-12">
                  <Form.Label>Aplicação (modelos de veículo)</Form.Label>
                  <div className="d-flex flex-wrap gap-3">
                    {modelos.map((m) => (
                      <Form.Check
                        key={m}
                        id={`receber-modelo-${m}`}
                        type="checkbox"
                        label={m}
                        value={m}
                        {...register("modelos")}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Form.Group className="mb-4" controlId="receber-peca">
                <Form.Label>Peça</Form.Label>
                <Form.Select
                  isInvalid={!!errors.peca_id}
                  {...register("peca_id", {
                    validate: (v) => nova || !!v || "Escolha a peça",
                    onChange: (e) => {
                      const peca = pecas.find((p) => p.id === Number(e.target.value));
                      if (peca) setValue("valor_unitario", peca.valor);
                    },
                  })}
                >
                  <option value="">Escolha a peça</option>
                  {ordenadas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome} ({p.codigo}) — {p.fabricante}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">{errors.peca_id?.message}</Form.Control.Feedback>
              </Form.Group>
            )}

            <h6 className="mb-2">Entrega</h6>
            <div className="row g-3">
              <Form.Group className="col-6 col-md-3" controlId="receber-quantidade">
                <Form.Label>Qtd. recebida</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  isInvalid={!!errors.quantidade}
                  {...register("quantidade", {
                    valueAsNumber: true,
                    validate: (q) => (Number.isInteger(q) && q > 0) || "Mínimo 1",
                  })}
                />
                <Form.Control.Feedback type="invalid">{errors.quantidade?.message}</Form.Control.Feedback>
              </Form.Group>
              <Form.Group className="col-6 col-md-3" controlId="receber-valor">
                <Form.Label>Valor unitário (R$)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min={0}
                  isInvalid={!!errors.valor_unitario}
                  {...register("valor_unitario", {
                    valueAsNumber: true,
                    validate: (v) => (!Number.isNaN(v) && v >= 0) || "Valor inválido",
                  })}
                />
                <Form.Text>
                  Total {formatarMoeda((Number(quantidade) || 0) * (Number(valor) || 0))}
                </Form.Text>
              </Form.Group>
              <Form.Group className="col-12 col-md-6" controlId="receber-nota">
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
                      NF {n.numero} · {n.fornecedor} · {formatarData(n.data_emissao)}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              {!notaId && (
                <Form.Group className="col-12" controlId="receber-fornecedor">
                  <Form.Label>
                    Fornecedor <span className="text-muted small">(opcional)</span>
                  </Form.Label>
                  <Form.Control maxLength={120} {...register("fornecedor")} />
                </Form.Group>
              )}
            </div>

            {!nova && (
              <Form.Check
                className="mt-3"
                id="receber-atualizar-valor"
                label="Atualizar o valor cadastrado da peça com o preço desta compra"
                {...register("atualizar_valor")}
              />
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={onFechar}>
              Cancelar
            </Button>
            <Button type="submit" variant="success" disabled={isSubmitting}>
              {isSubmitting
                ? "Salvando..."
                : osFechada
                  ? "Receber e lançar no estoque"
                  : "Receber e adicionar na OS"}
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

export default ReceberPedidoModal;
