// Pestaña "🥤 Bebida" de "Agregá algo más": cada bebida es una receta con SUS ingredientes editables
// (avena, leche, agua…). Los macros del vaso se recalculan al cambiar cualquier cantidad.
import { useState } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { BEBIDAS } from "../data/catalogo.js";
import { lineasBebida, macrosBebida, textoReceta, modificada, claveBebida } from "../lib/bebidas.js";
import { useDia } from "../state/dia.jsx";
import { InputCantidad } from "./ui.jsx";

export function TilesBebida({ comidaId }) {
  const dia = useDia();
  const [cants, setCants] = useState({}); // { [label]: { [ingrediente]: valor } }
  const de = (b) => cants[b.label] || {};
  const poner = (b, ing, v) => setCants((p) => ({ ...p, [b.label]: { ...p[b.label], [ing]: v } }));

  function agregar(b) {
    const m = macrosBebida(b, de(b));
    dia.addExtra(claveBebida(dia.extras, comidaId, b.label), `${b.label} (${textoReceta(b, de(b), false)})`, m);
  }

  return (
    <div className="stack">
      {BEBIDAS.map((b) => {
        const m = macrosBebida(b, de(b));
        return (
          <div key={b.label} className="tile tile-bebida">
            <div className="tile-title mb-6">{b.emoji} {b.label}{b.favorita && <span className="rec-tag"> ⭐ favorita</span>}</div>
            {lineasBebida(b, de(b)).map((l) => (
              <div key={l.ing} className="bebida-ing">
                <span className="t-sm grow">{l.ing}</span>
                <InputCantidad value={de(b)[l.ing] ?? l.base} unidad={l.u} min={0} step={5}
                  ariaLabel={`${l.ing} de ${b.label}`} onChange={(v) => poner(b, l.ing, v)} />
              </div>
            ))}
            <div className="tile-sub mt-6 mb-6">
              <b style={{ color: V }}>{m.p}g P</b> · <span style={{ color: Z }}>{m.c}g C</span> · <span style={{ color: N }}>{m.g}g G</span> · <b style={{ color: A }}>{m.k} kcal</b>
            </div>
            {b.preparacion && <div className="t-xs soft mb-6 tile-receta">🧾 {b.preparacion}</div>}
            <div className="row" style={{ gap: 8 }}>
              <button className="btn-add" onClick={() => agregar(b)}>＋ Agregar</button>
              {modificada(b, de(b)) && <button className="btn-link" onClick={() => setCants((p) => ({ ...p, [b.label]: {} }))}>↺ Receta base</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
