// 🎯 "Combos con lo que más comés": arriba de los extras sueltos en el paso 3 de cada comida.
// Arma combos (principal + opciones B y C) con los alimentos que más agregás en tu historial, para cerrar lo que falta
// del plato (mismo cálculo que "Con lo que tengo"). "Comí esto" los suma como extras de la comida.
import { useMemo } from "react";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { PLANES } from "../data/planes.js";
import { construirDiccionario } from "../lib/texto.js";
import { extrasDeCombo, masUsados } from "../lib/combo.js";
import { historialDeUso } from "../lib/recomendar.js";
import { metaDeComida, armarComida } from "../lib/armar.js";
import { consumidoComida, nombreDeClave } from "../lib/comidas.js";
import { perteneceA } from "../lib/macros.js";
import { lsGet } from "../lib/storage.js";
import { useDia } from "../state/dia.jsx";
import { ComboCard, usePreferidos } from "./Combos.jsx";

const TITULOS = ["La que mejor cierra", "Opción B", "Opción C"];

export function CombosHabituales({ c, id, meta: metaPlato }) {
  const dia = useDia();
  const preferidos = usePreferidos();
  const dic = useMemo(() => construirDiccionario({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE, custom: lsGet("plannut_ingredientes_custom", []) }), []);
  const usados = useMemo(() => masUsados(historialDeUso(dia.dias, PLANES).extras), [dia.dias]);
  // Con poco historial se completa con lo que marcaste en "🏠 Lo que tengo".
  const nombres = useMemo(() => (usados.length >= 3 ? usados : [...usados, ...lsGet("plannut_despensa", []).filter((n) => !usados.includes(n))]), [usados]);
  const meta = metaPlato && metaPlato.k > 0 ? metaPlato : metaDeComida(c, dia.act);
  const ya = consumidoComida(dia, id);
  const yaNombres = Object.keys(dia.checked || {}).filter((k) => dia.checked[k] && perteneceA(k, id)).map(nombreDeClave);
  const res = useMemo(() => armarComida({ meta, ya, yaNombres, despensa: nombres, dic, preferidos }),
    [meta.p, meta.c, meta.g, meta.k, ya.p, ya.c, ya.g, ya.k, yaNombres.join("|"), nombres, dic, preferidos]);

  if (!nombres.length) return null;
  const cubierto = res.falta.p < 3 && res.falta.c < 8 && res.falta.g < 3;
  if (!res.combos.length && !cubierto) return null;
  return (
    <div className="panel mb-8">
      <div className="section-label">🎯 Combos con lo que más comés</div>
      {cubierto
        ? <div className="t-xs soft">✓ Con lo que llevás ya cubrís este plato.</div>
        : <div className="stack">
            {res.combos.map((cb, n) => (
              <ComboCard key={n} combo={cb} titulo={TITULOS[n]} textoBoton="＋ Comí esto"
                onAgregar={() => extrasDeCombo(cb, id).forEach((e) => dia.addExtra(e.key, e.nombre, e.vals))} />
            ))}
          </div>}
      {!cubierto && <div className="t-xs muted mt-6">Armados con lo que más agregaste. Si no tenés uno, probá otra opción o buscá abajo. Después podés cambiar cantidades con ✎.</div>}
    </div>
  );
}
