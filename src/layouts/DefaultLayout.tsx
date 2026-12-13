import { useState } from "react";
import Dashboard from "../components/dashboard";
import NavBar from "../components/navBar";
import { Outlet } from "react-router-dom";

export default function DefaultLayout() {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <>
      <NavBar show={menuAberto} onClose={() => setMenuAberto(false)} />
      <main className="app-main">
        <Dashboard onAbrirMenu={() => setMenuAberto(true)} />
        <Outlet />
      </main>
    </>
  );
}
