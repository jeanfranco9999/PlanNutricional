// Progreso de una comida: cuánto de lo planeado ya se marcó como comido.
import { V, Z, N, A } from "../lib/theme.js";
import { perteneceA, sumar } from "../lib/macros.js";
import { useDia } from "../state/dia.jsx";
import { Barra } from "./ui.jsx";

export function BarrasComida({ comidaId, meta }) {
  const dia = useDia();
  const claves = Object.keys(dia.checked).filter((k) => dia.checked[k] && perteneceA(k, comidaId));
  const consumido = sumar(claves.map((k) => dia.macros[k] || {}));

  const bars = [
    { label: "P", k: "p", color: V, unit: "g" },
    { label: "C", k: "c", color: Z, unit: "g" },
    { label: "G", k: "g", color: N, unit: "g" },
    { label: "kcal", k: "k", color: A, unit: "" },
  ];

  return (
    <div className="progress-box">
      <div className="caps mb-8">{claves.length ? "Lo que comiste de este plato" : "Marcá ✓ los ingredientes que comiste"}</div>
      <div className="grid-4">
        {bars.map(({ label, k, color, unit }) => {
          const val = consumido[k], max = meta[k];
          const over = val > max * 1.05;
          return (
            <div key={k}>
              <Barra pct={max > 0 ? (val / max) * 100 : 0} color={over ? "#c04040" : color} />
              <div className="progress-val" style={{ color: val > 0 ? color : "var(--fg6)" }}>{val > 0 ? val + unit : "—"}</div>
              <div className="progress-max">{label} / {max}{unit}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
