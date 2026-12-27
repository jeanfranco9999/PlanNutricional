// Pantallas secundarias: Progreso (historial de días) y Ajustes (+ reglas de oro).
import { useDia } from "../state/dia.jsx";
import { Historial } from "./Historial.jsx";
import { Ajustes } from "./Ajustes.jsx";
import { PesoProgreso } from "./Peso.jsx";
import { CuerpoProgreso } from "./Cuerpo.jsx";
import { ReglasDeOro } from "./Secciones.jsx";

function Topbar({ titulo, ir }) {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <button className="btn-back" onClick={() => ir("/")}>‹ Día</button>
        <span className="topbar-title">{titulo}</span>
        <span style={{ width: 48 }} />
      </div>
    </header>
  );
}

export function Progreso({ ir }) {
  const { setFechaVista } = useDia();
  return (
    <div className="screen">
      <Topbar titulo="📈 Progreso" ir={ir} />
      <main className="container screen-body">
        <PesoProgreso />
        <CuerpoProgreso />
        <div className="t-sm soft mb-10">Tocá un día para verlo o corregirlo.</div>
        <section className="panel">
          <Historial onAbrir={(f) => { setFechaVista(f); ir("/"); }} />
        </section>
      </main>
    </div>
  );
}

export function PaginaAjustes({ ir }) {
  return (
    <div className="screen">
      <Topbar titulo="⚙️ Ajustes" ir={ir} />
      <main className="container screen-body">
        <Ajustes />
        <ReglasDeOro />
      </main>
    </div>
  );
}
