import { Link } from "react-router-dom";

function NaoEncontrada() {
  return (
    <div className="container-fluid px-3 px-md-4 py-5 text-center">
      <h1 className="display-4 fw-bold text-secondary">404</h1>
      <p className="lead mb-4">Página não encontrada.</p>
      <Link to="/" className="btn btn-primary">
        Ir para o Dashboard
      </Link>
    </div>
  );
}

export default NaoEncontrada;
