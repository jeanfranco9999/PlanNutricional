// ⭐ "Lo que sueles comer": paso 1 de cada comida. Son TUS comidas completas de días anteriores
// (opción del plan + lo marcado + extras), con las cantidades adaptadas a lo que pide esa comida. un toque y queda todo registrado.
import { useMemo } from "react";
import { comidasHabituales, adaptarHabitual, metaDeComida } from "../lib/comidaHabitual.js";
import { nombreDeClave } from "../lib/comidas.js";
import { parseCantidad } from "../lib/macros.js";
import { armarCombos, extrasDeCombo, poolDeCombos } from "../lib/combo.js";
import { evaluarCombo } from "../lib/combinar.js";
import { INGREDIENTES_CAT, CATALOGO_BASE } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { usePreferidos } from "./Combos.jsx";

const POOL = poolDeCombos({ plan: INGREDIENTES_CAT, base: CATALOGO_BASE });
const ajusta = (v, meta) => ({ p: Math.max(0, meta.p - v.p), c: Math.max(0, meta.c - v.c), g: Math.max(0, meta.g - v.g), k: Math.max(0, meta.k - v.k) });

export function Habituales({ c, id, opciones, color }) {
  const dia = useDia();
  const meta = useMemo(() => metaDeComida(c, dia.act), [c, dia.act]);
  // Cantidad que dice el plan para una fila que no editaste (para poder escalarla).
  const baseDeFila = (key) => {
    const [pre, ing] = key.split("::");
    for (const o of opciones) for (const [sufijo, rows] of [["plato", o.plato], ["batido", o.batido || []]]) {
      if (pre === `${id}-${o.label}-${sufijo}`) { const r = rows.find((x) => x.ing === ing); if (r) return parseCantidad(r.cant).valor; }
    }
    return null;
  };
  const preferidos = usePreferidos();
  // Si tu comida habitual queda corta de proteína o carbos, sugiere 1–2 alimentos tuyos para completar.
  const lista = useMemo(() => comidasHabituales(dia.dias, id, { n: 3 }).map((h) => adaptarHabitual(h, meta, baseDeFila)).map((h) => {
    const falta = ajusta(h.total, meta);
    const nombres = [...h.filas.map((f) => nombreDeClave(f.key)), ...h.extras.map((e) => nombreDeClave(e.key))];
    const faltaUtil = { ...falta, g: 0 }; // la grasa no se completa: ya viene de lo que comés
    const [cb] = falta.p >= 8 || falta.c >= 20
      ? armarCombos(faltaUtil, { pool: POOL.filter((x) => !nombres.includes(x.ref.nombre)), preferidos, n: 1, maxItems: 2, evaluar: (ns) => evaluarCombo(ns, nombres) })
      : [];
    return { ...h, completar: cb || null };
  }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dia.dias, id, meta, opciones, preferidos]);
  if (!lista.length) return null;

  const aplicar = (h) => {
    const labels = h.labels.filter((l) => opciones.some((o) => o.label === l));
    if (labels.length) dia.setEleccion(id, labels);
    dia.setMarcas(h.filas.map((f) => ({ key: f.key, vals: f.vals })), true);
    h.filas.forEach((f) => { if (f.cant !== undefined) dia.setCantidad(f.key.replace("::", "__"), f.cant); });
    h.extras.forEach((e) => dia.addExtra(e.key, e.nombre, e.vals));
    if (h.completar) extrasDeCombo(h.completar, id).forEach((e) => dia.addExtra(e.key, e.nombre, e.vals));
  };

  return (
    <div className="habituales mb-8">
      <div className="section-label">⭐ Lo que sueles comer · un toque y listo</div>
      {lista.map((h) => {
        const t = h.completar ? { p: Math.round(h.total.p + h.completar.total.p), k: Math.round(h.total.k + h.completar.total.k) } : h.total;
        const partes = [
          ...h.labels.map((l) => { const o = opciones.find((x) => x.label === l); return o ? `${o.emoji} ${l}` : l; }),
          ...h.extras.map((e) => nombreDeClave(e.key)),
        ];
        return (
          <button key={h.labels.join("+") + h.extras.map((e) => e.key).join("|")} className="habitual" onClick={() => aplicar(h)} style={{ borderColor: color }}>
            <span className="habitual-nombre">{partes.join(" + ")}</span>
            <span className="habitual-info">{t.p}g P · {t.k} kcal · {h.veces === 1 ? "1 vez" : `${h.veces} veces`}</span>
            {h.completar && <span className="habitual-info" style={{ color: "var(--fg2)" }}>＋ Para completar: {h.completar.items.map((i) => `${i.texto} ${i.ref.nombre}`).join(" + ")}</span>}
            <span className="habitual-info">Esta comida pide ~{meta.p}g P · {meta.k} kcal{Math.abs(h.factor - 1) > 0.05 ? " · cantidades ajustadas" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}
