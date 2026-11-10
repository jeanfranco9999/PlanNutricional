// Componente raíz: arma la página y provee el estado a todo el árbol.
import { PLANES } from "./data/planes.js";
import { DayCtx, useDiaState } from "./state/dia.jsx";
import { TrackerDia } from "./components/TrackerDia.jsx";
import { ComidaCard } from "./components/ComidaCard.jsx";
import { ComidaDesayunoCard } from "./components/ComidaDesayunoCard.jsx";
import { Cabecera, SelectorDia, ResumenMetas, ReglasDeOro } from "./components/Secciones.jsx";
import { Historial } from "./components/Historial.jsx";
import { Ajustes } from "./components/Ajustes.jsx";

export function App() {
  const dia = useDiaState();
  const plan = PLANES[dia.modo];

  return (
    <DayCtx.Provider value={dia}>
      <TrackerDia totalComidas={plan.comidas.length} />
      <main className="container">
        <div className="top-grid">
          <Cabecera />
          <SelectorDia />
          <ResumenMetas />
        </div>
        <div className="meals-grid">
          {plan.comidas.map((c) => {
            const Card = c.esDesayuno ? ComidaDesayunoCard : ComidaCard;
            return <Card key={dia.modo + c.num} c={c} />;
          })}
        </div>
        <ReglasDeOro />
        <div className="extras-grid">
          <Historial />
          <Ajustes />
        </div>
      </main>
    </DayCtx.Provider>
  );
}
