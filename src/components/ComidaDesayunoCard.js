// Desayuno combinable: se pueden elegir VARIAS opciones a la vez y se suman.
// Se usa para comidas con `esDesayuno: true` en los datos del plan.
import { h, useState } from "../lib/react.js";
import { V, Z, N, A, alpha } from "../lib/theme.js";
import { sumar } from "../lib/macros.js";
import { useDia } from "../state/dia.js";
import { TablaIngr } from "./TablaIngr.js";
import { BarrasComida } from "./BarrasComida.js";
import { AgregarExtra } from "./AgregarExtra.js";
import { Chips, CabeceraComida } from "./ui.js";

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

  return h("article", { className: "card card-wide" },
    h(CabeceraComida, { c }),

    h("div", { style: { padding: "10px 12px 0" } },
      h("div", { className: "label-caps", style: { marginBottom: 7, color: "#666" } }, "Elegí una o varias opciones — se combinan automáticamente"),
      h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 } },
        c.opciones.map((o) => {
          const on = sel.has(o.label);
          return h("button", {
            key: o.label, onClick: () => toggleOp(o.label), "aria-pressed": on,
            style: { display: "flex", alignItems: "center", gap: 5, padding: "8px 12px", borderRadius: 20,
              border: `1px solid ${on ? c.color : "#2a2a2a"}`, background: on ? alpha(c.color, 0.15) : "#111", transition: "all .15s" },
          },
            h("span", { style: { fontSize: 15 } }, o.emoji),
            h("span", { style: { fontSize: 11, color: on ? "#f4efe6" : "#777", fontWeight: on ? 600 : 400 } }, o.label),
            on && h("span", { style: { fontSize: 9, color: c.color } }, "✓"),
          );
        }),
      ),
    ),

    // En pantallas anchas las opciones elegidas se muestran lado a lado.
    h("div", { className: "desayuno-ops", style: { margin: "0 12px 10px" } },
      opsSel.map((op) => {
        const cId = `${baseId}-${op.label}`;
        return h("div", { key: op.label, style: { background: "#111", borderRadius: 10, padding: "10px 12px", border: "1px solid #222", minWidth: 0 } },
          h("div", { style: { fontSize: 9, color: c.color, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 } }, op.emoji + " " + op.label + " — ingredientes"),
          h(TablaIngr, { rows: op.plato, comidaId: cId + "-plato" }),
          op.batido && h("div", { style: { fontSize: 9, color: Z, letterSpacing: 1, textTransform: "uppercase", margin: "8px 0 5px" } }, "🥤 Batido"),
          op.batido && h(TablaIngr, { rows: op.batido, comidaId: cId + "-batido" }),
          h("div", { style: { fontSize: 10, color: "#666", marginTop: 6, lineHeight: 1.5 } }, op.nota),
        );
      }),
    ),

    h("div", { style: { padding: "0 12px 13px" } },
      h(AgregarExtra, { comidaId: baseId }),
      h(BarrasComida, { comidaId: baseId, meta: total }),
      h("div", { style: { marginTop: 10 } },
        sel.size > 1 && h("div", { style: { fontSize: 9, color: c.color, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 } },
          "🔀 Combinación: " + [...sel].join(" + ")),
        h("div", { style: {
          background: okP ? "rgba(157,188,110,.08)" : "rgba(239,192,67,.06)",
          border: `1px solid ${okP ? "rgba(157,188,110,.25)" : "rgba(239,192,67,.2)"}`,
          borderRadius: 10, padding: "10px 12px",
        } },
          h(Chips, { fondo: "#1a1a1a", items: [["Prot:", total.p + "g", V], ["Carbos:", total.c + "g", Z], ["Grasa:", total.g + "g", N], ["Kcal:", total.k, A]] }),
          h("div", { style: { fontSize: 10, color: okP ? V : A, marginTop: 6 } },
            okP ? "✅ Meta de proteína alcanzada"
                : `⚠️ Faltan ${metaP - total.p}g de proteína para llegar a la meta (${metaP}g). Agregá otra opción o combiná.`),
        ),
      ),
    ),
  );
}
