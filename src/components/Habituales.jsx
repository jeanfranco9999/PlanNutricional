// ⭐ "Lo que sueles comer": paso 1 de cada comida. Son TUS comidas completas de días anteriores
// (opción del plan + lo marcado + extras), con las cantidades adaptadas a lo que pide esa comida. un toque y queda todo registrado.
import { useMemo } from "react";
import { comidasHabituales, adaptarHabitual, metaDeComida } from "../lib/comidaHabitual.js";
import { nombreDeClave } from "../lib/comidas.js";
import { parseCantidad } from "../lib/macros.js";
import { useDia } from "../state/dia.jsx";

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
  const lista = useMemo(() => comidasHabituales(dia.dias, id, { n: 3 }).map((h) => adaptarHabitual(h, meta, baseDeFila)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dia.dias, id, meta, opciones]);
  if (!lista.length) return null;

  const aplicar = (h) => {
    const labels = h.labels.filter((l) => opciones.some((o) => o.label === l));
    if (labels.length) dia.setEleccion(id, labels);
    dia.setMarcas(h.filas.map((f) => ({ key: f.key, vals: f.vals })), true);
    h.filas.forEach((f) => { if (f.cant !== undefined) dia.setCantidad(f.key.replace("::", "__"), f.cant); });
    h.extras.forEach((e) => dia.addExtra(e.key, e.nombre, e.vals));
  };

  return (
    <div className="habituales mb-8">
      <div className="section-label">⭐ Lo que sueles comer · un toque y listo</div>
      {lista.map((h) => {
        const t = h.total;
        const partes = [
          ...h.labels.map((l) => { const o = opciones.find((x) => x.label === l); return o ? `${o.emoji} ${l}` : l; }),
          ...h.extras.map((e) => nombreDeClave(e.key)),
        ];
        return (
          <button key={h.labels.join("+") + h.extras.map((e) => e.key).join("|")} className="habitual" onClick={() => aplicar(h)} style={{ borderColor: color }}>
            <span className="habitual-nombre">{partes.join(" + ")}</span>
            <span className="habitual-info">{t.p}g P · {t.k} kcal · {h.veces === 1 ? "1 vez" : `${h.veces} veces`}</span>
            <span className="habitual-info">Esta comida pide ~{meta.p}g P · {meta.k} kcal{Math.abs(h.factor - 1) > 0.05 ? " · cantidades ajustadas" : ""}</span>
          </button>
        );
      })}
    </div>
  );
}
