// Tabla de ingredientes de una opción: checkbox "lo comí", cantidad editable y macros.
import { V, Z, N, A } from "../lib/theme.js";
import { macrosFila, unidadFila, sumar } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { InputCantidad } from "./ui.jsx";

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
    // Si la fila ya está marcada, el tracker refleja la nueva cantidad
    // (incluido volver a la original si se borra el input).
    if (dia.checked[keyFila(r)]) dia.updateMacro(keyFila(r), macrosDe(r, v));
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th style={{ width: 30 }}><span className="sr-only">Comido</span></th>
            <th className="th-left">Ingrediente</th>
            <th className="th-left" style={{ minWidth: 74 }}>Cantidad</th>
            <th>P</th><th>C</th><th>G</th><th>Kcal</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const key = keyFila(r);
            const checked = !!dia.checked[key];
            const m = rowMacros[i];
            const val = dia.cantidades[keyCant(r)] ?? "";
            const unidad = unidadFila(r);
            return (
              <tr key={r.ing} className={checked ? "" : "is-off"}>
                <td>
                  <button
                    className="check" role="checkbox" aria-checked={checked}
                    aria-label={"Marcar " + r.ing + " como comido"}
                    onClick={() => dia.toggle(key, m)}
                  >{checked ? "✓" : ""}</button>
                </td>
                <td className="td-ing">{r.ing}</td>
                <td className="td-cant">
                  <InputCantidad
                    value={val} unidad={unidad} placeholder="—" className={val ? "" : "is-empty"}
                    ariaLabel={`Cantidad de ${r.ing} (${unidad})`}
                    onChange={(v) => cambiarCantidad(r, v)}
                  />
                  {/* Cantidad original del plan, completa debajo del input. */}
                  <div className="cant-orig">{r.cant}</div>
                </td>
                <td className="td-p">{m.p}g</td>
                <td className="td-c">{m.c}g</td>
                <td className="td-g">{m.g}g</td>
                <td className="td-k">{m.k}</td>
              </tr>
            );
          })}
          <tr className="total-row">
            <td />
            <td colSpan={2} className="td-total">Total</td>
            <td style={{ color: V }}>{t.p}g</td>
            <td style={{ color: Z }}>{t.c}g</td>
            <td style={{ color: N }}>{t.g}g</td>
            <td style={{ color: A }}>{t.k}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
