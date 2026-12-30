// 🎯 "Lo que sueles comer": arriba de los extras sueltos en el paso 3 de cada comida.
// 1) Lo que REALMENTE agregaste juntos en esta comida otros días (lib/menuHabitual.js), con tus cantidades de la última vez.
// 2) Solo si todavía no hay historial: combos armados con tus alimentos más usados para cerrar lo que falta (como "Con lo que tengo").
// "Comí esto" los suma como extras de la comida.
import { useMemo } from "react";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { PLANES } from "../data/planes.js";
import { construirDiccionario } from "../lib/texto.js";
import { extrasDeCombo, masUsados } from "../lib/combo.js";
import { historialDeUso } from "../lib/recomendar.js";
import { metaDeComida, armarComida, buscarRef } from "../lib/armar.js";
import { consumidoComida, nombreDeClave } from "../lib/comidas.js";
import { perteneceA } from "../lib/macros.js";
import { platosHabituales, cantidadDeNombre } from "../lib/menuHabitual.js";
import { lsGet } from "../lib/storage.js";
import { useDia } from "../state/dia.jsx";
import { ComboCard, usePreferidos } from "./Combos.jsx";

const TITULOS = ["La que mejor cierra", "Opción B", "Opción C"];
const suma = (xs) => xs.reduce((a, v) => ({ p: a.p + v.p, c: a.c + v.c, g: a.g + v.g, k: a.k + v.k }), { p: 0, c: 0, g: 0, k: 0 });
const veces = (n) => (n === 1 ? "1 vez" : `${n} veces`);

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

  // Lo que sueles comer en ESTA comida (sin ofrecer lo que ya agregaste hoy: se sumaría el doble).
  const habituales = useMemo(() => platosHabituales(dia.dias, id, { n: 4 })
    .filter((h) => !h.extras.every((e) => (dia.extras || []).some((x) => x.key === e.key))).slice(0, 3), [dia.dias, id, dia.extras]);
  const falta = { p: meta.p - ya.p, c: meta.c - ya.c, g: meta.g - ya.g, k: meta.k - ya.k };
  const comoCombo = (h) => {
    const total = suma(h.extras.map((e) => e.vals));
    const diff = { p: total.p - falta.p, c: total.c - falta.c, g: total.g - falta.g, k: total.k - falta.k };
    return {
      items: h.extras.map((e) => { const nombre = nombreDeClave(e.key); return { nombre, texto: cantidadDeNombre(e.nombre), ref: { emoji: buscarRef(dic, nombre)?.emoji } }; }),
      total: { ...total, k: Math.round(total.k) }, diff, exacto: Math.abs(diff.p) <= 3 && Math.abs(diff.c) <= 4 && Math.abs(diff.g) <= 2,
    };
  };
  if (habituales.length) {
    return (
      <div className="panel mb-8">
        <div className="section-label">🎯 Lo que sueles comer en esta comida</div>
        <div className="stack">
          {habituales.map((h, n) => (
            <ComboCard key={h.extras.map((e) => e.key).join("|")} combo={comoCombo(h)} titulo={`${n === 0 ? "Lo que más repetís" : "Otra que solés comer"} · ${veces(h.veces)}`} textoBoton="＋ Comí esto"
              onAgregar={() => h.extras.forEach((e) => dia.addExtra(e.key, e.nombre, e.vals))} />
          ))}
        </div>
        <div className="t-xs muted mt-6">Con tus cantidades de la última vez. Después podés cambiarlas con ✎.</div>
      </div>
    );
  }

  if (!nombres.length) return null;
  const cubierto = res.falta.p < 3 && res.falta.c < 8 && res.falta.g < 3;
  if (!res.combos.length && !cubierto) return null;
  return (
    <div className="panel mb-8">
      <div className="section-label">🎯 Combos con lo que más agregás</div>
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
