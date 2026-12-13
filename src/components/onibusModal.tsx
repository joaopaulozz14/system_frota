import { useState, type ChangeEvent } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { useForm } from "react-hook-form";
import { useFrota } from "../data/frotaContext";
import type { OnibusType } from "../types/onibusType";
import { fotoDoVeiculo, prepararFoto, tiposVeiculo } from "../utils/veiculos";

type OnibusModalProps = {
  /** Ônibus a editar; sem ele o formulário cadastra um novo */
  onibus?: OnibusType;
  onFechar: () => void;
  onSalvo?: (id: number) => void;
};

type FormOnibus = {
  tipo: string;
  placa: string;
  modelo: string;
  marca: string;
  ano: number;
  km_atual: number;
  proxima_revisao: number;
  km_ultima_troca_oleo: number;
  status: string;
};

const anoAtual = new Date().getFullYear();

/** Formulário de cadastro/edição de ônibus. Renderize só quando for abrir. */
function OnibusModal({ onibus, onFechar, onSalvo }: OnibusModalProps) {
  const { onibus: frota, salvarOnibus, notificar } = useFrota();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormOnibus>({
    defaultValues: onibus
      ? {
          ...onibus,
          proxima_revisao: Number(onibus.proxima_revisao),
          km_ultima_troca_oleo: onibus.km_ultima_troca_oleo ?? onibus.km_atual,
        }
      : { status: "ativo", tipo: "onibus" },
  });

  /** undefined = mantém a foto atual, texto = foto nova (data URL), null = volta para a padrão */
  const [foto, setFoto] = useState<string | null | undefined>(undefined);
  const [lendoFoto, setLendoFoto] = useState(false);
  const temFotoPropria = foto === undefined ? !!onibus?.foto : foto !== null;
  const previa = foto ?? fotoDoVeiculo(foto === null ? undefined : onibus);

  const escolherFoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    setLendoFoto(true);
    try {
      setFoto(await prepararFoto(arquivo));
    } catch (erro) {
      notificar(erro instanceof Error ? erro.message : "Não foi possível ler a imagem", "danger");
    } finally {
      setLendoFoto(false);
    }
  };

  const onSubmit = async (dados: FormOnibus) => {
    const resultado = await salvarOnibus(
      {
        ...dados,
        placa: dados.placa.toUpperCase().replace(/[^A-Z0-9]/g, ""),
        proxima_revisao: String(dados.proxima_revisao),
        foto,
      },
      onibus?.id,
    );
    if (!resultado.ok) return notificar(resultado.motivo, "danger");
    notificar(onibus ? "Veículo atualizado" : "Veículo cadastrado");
    onSalvo?.(resultado.valor);
    onFechar();
  };

  const numero = (min = 0) => ({
    required: "Campo obrigatório",
    valueAsNumber: true,
    min: { value: min, message: `Mínimo ${min}` },
  });

  return (
    <Modal show onHide={onFechar} centered size="lg">
      <Form noValidate onSubmit={handleSubmit(onSubmit)}>
        <Modal.Header closeButton>
          <Modal.Title as="h5">{onibus ? "Editar veículo" : "Novo veículo"}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            <div className="col-12 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
              <img
                src={previa}
                alt="Foto do veículo"
                className="rounded border object-fit-cover flex-shrink-0"
                style={{ width: "160px", height: "110px" }}
              />
              <div>
                <Form.Label htmlFor="foto" className="d-block">
                  Foto <span className="text-muted small">(opcional)</span>
                </Form.Label>
                <div className="d-flex flex-wrap gap-2">
                  <Form.Label htmlFor="foto" className="btn btn-outline-primary btn-sm mb-0">
                    {lendoFoto ? "Carregando..." : temFotoPropria ? "Trocar foto" : "Escolher foto"}
                  </Form.Label>
                  <Form.Control
                    id="foto"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="d-none"
                    disabled={lendoFoto}
                    onChange={escolherFoto}
                  />
                  {temFotoPropria && (
                    <Button variant="outline-secondary" size="sm" onClick={() => setFoto(null)}>
                      Usar foto padrão
                    </Button>
                  )}
                </div>
                <Form.Text>JPG, PNG ou WEBP. Sem foto, é usada a imagem padrão.</Form.Text>
              </div>
            </div>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="tipo">
              <Form.Label>Tipo de veículo</Form.Label>
              <Form.Select {...register("tipo")}>
                {tiposVeiculo.map((t) => (
                  <option key={t.valor} value={t.valor}>
                    {t.rotulo}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="placa">
              <Form.Label>Placa</Form.Label>
              <Form.Control
                placeholder="ABC1D23"
                className="text-uppercase"
                isInvalid={!!errors.placa}
                {...register("placa", {
                  required: "Campo obrigatório",
                  pattern: {
                    value: /^[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}$/,
                    message: "Placa inválida (ex.: ABC1D23 ou ABC-1234)",
                  },
                  validate: (v) => {
                    const placa = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
                    const repetida = frota.some((b) => b.placa === placa && b.id !== onibus?.id);
                    return !repetida || "Já existe um veículo com essa placa";
                  },
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.placa?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="marca">
              <Form.Label>Marca</Form.Label>
              <Form.Control isInvalid={!!errors.marca} {...register("marca", { required: "Campo obrigatório" })} />
              <Form.Control.Feedback type="invalid">{errors.marca?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="modelo">
              <Form.Label>Modelo</Form.Label>
              <Form.Control isInvalid={!!errors.modelo} {...register("modelo", { required: "Campo obrigatório" })} />
              <Form.Control.Feedback type="invalid">{errors.modelo?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="ano">
              <Form.Label>Ano</Form.Label>
              <Form.Control
                type="number"
                isInvalid={!!errors.ano}
                {...register("ano", {
                  ...numero(1980),
                  max: { value: anoAtual + 1, message: `Máximo ${anoAtual + 1}` },
                })}
              />
              <Form.Control.Feedback type="invalid">{errors.ano?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="status">
              <Form.Label>Status</Form.Label>
              <Form.Select {...register("status")}>
                <option value="ativo">Ativo</option>
                <option value="em_revisao">Em revisão</option>
                <option value="em_manutencao">Em manutenção</option>
                <option value="inativo">Inativo</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="km_atual">
              <Form.Label>KM atual</Form.Label>
              <Form.Control type="number" isInvalid={!!errors.km_atual} {...register("km_atual", numero())} />
              <Form.Control.Feedback type="invalid">{errors.km_atual?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="proxima_revisao">
              <Form.Label>Próxima revisão (km)</Form.Label>
              <Form.Control
                type="number"
                isInvalid={!!errors.proxima_revisao}
                {...register("proxima_revisao", numero())}
              />
              <Form.Control.Feedback type="invalid">{errors.proxima_revisao?.message}</Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="col-12 col-sm-6 col-md-4" controlId="km_ultima_troca_oleo">
              <Form.Label>KM da última troca de óleo</Form.Label>
              <Form.Control
                type="number"
                isInvalid={!!errors.km_ultima_troca_oleo}
                {...register("km_ultima_troca_oleo", numero())}
              />
              <Form.Control.Feedback type="invalid">
                {errors.km_ultima_troca_oleo?.message}
              </Form.Control.Feedback>
            </Form.Group>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onFechar}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting || lendoFoto}>
            {isSubmitting ? "Salvando..." : "Salvar"}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
}

export default OnibusModal;
