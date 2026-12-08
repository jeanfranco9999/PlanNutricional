// Lista de ingredientes de una opción: casilla "lo comí", cantidad con − / + y macros.
// Cada fila tiene dos líneas (nombre arriba, macros abajo): se lee bien en el celular.
import { V, Z, N, A } from "../lib/theme.js";
import { macrosFila, unidadFila, parseCantidad, sumar } from "../lib/macros.js";
import { INGREDIENTES_CAT } from "../data/catalogo.js";
import { useDia } from "../state/dia.jsx";
import { Stepper } from "./ui.jsx";

/** Claves y macros actuales de cada fila de `rows` (lo usa también "Comí todo"). */
export function filasConMacros(rows, comidaId, cantidades) {
  return rows.map((r) => {
    const keyCant = comidaId + "__" + r.ing;
    return { r, key: comidaId + "::" + r.ing, keyCant, m: macrosFila(r, cantidades[keyCant], INGREDIENTES_CAT) };
  });
}

/** rows = filas del plan; comidaId = id con namespace (ej. "A:c3-Pollo-plato"). */
export function ListaIngr({ rows, comidaId }) {
  const dia = useDia();
  const filas = filasConMacros(rows, comidaId, dia.cantidades);
  const t = sumar(filas.map((f) => f.m));

  function cambiarCantidad({ r, key, keyCant }, v) {
    dia.setCantidad(keyCant, v);
    // Si la fila ya está marcada, el total refleja la nueva cantidad (o la del plan si se borra).
    if (dia.checked[key]) dia.updateMacro(key, macrosFila(r, v, INGREDIENTES_CAT));
  }

  return (
    <div className="ing-list">
      {filas.map((f) => {
        const { r, key, keyCant, m } = f;
        const checked = !!dia.checked[key];
        const editado = dia.cantidades[keyCant] ?? "";
        const { valor } = parseCantidad(r.cant);
        return (
          <div key={r.ing} className={"ing-row" + (checked ? " is-on" : "")}>
            <button
              className="check" role="checkbox" aria-checked={checked}
              aria-label={"Comí " + r.ing} onClick={() => dia.toggle(key, m)}
            >{checked ? "✓" : ""}</button>
            <div className="ing-main" onClick={() => dia.toggle(key, m)}>
              <div className="ing-name">{r.ing}</div>
              <div className="ing-macros">
                {valor === null && <span>{r.cant} · </span>}
                <span style={{ color: V }}>{m.p}g P</span> · <span style={{ color: Z }}>{m.c}g C</span> · <span style={{ color: N }}>{m.g}g G</span>
              </div>
              {editado !== "" && (
                <button className="btn-reset" onClick={(e) => { e.stopPropagation(); cambiarCantidad(f, ""); }}>↺ volver a {r.cant}</button>
              )}
            </div>
            <Stepper value={editado} base={valor ?? ""} placeholder="—" unidad={unidadFila(r)} ariaLabel={"Cantidad de " + r.ing} onChange={(v) => cambiarCantidad(f, v)} />
            <div className="ing-kcal">{m.k}<small>kcal</small></div>
          </div>
        );
      })}
      <div className="ing-total">
        <span className="caps">Si comés todo</span>
        <span><b style={{ color: V }}>{t.p}g P</b> · <b style={{ color: Z }}>{t.c}g C</b> · <b style={{ color: N }}>{t.g}g G</b> · <b style={{ color: A }}>{t.k} kcal</b></span>
      </div>
    </div>
  );
}
