// Desayuno combinable: se pueden elegir VARIAS opciones a la vez y se suman.
// Se usa para comidas con `esDesayuno: true` en los datos del plan.
import { useState } from "react";
import { V, Z, N, A, alpha } from "../lib/theme.js";
import { sumar } from "../lib/macros.js";
import { useDia } from "../state/dia.jsx";
import { TablaIngr } from "./TablaIngr.jsx";
import { BarrasComida } from "./BarrasComida.jsx";
import { AgregarExtra } from "./AgregarExtra.jsx";
import { Chips, CabeceraComida } from "./ui.jsx";

export function ComidaDesayunoCard({ c }) {
  const { modo } = useDia();
  const [sel, setSel] = useState(() => new Set([c.opciones[0].label]));
  const baseId = `${modo}:d${c.num}`;

  function toggleOp(label) {
    setSel((prev) => {
      const next = new Set(prev);
      if (next.has(label)) { if (next.size > 1) next.delete(label); } else next.add(label);
      return next;
    });
  }

  const opsSel = c.opciones.filter((o) => sel.has(o.label));
  const total = sumar(opsSel.flatMap((op) => (op.batido ? [...op.plato, ...op.batido] : op.plato)));
  const metaP = c.metaP || 70;
  const okP = total.p >= metaP * 0.9;

  return (
    <article className="card card-wide">
      <CabeceraComida c={c} kcal={total.k} />

      <div style={{ padding: "10px 12px 0" }}>
        <div className="caps mb-8">Elegí una o varias opciones — se combinan automáticamente</div>
        <div className="pills mb-10">
          {c.opciones.map((o) => {
            const on = sel.has(o.label);
            return (
              <button
                key={o.label} className="pill" aria-pressed={on} onClick={() => toggleOp(o.label)}
                style={on ? { borderColor: c.color, background: alpha(c.color, 0.15) } : undefined}
              >
                <span style={{ fontSize: 16 }}>{o.emoji}</span>
                <span>{o.label}</span>
                {on && <span style={{ color: c.color }}>✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* En pantallas anchas las opciones elegidas se muestran lado a lado. */}
      <div className="desayuno-ops" style={{ margin: "0 12px 10px" }}>
        {opsSel.map((op) => {
          const cId = `${baseId}-${op.label}`;
          return (
            <div key={op.label} className="subpanel">
              <div className="section-label" style={{ color: c.color }}>{op.emoji} {op.label} — ingredientes</div>
              <TablaIngr rows={op.plato} comidaId={cId + "-plato"} />
              {op.batido && (
                <>
                  <div className="section-label spaced" style={{ color: Z }}>🥤 Batido</div>
                  <TablaIngr rows={op.batido} comidaId={cId + "-batido"} />
                </>
              )}
              <div className="t-sm muted mt-6" style={{ lineHeight: 1.5 }}>{op.nota}</div>
            </div>
          );
        })}
      </div>

      <div style={{ padding: "0 12px 13px" }}>
        <AgregarExtra comidaId={baseId} />
        <BarrasComida comidaId={baseId} meta={total} />
        <div className="mt-10">
          {sel.size > 1 && <div className="caps mb-6" style={{ color: c.color }}>🔀 Combinación: {[...sel].join(" + ")}</div>}
          <div className="summary" style={{
            background: okP ? "rgba(157,188,110,.08)" : "rgba(239,192,67,.06)",
            borderColor: okP ? "rgba(157,188,110,.25)" : "rgba(239,192,67,.2)",
          }}>
            <Chips fondo="var(--bg4)" items={[["Prot:", total.p + "g", V], ["Carbos:", total.c + "g", Z], ["Grasa:", total.g + "g", N], ["Kcal:", total.k, A]]} />
            <div className="t-sm mt-6" style={{ color: okP ? V : A }}>
              {okP ? "✅ Meta de proteína alcanzada"
                : `⚠️ Faltan ${metaP - total.p}g de proteína para llegar a la meta (${metaP}g). Agregá otra opción o combiná.`}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
