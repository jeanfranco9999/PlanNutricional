// Componente raíz: arma la página y provee el estado del día a todo el árbol.
import { h } from "./lib/react.js";
import { PLANES, METAS } from "./data/planes.js";
import { DayCtx, useDiaState } from "./state/dia.js";
import { TrackerDia } from "./components/TrackerDia.js";
import { ComidaCard } from "./components/ComidaCard.js";
import { ComidaDesayunoCard } from "./components/ComidaDesayunoCard.js";
import { Cabecera, SelectorDia, ResumenMetas, ReglasDeOro } from "./components/Secciones.js";

export function App() {
  const dia = useDiaState();
  const plan = PLANES[dia.modo];
  const meta = METAS[dia.modo][dia.act];

  return h(DayCtx.Provider, { value: dia },
    h(TrackerDia, { meta, totalComidas: plan.comidas.length }),
    h("main", { className: "container" },
      h("div", { className: "top-grid" },
        h(Cabecera),
        h(SelectorDia),
        h(ResumenMetas, { meta }),
      ),
      h("div", { className: "meals-grid" },
        plan.comidas.map((c) =>
          h(c.esDesayuno ? ComidaDesayunoCard : ComidaCard, { key: dia.modo + c.num, c })),
      ),
      h(ReglasDeOro),
    ),
  );
}
