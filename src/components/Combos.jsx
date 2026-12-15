// Combos: alimentos con cantidades que cubren justo lo que falta (del día o de una comida).
// La búsqueda vive en lib/combo.js. "Agregar" los suma como extras de la comida (si ya estaban, se suman).
import { useMemo } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { armarCombos, extrasDeCombo, habituales, poolDeCombos, textoDiff } from "../lib/combo.js";
import { historialDeUso } from "../lib/recomendar.js";
import { idComida, nombreCorto } from "../lib/comidas.js";
import { PLANES } from "../data/planes.js";
import { useDia } from "../state/dia.jsx";

const POOL = poolDeCombos({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE });

/** Alimentos que sueles agregar (para darles preferencia en los combos). */
export function usePreferidos() {
  const { dias } = useDia();
  return useMemo(() => habituales(historialDeUso(dias, PLANES).extras), [dias]);
}

/** Un combo: alimentos + totales + cuánto queda corto/de más + botón. */
export function ComboCard({ combo, textoBoton, onAgregar, titulo }) {
  const { total, diff, exacto, items } = combo;
  const d = textoDiff(diff);
  return (
    <div className="combo">
      {titulo && <div className="t-xs soft">{titulo}</div>}
      <div className="combo-items">
        {items.map((i) => (
          <span key={i.nombre} className="combo-chip">{i.ref.emoji || "🍽️"} {i.nombre} <b>{i.texto}</b></span>
        ))}
      </div>
      <div className="t-xs">
        = <b style={{ color: V }}>{Math.round(total.p)}g P</b> · <span style={{ color: Z }}>{Math.round(total.c)}g C</span> · <span style={{ color: N }}>{Math.round(total.g)}g G</span> · <span style={{ color: A }}>{total.k} kcal</span>
      </div>
      <div className="t-xs" style={{ color: exacto ? V : "var(--fg4)" }}>{exacto && !d ? "✓ Cierra justo lo que falta" : exacto ? `✓ Casi justo (${d})` : `Te deja a: ${d || "casi justo"}`}</div>
      <button className="btn-add combo-btn" onClick={onAgregar}>{textoBoton}</button>
    </div>
  );
}

/** Comida a la que sumar el combo del día: la de ahora si está pendiente, si no la siguiente pendiente, si no la última. */
function comidaDestino(dia) {
  const lista = dia.plan.comidas.map((c, i) => ({ c, i, id: idComida(dia.modo, c) }));
  const pendiente = ({ id }) => !dia.hechas?.[id] && !(dia.omitidas || []).includes(id);
  return lista.find((x) => x.i >= dia.actualIdx && pendiente(x)) || lista.find(pendiente) || lista.at(-1);
}

/** Combos para cerrar lo que falta del DÍA (arriba de "¿Qué como para completar el día?"). */
export function CombosDia({ falta }) {
  const dia = useDia();
  const preferidos = usePreferidos();
  const combos = useMemo(() => armarCombos(falta, { pool: POOL, preferidos, n: 3 }), [falta.p, falta.c, falta.g, falta.k, preferidos]);
  if (!combos.length) return null;
  const dest = comidaDestino(dia);
  const nombre = nombreCorto(dest.c);
  const agregar = (combo) => extrasDeCombo(combo, dest.id).forEach((e) => dia.addExtra(e.key, e.nombre, e.vals));
  return (
    <div className="sug-grupo">
      <div className="caps mb-6" style={{ color: "var(--blue)" }}>🎯 Combos para cerrar el día — elegí uno</div>
      <div className="stack">
        {combos.map((c, n) => (
          <ComboCard key={n} combo={c} textoBoton={`＋ Agregar a ${nombre}`} onAgregar={() => agregar(c)} />
        ))}
      </div>
      <div className="t-xs muted mt-6">Se suman a «Lo que llevás» de esa comida. Podés cambiar cantidades ahí.</div>
    </div>
  );
}
