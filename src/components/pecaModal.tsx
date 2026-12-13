import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import type { PecaType } from "../types/pecaType";

type PecaModalProps = {
  /** Peça a editar; sem ela o formulário cadastra uma nova */
  peca?: PecaType;
  onFechar: () => void;
  /** Chamado depois de salvar, com o id e a quantidade em estoque da peça */
  onSalvo?: (id: number, quantidade: number) => void;
};

type FormPeca = {
  nome: string;
  codigo: string;
  fabricante: string;
  categoria: string;
  descricao: string;
  unidade: string;
  valor: number;
  quantidade: number;
  estoque_minimo: number;
  modelos: string[];
};

const unidades = ["un", "par", "jogo", "L", "kg", "m"];

/** Categorias de peça aceitas no cadastro */
const categoriasPeca = [
  "Arrefecimento",
  "Carroceria",
  "Direção",
  "Elétrica",
  "Freios",
  "Iluminação",
  "Lubrificantes",
  "Motor",
  "Sensores",
  "Suspensão",
  "Transmissão",
  "Outros",
];

/** Formulário de cadastro/edição de peça. Renderize só quando for abrir. */
function PecaModal({ peca, onFechar, onSalvo }: PecaModalProps) {
  const { pecas, onibus, salvarPeca, notificar } = useFrota();

  // ao editar uma peça antiga com categoria fora da lista, mantém a dela como opção
  const categorias =
    peca && !categoriasPeca.includes(peca.categoria)
      ? [...categoriasPeca, peca.categoria]
      : categoriasPeca;
  const modelos = [...new Set(onibus.map((b) => b.modelo))].sort();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormPeca>({
    defaultValues: peca
      ? { ...peca, modelos: peca.aplicacao?.map((a) => a.modelo) ?? [] }
      : { unidade: "un", quantidade: 0, estoque_minimo: 5, modelos: [] },
  });

  const onSubmit = async ({ modelos: escolhidos, ...dados }: FormPeca) => {
    const aplicacao = escolhidos.map((modelo) => ({
      id: onibus.find((b) => b.modelo === modelo)?.id ?? 0,
      modelo,
    }));
    const resultado = await salvarPeca(
      { ...dados, codigo: dados.codigo.toUpperCase(), aplicacao },
      peca?.id,
    );
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar(peca ? "Peça atualizada" : "Peça cadastrada");
    onSalvo?.(resultado.valor, peca ? peca.quantidade : dados.quantidade);
    onFechar();
  };

  const numero = {
    required: "Campo obrigatório",
    valueAsNumber: true,
    min: { value: 0, message: "Não pode ser negativo" },
  } as const;

  return (
    <Modal show onHide={onFechar} centered size="lg">
      <Form noValidate onSubmit={handleSubmit(onSubmit)}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">{peca ? "Editar peça" : "Nova peça"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            <Form.Group className="col-12 col-md-6" controlId="nome">
              <Form.Label>Nome</Form.Label>
              <Form.Control isInvalid={!!errors.nome} {...register("nome", { required: "Campo obrigatório" })} />
              <Form.Control.Feedback type="invalid">{errors.nome?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-3" controlId="codigo">
              <Form.Label>Código</Form.Label>
              <Form.Control
                className="text-uppercase"
                isInvalid={!!errors.codigo}
                {...register("codigo", {
                  required: "Campo obrigatório",
                  validate: (v) =>
                    !pecas.some(
                      (p) => p.codigo.toUpperCase() === v.toUpperCase() && p.id !== peca?.id,
                    ) || "Código já cadastrado",
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.codigo?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-3" controlId="fabricante">
              <Form.Label>Fabricante</Form.Label>
              <Form.Control
                isInvalid={!!errors.fabricante}
                {...register("fabricante", { required: "Campo obrigatório" })}
              />
              <Form.Control.Feedback type="invalid">{errors.fabricante?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="categoria">
              <Form.Label>Categoria</Form.Label>
              <Form.Select
                isInvalid={!!errors.categoria}
                {...register("categoria", { required: "Escolha uma categoria" })}
              >
                <option value="">Selecione</option>
                {categorias.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Form.Select>
              <Form.Control.Feedback type="invalid">{errors.categoria?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-6 col-sm-3 col-md-2" controlId="unidade">
              <Form.Label>Unidade</Form.Label>
              <Form.Select {...register("unidade")}>
                {unidades.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="col-6 col-sm-3 col-md-2" controlId="valor">
              <Form.Label>Valor (R$)</Form.Label>
              <Form.Control type="number" step="0.01" isInvalid={!!errors.valor} {...register("valor", numero)} />
              <Form.Control.Feedback type="invalid">{errors.valor?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-6 col-md-2" controlId="quantidade">
              <Form.Label>{peca ? "Em estoque" : "Qtd. inicial"}</Form.Label>
              <Form.Control
                type="number"
                // depois de cadastrada, a quantidade só muda por "Movimentar estoque" (fica registrado)
                disabled={!!peca}
                title={peca ? "Use Movimentar estoque para alterar a quantidade" : undefined}
                isInvalid={!!errors.quantidade}
                {...register("quantidade", numero)}
              />
              <Form.Control.Feedback type="invalid">{errors.quantidade?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-6 col-md-2" controlId="estoque_minimo">
              <Form.Label>Mínimo</Form.Label>
              <Form.Control
                type="number"
                isInvalid={!!errors.estoque_minimo}
                {...register("estoque_minimo", numero)}
              />
              <Form.Control.Feedback type="invalid">{errors.estoque_minimo?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12" controlId="descricao">
              <Form.Label>Descrição</Form.Label>
              <Form.Control as="textarea" rows={2} {...register("descricao")} />
            </Form.Group>

            <div className="col-12">
              <Form.Label>Aplicação (modelos de ônibus)</Form.Label>
              <div className="d-flex flex-wrap gap-3">
                {modelos.map((m) => (
                  <Form.Check
                    key={m}
                    id={`modelo-${m}`}
                    type="checkbox"
                    label={m}
                    value={m}
                    {...register("modelos")}
                  />
                ))}
              </div>
            </div>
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

export default PecaModal;
