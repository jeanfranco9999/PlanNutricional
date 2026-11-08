// "Calculá tu plato con los ingredientes que tenés": arma un plato libre y lo compara con la meta.
import { h, useState } from "../lib/react.js";
import { V, Z, N, A } from "../lib/theme.js";
import { porCantidad, sumar } from "../lib/macros.js";
import { INGREDIENTES_CAT, CATEGORIAS, COMPLEMENTOS_PROT, ingredientePorLabel } from "../data/catalogo.js";
import { Desplegable, TabsCategoria, Barra, InputCantidad } from "./ui.js";

/** meta = macros objetivo del plato { p, c, g, k }. */
export function CalcIngredientes({ meta }) {
  return h(Desplegable, { titulo: "🇵🇪 Calculá tu plato con los ingredientes que tenés", color: N },
    h(Contenido, { meta }),
  );
}

function cantidadDefecto(ing) {
  if (ing.porUnidad) return 1;
  const cat = CATEGORIAS.find((c) => INGREDIENTES_CAT[c.key].includes(ing));
  return cat ? cat.defecto : 100;
}

/** Texto de macros de referencia: por unidad si se cuenta en unidades, si no por 100 g. */
function refMacros(ing) {
  if (ing.porUnidad) { const m = porCantidad(ing, 1); return `${m.p}g P · ${m.c}g C · ${m.k} kcal /und`; }
  return `${ing.p}g P · ${ing.c}g C · ${ing.k} kcal /100g`;
}

function Contenido({ meta }) {
  const [ingrs, setIngrs] = useState([]); // [{ ing, cant }]
  const [catTab, setCatTab] = useState("proteina");

  const filas = ingrs.map(({ ing, cant }) => ({ ing, cant, m: porCantidad(ing, cant) }));
  const total = sumar(filas.map((f) => f.m));
  const faltaP = Math.max(0, meta.p - total.p);
  const okP = total.p >= meta.p * 0.9;
  const tiene = (label) => ingrs.some((x) => x.ing.label === label);

  const agregar = (ing, cant) => setIngrs((prev) =>
    prev.some((x) => x.ing.label === ing.label)
      ? prev.map((x) => (x.ing.label === ing.label ? { ...x, cant: x.cant + cant } : x))
      : [...prev, { ing, cant }]);
  const addIng = (ing) => { if (!tiene(ing.label)) agregar(ing, cantidadDefecto(ing)); };
  const updateCant = (label, v) => setIngrs((prev) => prev.map((x) => (x.ing.label === label ? { ...x, cant: Math.max(0, Number(v) || 0) } : x)));
  const removeIng = (label) => setIngrs((prev) => prev.filter((x) => x.ing.label !== label));

  /** Cantidad de un complemento para cubrir lo que falta de proteína. */
  const cantComplemento = (ing) => {
    const pUnidad = porCantidad(ing, ing.porUnidad ? 1 : 100).p;
    return ing.porUnidad ? Math.max(1, Math.ceil(faltaP / pUnidad)) : Math.ceil((faltaP / ing.p) * 100);
  };

  return h("div", null,
    h("div", { style: { fontSize: 10, color: "#666", marginBottom: 10, lineHeight: 1.6 } },
      "Meta del plato: ",
      h("span", { style: { color: V, fontWeight: 700 } }, meta.p + "g P"), " · ",
      h("span", { style: { color: Z, fontWeight: 700 } }, meta.c + "g C"), " · ",
      h("span", { style: { color: N, fontWeight: 700 } }, meta.g + "g G"), " · ",
      h("span", { style: { color: A, fontWeight: 700 } }, meta.k + " kcal"),
      " — Marcá lo que vas a comer y ajustá la cantidad.",
    ),

    h(TabsCategoria, { activa: catTab, onChange: setCatTab }),

    h("div", { className: "grid-auto", style: { marginBottom: 10 } },
      INGREDIENTES_CAT[catTab].map((ing) => {
        const ya = tiene(ing.label);
        return h("button", {
          key: ing.label, onClick: () => addIng(ing), "aria-pressed": ya,
          style: { padding: 8, borderRadius: 8, border: `1px solid ${ya ? N : "#2a2a2a"}`,
            background: ya ? "rgba(224,122,80,.1)" : "#1a1a1a", textAlign: "left", opacity: ya ? 0.75 : 1 },
        },
          h("div", { style: { fontSize: 12, color: ya ? N : "#ccc" } }, ing.emoji + " " + ing.label),
          h("div", { style: { fontSize: 9, color: "#666", marginTop: 2 } }, refMacros(ing)),
          ya && h("div", { style: { fontSize: 9, color: N, marginTop: 1 } }, "✓ Agregado"),
        );
      }),
    ),

    filas.length > 0 && h("div", { style: { background: "#1a1a1a", borderRadius: 10, padding: "10px 12px", marginBottom: 10 } },
      h("div", { className: "label-caps", style: { marginBottom: 8 } }, "Tu plato — editá las cantidades"),
      filas.map(({ ing, cant, m }) =>
        h("div", { key: ing.label, style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 6, paddingBottom: 6, borderBottom: "1px solid #222" } },
          h("span", { style: { fontSize: 14, minWidth: 20 } }, ing.emoji),
          h("div", { style: { flex: 1, minWidth: 0 } },
            h("div", { style: { fontSize: 11, color: "#ccc", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, ing.label),
            h("div", { style: { fontSize: 10, color: V } }, m.p + "g prot · " + m.k + " kcal"),
          ),
          h(InputCantidad, {
            value: cant === 0 ? "" : cant, unidad: ing.porUnidad ? "und" : "g", min: ing.porUnidad ? 1 : 10,
            ariaLabel: "Cantidad de " + ing.label, onChange: (v) => updateCant(ing.label, v),
          }),
          h("button", { className: "btn-x", "aria-label": "Quitar " + ing.label, onClick: () => removeIng(ing.label) }, "✕"),
        ),
      ),
    ),

    filas.length > 0 && h("div", { style: {
      background: okP ? "rgba(157,188,110,.1)" : "rgba(239,192,67,.08)",
      border: `1px solid ${okP ? "rgba(157,188,110,.3)" : "rgba(239,192,67,.3)"}`,
      borderRadius: 10, padding: "12px 13px",
    } },
      h(Comparativa, { total, meta }),
      okP
        ? h("div", { style: { fontSize: 11, color: V, lineHeight: 1.6 } }, `✅ ¡Perfecto! Cubrís los ${meta.p}g de proteína meta con lo que tenés.`)
        : h("div", null,
            h("div", { style: { fontSize: 11, color: A, lineHeight: 1.6, marginBottom: 8 } },
              "⚠️ Faltan ", h("strong", null, faltaP + "g de proteína"), " para llegar a la meta. Complementá con alguno de estos:"),
            h("div", { className: "grid-auto" },
              COMPLEMENTOS_PROT.map((comp) => {
                const ing = ingredientePorLabel(comp.ref);
                if (!ing) return null;
                const cant = cantComplemento(ing);
                const ya = tiene(ing.label);
                return h("button", {
                  key: comp.label, onClick: () => agregar(ing, cant),
                  style: { background: ya ? "rgba(157,188,110,.12)" : "#1a1a1a", borderRadius: 8, padding: "8px 9px",
                    border: `1px solid ${ya ? "rgba(157,188,110,.4)" : "#2a2a2a"}`, textAlign: "left" },
                },
                  h("div", { style: { fontSize: 12, color: ya ? V : "#ddd" } }, comp.emoji + " " + comp.label),
                  h("div", { style: { fontSize: 11, fontWeight: 700, color: V, marginTop: 2 } },
                    ing.porUnidad ? `${cant} huevo${cant > 1 ? "s" : ""} (${cant * ing.porUnidad}g)` : cant + "g"),
                  h("div", { style: { fontSize: 9, color: ya ? "#5a7a3a" : "#666", marginTop: 2, lineHeight: 1.4 } }, ya ? "✓ Agregado al plato" : comp.nota),
                );
              }),
            ),
          ),
    ),

    filas.length === 0 && h("div", { style: { textAlign: "center", fontSize: 11, color: "#555", padding: "8px 0" } }, "↑ Elegí los ingredientes que tenés en el plato"),
  );
}

function Comparativa({ total, meta }) {
  const fila = { display: "grid", gridTemplateColumns: "1fr auto auto", gap: "4px 10px", alignItems: "center" };
  return h("div", { style: { marginBottom: 10 } },
    h("div", { style: { ...fila, marginBottom: 4 } },
      h("span", { className: "label-caps" }, "Macro"),
      h("span", { className: "label-caps", style: { textAlign: "right" } }, "Tu plato"),
      h("span", { className: "label-caps", style: { textAlign: "right" } }, "Meta"),
    ),
    [["Proteína", "p", V, "g"], ["Carbos", "c", Z, "g"], ["Grasa", "g", N, "g"], ["Calorías", "k", A, "kcal"]].map(([label, k, color, unit]) => {
      const pct = meta[k] > 0 ? Math.round((total[k] / meta[k]) * 100) : 100;
      const ok = total[k] >= meta[k] * 0.9;
      return h("div", { key: k, style: { ...fila, padding: "5px 0", borderBottom: "1px solid #222" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
          h(Barra, { pct, color, ancho: 40 }),
          h("span", { style: { fontSize: 10, color: "#aaa" } }, label),
        ),
        h("span", { style: { fontSize: 11, fontWeight: 700, color: ok ? color : A, textAlign: "right" } }, total[k] + unit),
        h("span", { style: { fontSize: 10, color: "#666", textAlign: "right" } }, meta[k] + unit),
      );
    }),
  );
}
