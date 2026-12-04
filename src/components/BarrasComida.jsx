// Progreso de una comida + sugerencias de lo que falta para ESE plato y para el día.
import { V, Z, N, A, ROJO, COLOR_MACRO } from "../lib/theme.js";
import { perteneceA, sumar, cantidadParaCubrir, kcalDeMacros } from "../lib/macros.js";
import { SUGERENCIAS_FALTANTES } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { Barra } from "./ui.jsx";

export function BarrasComida({ comidaId, meta }) {
  const dia = useDia();

  // Lo que ya marcaste en ESTE plato
  const claves = Object.keys(dia.checked).filter((k) => dia.checked[k] && perteneceA(k, comidaId));
  const consumido = sumar(claves.map((k) => dia.macros[k] || {}));
  const hayMarcas = claves.length > 0;

  // Lo que falta para completar ESTE plato
  const faltaPlato = Object.fromEntries(
    ["p", "c", "g", "k"].map((k) => [k, Math.max(0, meta[k] - consumido[k])])
  );
  const hayFaltaPlato = faltaPlato.p > 5 || faltaPlato.c > 10 || faltaPlato.g > 5;
  const platoCompleto = hayMarcas && !hayFaltaPlato;

  // Lo que falta para cerrar el DÍA (meta del día - total consumido hasta ahora)
  const faltaDia = Object.fromEntries(
    ["p", "c", "g", "k"].map((k) => [k, Math.max(0, dia.meta[k] - dia.consumed[k])])
  );
  const hayFaltaDia = faltaDia.p > 5 || faltaDia.c > 10 || faltaDia.g > 5;
  const diaCompleto = !hayFaltaDia && dia.consumed.p + dia.consumed.c > 0;

  const bars = [
    { label: "P", k: "p", color: V, unit: "g" },
    { label: "C", k: "c", color: Z, unit: "g" },
    { label: "G", k: "g", color: N, unit: "g" },
    { label: "kcal", k: "k", color: A, unit: "" },
  ];

  return (
    <div className="progress-box">
      <div className="caps mb-8">{hayMarcas ? "Lo que comiste de este plato" : "Marcá ✓ los ingredientes que comiste"}</div>
      <div className="grid-4">
        {bars.map(({ label, k, color, unit }) => {
          const val = consumido[k], max = meta[k];
          const over = val > max * 1.05;
          return (
            <div key={k}>
              <Barra pct={max > 0 ? (val / max) * 100 : 0} color={over ? ROJO : color} />
              <div className="progress-val" style={{ color: val > 0 ? color : "var(--fg6)" }}>{val > 0 ? val + unit : "—"}</div>
              <div className="progress-max">{label} / {max}{unit}</div>
            </div>
          );
        })}
      </div>

      {/* ── Bloque 1: falta para completar ESTE plato ── */}
      {hayMarcas && hayFaltaPlato && (
        <div className="faltantes-plato">
          <div className="caps mb-8" style={{ color: V }}>
            🍽️ Para completar este plato, aún te falta:
          </div>
          <div className="sugerencias">
            {["p", "c", "g"].map((macro) => {
              const grupo = SUGERENCIAS_FALTANTES[macro];
              const falta = faltaPlato[macro];
              return falta > grupo.umbral
                ? <GrupoSugerencias key={macro} macro={macro} grupo={grupo} falta={falta} />
                : null;
            })}
          </div>
        </div>
      )}

      {/* ── Bloque 2: plato completo pero falta para el día ── */}
      {hayMarcas && platoCompleto && hayFaltaDia && (
        <div className="faltantes-plato">
          <div className="faltantes-ok" style={{ marginTop: 0, marginBottom: 10 }}>
            <span style={{ color: V, fontWeight: 600 }}>✅ Este plato: completado</span>
          </div>
          <div className="caps mb-8" style={{ color: A }}>
            🔔 Para cerrar el día, en tu próximo plato agregá:
          </div>
          <div className="sugerencias">
            {["p", "c", "g"].map((macro) => {
              const grupo = SUGERENCIAS_FALTANTES[macro];
              const falta = faltaDia[macro];
              return falta > grupo.umbral
                ? <GrupoSugerencias key={macro} macro={macro} grupo={grupo} falta={falta} />
                : null;
            })}
          </div>
        </div>
      )}

      {/* ── Bloque 3: todo completado (plato y día) ── */}
      {hayMarcas && diaCompleto && (
        <div className="faltantes-ok">
          <span style={{ color: V, fontWeight: 600 }}>✅ ¡Meta del día cumplida!</span>
        </div>
      )}
    </div>
  );
}

/** Calcula cuánto de un alimento sugerido cubre lo que falta del macro. */
function calcularSugerencia(s, macro, falta) {
  if (s.porUnidad) {
    const und = Math.ceil(falta / s.porUnidad[macro]);
    const [p, c, g] = ["p", "c", "g"].map((k) => Math.round(und * s.porUnidad[k]));
    return { cantidad: `${und} ${s.nombreUnidad}`, p, c, g, k: kcalDeMacros(p, c, g) };
  }
  const gr = cantidadParaCubrir(falta, s.por100[macro], s.paso);
  const [p, c, g] = ["p", "c", "g"].map((k) => Math.round((gr / 100) * s.por100[k]));
  return { cantidad: gr + "g", p, c, g, k: kcalDeMacros(p, c, g) };
}

function GrupoSugerencias({ macro, grupo, falta }) {
  const color = COLOR_MACRO[macro];
  const sufijo = { p: "g P", c: "g C", g: "g G" }[macro];
  return (
    <div className="sug-grupo">
      <div className="caps mb-6" style={{ color }}>{grupo.titulo.replace("{n}", falta)}</div>
      <div className="stack">
        {grupo.items.map((s) => {
          const r = calcularSugerencia(s, macro, falta);
          return (
            <div key={s.alimento} className="sug-item">
              <div className="row grow" style={{ gap: 8 }}>
                <span className="sug-emoji">{s.emoji}</span>
                <div className="grow">
                  <div className="sug-name">{s.alimento}</div>
                  <div className="t-xs muted">{s.nota}</div>
                </div>
              </div>
              <div style={{ flexShrink: 0 }}>
                <div className="sug-cant" style={{ color }}>{r.cantidad}</div>
                <div className="t-xs muted" style={{ textAlign: "right" }}>
                  <span style={{ color }}>{r[macro]}{sufijo}</span> · <span style={{ color: A }}>{r.k} kcal</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
