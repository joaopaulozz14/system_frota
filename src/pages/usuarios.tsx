import { useState } from "react";
import { Button } from "react-bootstrap";
import { PencilSquare, TrashFill } from "react-bootstrap-icons";
import UsuarioModal from "../components/usuarioModal";
import ConfirmarModal from "../components/confirmarModal";
import { useFrota } from "../data/frotaContext";
import type { UsuarioType } from "../types/usuarioType";

function Usuarios() {
  const { usuarios, config, salvarConfig, excluirUsuario, notificar } = useFrota();
  const [editando, setEditando] = useState<{ usuario?: UsuarioType } | null>(null);
  const [excluindo, setExcluindo] = useState<UsuarioType | null>(null);

  const usarComo = (u: UsuarioType) => {
    salvarConfig({ ...config, usuarioAtualId: u.id });
    notificar(`Agora usando o sistema como ${u.nome}`, "info");
  };

  const confirmarExclusao = () => {
    if (!excluindo) return;
    const resultado = excluirUsuario(excluindo.id);
    if (resultado.ok) notificar("Usuário excluído");
    else notificar(resultado.motivo, "danger");
    setExcluindo(null);
  };

  return (
    <div className="container-fluid px-3 px-md-4 py-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h6 className="fw-bold mb-1">Usuários</h6>
          <p className="text-muted mb-0">
            Quem usa o sistema. O usuário atual assina as OS, observações e o histórico.
          </p>
        </div>
        <Button className="flex-shrink-0" onClick={() => setEditando({})}>
          + Adicionar usuário
        </Button>
      </div>

      <div className="bg-white p-3 rounded shadow-sm">
        <div className="table-responsive">
          <table className="table align-middle table-hover mb-0" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Situação</th>
                <th className="text-end">Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => {
                const atual = u.id === config.usuarioAtualId;
                return (
                  <tr key={u.id}>
                    <td>
                      {u.nome}
                      {atual && <span className="badge bg-primary ms-2">Você</span>}
                    </td>
                    <td className="text-break">{u.email}</td>
                    <td>{u.perfil}</td>
                    <td>
                      <span className={`badge ${u.ativo ? "bg-success" : "bg-secondary"}`}>
                        {u.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="text-end text-nowrap">
                      {!atual && u.ativo && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary me-2"
                          onClick={() => usarComo(u)}
                        >
                          Usar como
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-secondary p-1"
                        aria-label={`Editar ${u.nome}`}
                        title="Editar"
                        onClick={() => setEditando({ usuario: u })}
                      >
                        <PencilSquare size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-danger p-1 ms-1"
                        aria-label={`Excluir ${u.nome}`}
                        title={atual ? "Você não pode excluir o usuário atual" : "Excluir"}
                        disabled={atual}
                        onClick={() => setExcluindo(u)}
                      >
                        <TrashFill size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editando && (
        <UsuarioModal usuario={editando.usuario} onFechar={() => setEditando(null)} />
      )}
      <ConfirmarModal
        show={!!excluindo}
        titulo="Excluir usuário"
        mensagem={`Tem certeza que deseja excluir ${excluindo?.nome}?`}
        textoConfirmar="Excluir"
        onConfirmar={confirmarExclusao}
        onCancelar={() => setExcluindo(null)}
      />
    </div>
  );
}

export default Usuarios;
