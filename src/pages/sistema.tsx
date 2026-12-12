import { useState } from "react";
import { Button, Form } from "react-bootstrap";
import { useForm } from "react-hook-form";
import ConfirmarModal from "../components/confirmarModal";
import { useFrota } from "../data/frotaContext";
import type { ConfigType } from "../types/configType";

/** A `key` recria o formulário quando as configurações mudam (ex.: ao restaurar o exemplo) */
function Sistema() {
  const { config } = useFrota();
  return <ConteudoSistema key={JSON.stringify(config)} />;
}

function ConteudoSistema() {
  const { config, salvarConfig, restaurarDadosExemplo, notificar, ...dados } = useFrota();
  const [confirmandoReset, setConfirmandoReset] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<ConfigType>({ defaultValues: config });

  const onSubmit = (valores: ConfigType) => {
    salvarConfig({ ...config, ...valores, nomeOrganizacao: valores.nomeOrganizacao.trim() });
    reset(valores);
    notificar("Configurações salvas");
  };

  const exportar = () => {
    const conteudo = {
      exportadoEm: new Date().toISOString(),
      config,
      onibus: dados.onibus,
      ordens: dados.ordens,
      pecas: dados.pecas,
      historico: dados.historico,
      usuarios: dados.usuarios,
    };
    const blob = new Blob([JSON.stringify(conteudo, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `backup-frota-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const numero = (min: number) => ({
    required: "Campo obrigatório",
    valueAsNumber: true,
    min: { value: min, message: `Mínimo ${min}` },
  });

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <div className="mb-4">
        <h6 className="fw-bold mb-1">Sistema</h6>
        <p className="text-muted mb-0">Configurações gerais e dados do sistema</p>
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-7">
          <Form noValidate onSubmit={handleSubmit(onSubmit)} className="card shadow-sm">
            <div className="card-body">
              <h2 className="h6 mb-3">Configurações</h2>
              <div className="row g-3">
                <Form.Group className="col-12" controlId="cfg-nome">
                  <Form.Label>Nome da organização</Form.Label>
                  <Form.Control
                    isInvalid={!!errors.nomeOrganizacao}
                    {...register("nomeOrganizacao", { required: "Campo obrigatório" })}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.nomeOrganizacao?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="col-12 col-sm-6" controlId="cfg-oleo">
                  <Form.Label>Intervalo de troca de óleo (km)</Form.Label>
                  <Form.Control
                    type="number"
                    isInvalid={!!errors.intervaloTrocaOleoKm}
                    {...register("intervaloTrocaOleoKm", numero(1000))}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.intervaloTrocaOleoKm?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="col-12 col-sm-6" controlId="cfg-aviso">
                  <Form.Label>Avisar com antecedência de (km)</Form.Label>
                  <Form.Control
                    type="number"
                    isInvalid={!!errors.avisoAntecedenciaKm}
                    {...register("avisoAntecedenciaKm", numero(0))}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.avisoAntecedenciaKm?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="col-12 col-sm-6" controlId="cfg-pagina">
                  <Form.Label>Linhas por página nas tabelas</Form.Label>
                  <Form.Select {...register("itensPorPagina", { valueAsNumber: true })}>
                    {[5, 10, 20, 50].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </div>
            </div>
            <div className="card-footer bg-white d-flex gap-2">
              <Button type="submit" disabled={!isDirty}>
                Salvar
              </Button>
              <Button variant="outline-secondary" disabled={!isDirty} onClick={() => reset()}>
                Descartar alterações
              </Button>
            </div>
          </Form>
        </div>

        <div className="col-12 col-xl-5">
          <div className="card shadow-sm">
            <div className="card-body">
              <h2 className="h6 mb-2">Dados</h2>
              <p className="text-muted small">
                Enquanto o sistema não tem servidor, os dados ficam salvos neste navegador.
                Limpar os dados do navegador apaga tudo, então exporte um backup de vez em
                quando.
              </p>
              <ul className="small mb-3 ps-3">
                <li>{dados.onibus.length} ônibus</li>
                <li>{dados.ordens.length} ordens de serviço</li>
                <li>{dados.pecas.length} peças</li>
                <li>{dados.usuarios.length} usuários</li>
              </ul>
              <div className="d-flex flex-wrap gap-2">
                <Button variant="outline-primary" onClick={exportar}>
                  Exportar backup (JSON)
                </Button>
                <Button variant="outline-danger" onClick={() => setConfirmandoReset(true)}>
                  Restaurar dados de exemplo
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmarModal
        show={confirmandoReset}
        titulo="Restaurar dados de exemplo"
        mensagem="Todos os ônibus, OS, peças, usuários e configurações cadastrados serão apagados e substituídos pelos dados de exemplo. Essa ação não pode ser desfeita."
        textoConfirmar="Apagar e restaurar"
        onConfirmar={() => {
          restaurarDadosExemplo();
          setConfirmandoReset(false);
          notificar("Dados de exemplo restaurados", "info");
        }}
        onCancelar={() => setConfirmandoReset(false)}
      />
    </div>
  );
}

export default Sistema;
