import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import type { DadosPedido } from "../types/pedidoType";
import { hoje } from "../utils/formatadores";
import { unidades } from "../utils/pecas";

type PedidoModalProps = {
  /** OS já salva: o pedido é gravado na hora. Sem ela (OS nova), os dados voltam no onSalvo. */
  osId?: number;
  onFechar: () => void;
  onSalvo?: (dados: Omit<DadosPedido, "os_id">) => void;
};

type FormPedido = Omit<DadosPedido, "os_id">;

/**
 * Pedido de uma peça que ainda vai chegar: só o essencial.
 * Código, fabricante e aplicação são informados no recebimento.
 */
function PedidoModal({ osId, onFechar, onSalvo }: PedidoModalProps) {
  const { pedirPeca, notificar } = useFrota();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormPedido>({ defaultValues: { quantidade: 1, unidade: "un" } });

  const onSubmit = async (dados: FormPedido) => {
    const limpos = {
      ...dados,
      descricao: dados.descricao.trim(),
      fornecedor: dados.fornecedor?.trim() || undefined,
      observacao: dados.observacao?.trim() || undefined,
      previsao_entrega: dados.previsao_entrega || undefined,
    };
    if (osId) {
      const resultado = await pedirPeca({ ...limpos, os_id: osId });
      if (!resultado.ok) return notificar(resultado.motivo, "danger");
      notificar("Pedido de peça registrado");
    }
    onSalvo?.(limpos);
    onFechar();
  };

  return (
    <Modal show onHide={onFechar} centered>
      <Form noValidate onSubmit={handleSubmit(onSubmit)}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">
            Pedir peça
            {osId && <span className="text-muted fs-6 fw-normal"> · para a OS #{osId}</span>}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="text-muted small">
            Registre só o que já se sabe. Quando a peça chegar, ela é recebida com código,
            fabricante e aplicação, entra no estoque e vai para a OS.
          </p>
          <div className="row g-3">
            <Form.Group className="col-12" controlId="pedido-descricao">
              <Form.Label>Peça</Form.Label>
              <Form.Control
                placeholder="Ex.: Pastilha de freio dianteira"
                isInvalid={!!errors.descricao}
                autoFocus
                {...register("descricao", {
                  validate: (v) => v.trim().length > 0 || "Descreva a peça",
                  maxLength: { value: 160, message: "Máximo 160 caracteres" },
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.descricao?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-6 col-sm-4" controlId="pedido-quantidade">
              <Form.Label>Quantidade</Form.Label>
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

            <Form.Group className="col-6 col-sm-3" controlId="pedido-unidade">
              <Form.Label>Unidade</Form.Label>
              <Form.Select {...register("unidade")}>
                {unidades.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="col-12 col-sm-5" controlId="pedido-previsao">
              <Form.Label>
                Previsão <span className="text-muted small">(opcional)</span>
              </Form.Label>
              <Form.Control type="date" min={hoje()} {...register("previsao_entrega")} />
            </Form.Group>

            <Form.Group className="col-12" controlId="pedido-fornecedor">
              <Form.Label>
                Fornecedor <span className="text-muted small">(opcional)</span>
              </Form.Label>
              <Form.Control maxLength={120} {...register("fornecedor")} />
            </Form.Group>

            <Form.Group className="col-12" controlId="pedido-observacao">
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
            {isSubmitting ? "Salvando..." : osId ? "Registrar pedido" : "Adicionar pedido"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default PedidoModal;
