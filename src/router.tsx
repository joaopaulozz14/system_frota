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

const Router = () => {
  return (
    <Routes>
      <Route element={<DefaultLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/onibus" element={<Onibus />} />
        <Route path="/onibus/:id" element={<DetalhesOnibus />} />
        <Route path="/os" element={<OS />} />
        <Route path="/os/:id" element={<DetalhesOS />} />
        <Route path="/os/:id/editar" element={<NovaOS />} />
        <Route path="/novaOS" element={<NovaOS />} />
        <Route path="/pecas" element={<ListaPecas />} />
        <Route path="/usuarios" element={<Usuarios />} />
        <Route path="/sistema" element={<Sistema />} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  );
};

export default Router;
