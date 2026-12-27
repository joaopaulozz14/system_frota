import { Routes, Route } from "react-router-dom";
import Home from "./pages/home";
import Onibus from "./pages/onibus";
import OS from "./pages/os/os";
import DefaultLayout from "./layouts/DefaultLayout";
import ListaPecas from "./pages/listaPecas/listaPecas";
import DetalhesOnibus from "./pages/detalhesOnibus/detalhesOnibus";
import DetalhesOS from "./pages/detalhesOS/detalhesOS";
import NovaOS from "./pages/novaOS/novaOS";
import Usuarios from "./pages/usuarios";
import Sistema from "./pages/sistema";
import NaoEncontrada from "./pages/naoEncontrada";
import Login from "./pages/login";
import NotasFiscais from "./pages/notasFiscais/notasFiscais";
import DetalhesNota from "./pages/notasFiscais/detalhesNota";
import Pedidos from "./pages/pedidos/pedidos";
import { RotaProtegida } from "./auth/RotaProtegida";
import { FrotaProvider } from "./data/FrotaProvider";

const Router = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Tudo abaixo exige login; os dados só são carregados depois de entrar */}
      <Route
        element={
          <RotaProtegida>
            <FrotaProvider>
              <DefaultLayout />
            </FrotaProvider>
          </RotaProtegida>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/onibus" element={<Onibus />} />
        <Route path="/onibus/:id" element={<DetalhesOnibus />} />
        <Route path="/os" element={<OS />} />
        <Route path="/os/:id" element={<DetalhesOS />} />
        <Route path="/os/:id/editar" element={<NovaOS />} />
        <Route path="/novaOS" element={<NovaOS />} />
        <Route path="/pecas" element={<ListaPecas />} />
        <Route path="/notas-fiscais" element={<NotasFiscais />} />
        <Route path="/notas-fiscais/:id" element={<DetalhesNota />} />
        <Route path="/pedidos" element={<Pedidos />} />
        <Route
          path="/usuarios"
          element={
            <RotaProtegida perfis={["ADMIN"]}>
              <Usuarios />
            </RotaProtegida>
          }
        />
        <Route
          path="/sistema"
          element={
            <RotaProtegida perfis={["ADMIN"]}>
              <Sistema />
            </RotaProtegida>
          }
        />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  );
};

export default Router;
