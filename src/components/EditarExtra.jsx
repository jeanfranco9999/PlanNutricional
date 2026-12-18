// Editar un extra ya agregado ("Llevás"): cambiar la cantidad y la unidad (g / ml / unidades) sin borrarlo y volver a agregarlo.
import { useState } from "react";
import { V, Z, N, A } from "../lib/theme.js";
import { lsGet } from "../lib/storage.js";
import { todosLosAlimentos } from "../lib/buscador.js";
import { itemsDeExtras, cantidadDe, unidadInicial, conUnidad, macrosItem, extraDeItem } from "../lib/misCombos.js";
import { useDia } from "../state/dia.jsx";
import { Segmentado, Stepper } from "./ui.jsx";

const comidaDeClave = (key) => key.split("::extra::")[0];

/** Item editable de un extra, o null si no se puede deducir su cantidad. */
export function itemDeExtra(extra) {
  const alimentos = todosLosAlimentos(lsGet("plannut_ingredientes_custom", []));
  return itemsDeExtras([extra], comidaDeClave(extra.key), alimentos)[0] || null;
}

export function EditarExtra({ extra, item, onCerrar }) {
  const dia = useDia();
  const [unidad, setUnidad] = useState(unidadInicial(item));
  const [cuanto, setCuanto] = useState(String(cantidadDe(item)));
  const nuevo = conUnidad(item, cuanto, unidad);
  const m = macrosItem(nuevo);

  function cambiarUnidad(u) {
    // g ↔ ml no cambia el número (1 ml ≈ 1 g); desde/hacia unidades sí.
    const g = nuevo.gramos;
    setUnidad(u);
    setCuanto(u === "und" ? String(Math.round((g / item.porUnidad) * 10) / 10 || 1) : String(Math.round(g) || 100));
  }
  function guardar() {
    const e = extraDeItem(nuevo, comidaDeClave(extra.key));
    dia.editarExtra(extra.key, e.nombre, e.vals);
    onCerrar();
  }

  return (
    <div className="llevas-editar">
      <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
        <Stepper value={cuanto} base="" unidad={unidad} ariaLabel={"Cantidad de " + item.nombre} onChange={setCuanto} />
        <Segmentado ariaLabel="Unidad" valor={unidad} onChange={cambiarUnidad}
          opciones={[...(item.porUnidad ? [{ key: "und", label: "und" }] : []), { key: "g", label: "g" }, { key: "ml", label: "ml" }]} />
      </div>
      <div className="row-between mt-6">
        <span className="t-xs">
          <b style={{ color: V }}>{m.p}g P</b> · <span style={{ color: Z }}>{m.c}g C</span> · <span style={{ color: N }}>{m.g}g G</span> · <b style={{ color: A }}>{m.k} kcal</b>
        </span>
        <span className="row">
          <button className="btn-add producto-btn" disabled={!(nuevo.gramos > 0)} onClick={guardar}>Guardar</button>
          <button className="btn-outline" onClick={onCerrar}>Cancelar</button>
        </span>
      </div>
    </div>
  );
}
