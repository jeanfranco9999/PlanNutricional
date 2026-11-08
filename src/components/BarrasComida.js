// Progreso de una comida: cuánto de lo planeado ya se marcó como comido.
import { h } from "../lib/react.js";
import { V, Z, N, A } from "../lib/theme.js";
import { perteneceA, sumar } from "../lib/macros.js";
import { useDia } from "../state/dia.js";
import { Barra } from "./ui.js";

export function BarrasComida({ comidaId, meta }) {
  const dia = useDia();
  const claves = Object.keys(dia.checked).filter((k) => dia.checked[k] && perteneceA(k, comidaId));
  const consumido = sumar(claves.map((k) => dia.macros[k] || {}));
  const hayMarcas = claves.length > 0;

  const bars = [
    { label: "P", val: consumido.p, max: meta.p, color: V, unit: "g" },
    { label: "C", val: consumido.c, max: meta.c, color: Z, unit: "g" },
    { label: "G", val: consumido.g, max: meta.g, color: N, unit: "g" },
    { label: "kcal", val: consumido.k, max: meta.k, color: A, unit: "" },
  ];

  return h("div", { style: { background: "#141414", borderRadius: 10, padding: "9px 12px", margin: "10px 0 0", border: "1px solid #1e1e1e" } },
    h("div", { className: "label-caps", style: { marginBottom: 7 } },
      hayMarcas ? "Lo que comiste de este plato" : "Marcá ✓ los ingredientes que comiste"),
    h("div", { className: "grid-4" },
      bars.map(({ label, val, max, color, unit }) => {
        const pct = max > 0 ? Math.round((val / max) * 100) : 0;
        const over = val > max * 1.05;
        return h("div", { key: label },
          h(Barra, { pct, color: over ? "#c04040" : color }),
          h("div", { style: { fontSize: 10, color: val > 0 ? color : "#444", fontWeight: 700, marginTop: 3 } }, val > 0 ? val + unit : "—"),
          h("div", { style: { fontSize: 9, color: "#444" } }, label + " / " + max + unit),
        );
      }),
    ),
  );
}
