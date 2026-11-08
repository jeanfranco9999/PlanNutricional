// Tarjeta de una comida con pestañas de opciones (Pollo / Huevo / Atún...): se elige UNA.
import { h, useState } from "../lib/react.js";
import { Z, V, N, A } from "../lib/theme.js";
import { sumar } from "../lib/macros.js";
import { useDia } from "../state/dia.js";
import { TablaIngr } from "./TablaIngr.js";
import { BarrasComida } from "./BarrasComida.js";
import { AgregarExtra } from "./AgregarExtra.js";
import { CalcPollo } from "./CalcPollo.js";
import { CalcIngredientes } from "./CalcIngredientes.js";
import { Nota, Chips, CabeceraComida } from "./ui.js";

const subtitulo = (texto, color, margin = "0 0 6px") =>
  h("div", { style: { fontSize: 9, letterSpacing: 2, textTransform: "uppercase", color, margin } }, texto);

export function ComidaCard({ c }) {
  const { modo } = useDia();
  const [tab, setTab] = useState(0);
  const op = c.opciones[tab];
  const meta = sumar(op.batido ? [...op.plato, ...op.batido] : op.plato);
  const cId = `${modo}:c${c.num}-${op.label}`;

  return h("article", { className: "card" },
    h(CabeceraComida, { c }),
    h("div", { role: "tablist", style: { display: "flex", borderBottom: "1px solid #2a2a2a", overflowX: "auto" } },
      c.opciones.map((o, i) =>
        h("button", {
          key: o.label, role: "tab", "aria-selected": i === tab, onClick: () => setTab(i),
          style: { flex: "1 0 auto", minWidth: 64, padding: "9px 6px", border: "none", background: "transparent",
            borderBottom: `2px solid ${i === tab ? c.color : "transparent"}`, marginBottom: -1 },
        },
          h("div", { style: { fontSize: 15 } }, o.emoji),
          h("div", { style: { fontSize: 9, textTransform: "uppercase", letterSpacing: 0.6, color: i === tab ? "#f4efe6" : "#666", marginTop: 1 } }, o.label),
        ),
      ),
    ),
    h("div", { style: { padding: "12px 13px 13px" } },
      op.batido
        ? h("div", null,
            subtitulo("🍳 Plato principal", c.color),
            h(TablaIngr, { rows: op.plato, comidaId: cId + "-plato" }),
            subtitulo("🥤 Batido acompañamiento", Z, "10px 0 6px"),
            h(TablaIngr, { rows: op.batido, comidaId: cId + "-batido" }),
            h("div", { style: { marginTop: 8 } },
              h(Chips, { items: [["Prot:", meta.p + "g", V], ["Carbos:", meta.c + "g", Z], ["Grasa:", meta.g + "g", N], ["Total:", meta.k + " kcal", A]] })),
          )
        : h(TablaIngr, { rows: op.plato, comidaId: cId + "-plato" }),
      h(Nota, { texto: op.nota, tipo: op.tipo }),
      op.metaPollo && h(CalcPollo, { metaProt: op.metaPollo }),
      c.metaP && h(CalcIngredientes, { meta }),
      h(BarrasComida, { comidaId: cId, meta }),
      h(AgregarExtra, { comidaId: cId }),
    ),
  );
}
