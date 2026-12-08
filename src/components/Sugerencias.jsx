// Sugerencias de alimentos para cubrir lo que falta de un macro (proteína, carbos o grasa).
import { A, COLOR_MACRO } from "../lib/theme.js";
import { cantidadParaCubrir, kcalDeMacros } from "../lib/macros.js";
import { SUGERENCIAS_FALTANTES } from "../data/catalogo.js";

/** Bloques de sugerencias para lo que falta del día ({ p, c, g }). Solo muestra los macros con falta real. */
export function SugerenciasFalta({ falta }) {
  return (
    <div className="sugerencias">
      {["p", "c", "g"].map((macro) => {
        const grupo = SUGERENCIAS_FALTANTES[macro];
        return falta[macro] > grupo.umbral ? <GrupoSugerencias key={macro} macro={macro} grupo={grupo} falta={falta[macro]} /> : null;
      })}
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

export function GrupoSugerencias({ macro, grupo, falta }) {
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
