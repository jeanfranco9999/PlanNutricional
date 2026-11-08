// Tabla de ingredientes de una opción: checkbox "lo comí", cantidad editable y macros.
import { h } from "../lib/react.js";
import { V, Z, N, A } from "../lib/theme.js";
import { macrosFila, unidadFila, sumar } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.js";

/** rows = filas del plan; comidaId = id con namespace (ej. "A:c3-Pollo-plato"). */
export function TablaIngr({ rows, comidaId }) {
  const dia = useDia();
  const keyFila = (r) => comidaId + "::" + r.ing;
  const keyCant = (r) => comidaId + "__" + r.ing;
  const macrosDe = (r, v) => macrosFila(r, v, INGREDIENTES_CAT);

  const rowMacros = rows.map((r) => macrosDe(r, dia.cantidades[keyCant(r)]));
  const t = sumar(rowMacros);

  function cambiarCantidad(r, v) {
    dia.setCantidad(keyCant(r), v);
    // Si la fila ya está marcada, el tracker debe reflejar la nueva cantidad
    // (incluido volver a la original si se borra el input).
    if (dia.checked[keyFila(r)]) dia.updateMacro(keyFila(r), macrosDe(r, v));
  }

  return h("div", { className: "table-wrap" },
    h("table", null,
      h("thead", null,
        h("tr", { style: { borderBottom: "1px solid #2a2a2a" } },
          h("th", { style: { width: 28 } }, h("span", { className: "sr-only" }, "Comido")),
          h("th", { className: "th-left" }, "Ingrediente"),
          h("th", { className: "th-left", style: { minWidth: 70 } }, "Cantidad"),
          h("th", null, "P"), h("th", null, "C"), h("th", null, "G"), h("th", null, "Kcal"),
        ),
      ),
      h("tbody", null,
        rows.map((r, i) => {
          const key = keyFila(r);
          const checked = !!dia.checked[key];
          const m = rowMacros[i];
          const val = dia.cantidades[keyCant(r)] ?? "";
          return h("tr", { key: i, style: { borderBottom: "1px solid #1a1a1a", opacity: checked ? 1 : 0.55, transition: "opacity .15s" } },
            h("td", null,
              h("button", {
                className: "check", role: "checkbox", "aria-checked": checked,
                "aria-label": "Marcar " + r.ing + " como comido",
                onClick: () => dia.toggle(key, m),
                style: { border: `1.5px solid ${checked ? V : "#444"}`, background: checked ? "rgba(157,188,110,.25)" : "transparent", color: V },
              }, checked ? "✓" : ""),
            ),
            h("td", { className: "td-ing", style: { color: checked ? "#f4efe6" : "#999" } }, r.ing),
            h("td", { className: "td-cant" },
              h(InputFila, { r, val, onChange: (v) => cambiarCantidad(r, v) }),
            ),
            h("td", { className: "td-p" }, m.p + "g"), h("td", { className: "td-c" }, m.c + "g"),
            h("td", { className: "td-g" }, m.g + "g"), h("td", { className: "td-k" }, m.k),
          );
        }),
        h("tr", { className: "total-row", style: { borderTop: "1px solid #333" } },
          h("td", null),
          h("td", { colSpan: 2, className: "td-total" }, "Total"),
          h("td", { style: { color: V } }, t.p + "g"),
          h("td", { style: { color: Z } }, t.c + "g"),
          h("td", { style: { color: N } }, t.g + "g"),
          h("td", { style: { color: A } }, t.k),
        ),
      ),
    ),
  );
}

function InputFila({ r, val, onChange }) {
  const unidad = unidadFila(r);
  return h("div", null,
    h("div", { style: { display: "flex", alignItems: "center", gap: 3 } },
      h("input", {
        type: "number", inputMode: "decimal", className: "num-input", min: 0, step: unidad === "und" ? 1 : 10,
        value: val, placeholder: "—", "aria-label": "Cantidad de " + r.ing + " (" + unidad + ")",
        onFocus: (e) => e.target.select(),
        onChange: (e) => onChange(e.target.value),
        style: val ? undefined : { borderColor: "#252525" },
      }),
      h("span", { style: { fontSize: 9, color: "#555" } }, unidad),
    ),
    // La cantidad original del plan se muestra debajo, completa (antes quedaba
    // truncada como placeholder dentro del input).
    h("div", { style: { fontSize: 9, color: val ? "#444" : "#777", marginTop: 2, lineHeight: 1.3 } }, r.cant),
  );
}
