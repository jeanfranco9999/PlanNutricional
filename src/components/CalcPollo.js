// "¿No tenés pechuga?": cuántos gramos de otra parte del pollo dan la misma proteína.
import { h, useState } from "../lib/react.js";
import { V, A } from "../lib/theme.js";
import { PARTES_POLLO } from "../data/catalogo.js";
import { Desplegable } from "./ui.js";

export function CalcPollo({ metaProt }) {
  return h(Desplegable, { titulo: "🔄 ¿No tenés pechuga? Calculá tu parte de pollo", color: A },
    h(Contenido, { metaProt }),
  );
}

function Contenido({ metaProt }) {
  const [parte, setParte] = useState(null);
  const gramos = parte ? Math.round((metaProt / parte.pPor100) * 100) : null;

  return h("div", null,
    h("div", { style: { fontSize: 10, color: "#666", marginBottom: 8 } },
      "Meta: ", h("span", { style: { color: V, fontWeight: 700 } }, metaProt + "g de proteína"), " — Elegí la parte que tenés:"),
    h("div", { className: "grid-auto", style: { gap: 6, marginBottom: 10 } },
      PARTES_POLLO.map((p) => {
        const on = parte && parte.label === p.label;
        return h("button", {
          key: p.label, onClick: () => setParte(p), "aria-pressed": !!on,
          style: { padding: "8px 6px", borderRadius: 8, border: `1px solid ${on ? V : "#2a2a2a"}`, background: on ? "rgba(157,188,110,.15)" : "#1a1a1a", textAlign: "left" },
        },
          h("div", { style: { fontSize: 12, color: on ? V : "#ccc" } }, p.emoji + " " + p.label),
          h("div", { style: { fontSize: 10, color: "#666", marginTop: 2 } }, `${p.pPor100}g P · ${p.gPor100}g G · ${p.kPor100} kcal /100g`),
        );
      }),
    ),
    parte
      ? h("div", { style: { background: "rgba(157,188,110,.1)", border: "1px solid rgba(157,188,110,.3)", borderRadius: 10, padding: "12px 14px", textAlign: "center" } },
          h("div", { style: { fontSize: 11, color: "#888", marginBottom: 4 } },
            `Para ${metaProt}g de proteína con `, h("strong", { style: { color: "#ddd" } }, parte.emoji + " " + parte.label), ":"),
          h("div", { style: { fontSize: 36, fontWeight: 900, color: V, lineHeight: 1 } }, gramos + "g"),
          h("div", { style: { fontSize: 11, color: "#777", marginTop: 4 } },
            `${Math.round((gramos / 100) * parte.kPor100)} kcal · ${Math.round((gramos / 100) * parte.gPor100)}g grasa · ${metaProt}g proteína ✓`),
          parte.label !== "Pechuga sin piel" && h("div", { style: { fontSize: 10, color: "#666", marginTop: 6, borderTop: "1px solid #222", paddingTop: 6 } },
            `Equivale a ${Math.round((metaProt / 23) * 100)}g de pechuga sin piel`),
        )
      : h("div", { style: { textAlign: "center", fontSize: 11, color: "#555", padding: "8px 0" } }, "↑ Tocá la parte que tenés disponible"),
  );
}
